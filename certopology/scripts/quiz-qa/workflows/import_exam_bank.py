"""Parameterized run_workflow script to deduplicate, reformat, and verify new exam questions.

Required Args:
  source_json: Path to extracted source items JSON (from extract-sources.py).
  catalog_json: Path to existing question catalog JSON (from validate-questions.ts --export-catalog).
  output_json: Path to write newly generated QuizQuestion[] JSON.
Optional Args:
  id_prefix (str, default "enarsi-ext"): Prefix for generated question IDs (<prefix>-001, ...).
  cert_id (str, default "ccnp-enarsi"): Target certification ID.
  source_desc (str): Description of the source format/answers for the agent.
  valid_topics (list[str]): Allowed topicIds (defaults to the 18 ENARSI topics).
  verify_answers (bool, default False): Run an extra verification pass (recommended when source lacks answer keys).
  batch_size (int, default 8): Source items per batch.
  wave_size (int, default 5): Concurrent batches per wave.
  model (str, default "flash_lite"): Model tier for workflow agents.
"""

import json
import os

DEFAULT_ENARSI_TOPICS = [
    "ad-route-selection",
    "route-maps-pbr",
    "loop-prevention",
    "route-redistribution",
    "route-summarization",
    "eigrp-advanced",
    "ospf-advanced",
    "bgp-advanced",
    "vrf-lite",
    "mpls-operations",
    "mpls-l3vpn",
    "dmvpn-architecture",
    "device-access-aaa",
    "router-security-copp-urpf",
    "ipv6-first-hop-security",
    "device-management",
    "dhcp-ipv4-ipv6",
    "network-assurance-troubleshooting",
]

SOURCE_JSON = args["source_json"]
CATALOG_JSON = args["catalog_json"]
OUTPUT_JSON = args["output_json"]
ID_PREFIX = args.get("id_prefix", "enarsi-ext")
CERT_ID = args.get("cert_id", "ccnp-enarsi")
SOURCE_DESC = args.get(
    "source_desc",
    "External practice exam items (reformat scenarios, IPs, ASNs, and rewrite balanced options)",
)
VALID_TOPICS = args.get("valid_topics", DEFAULT_ENARSI_TOPICS)
VALID_TOPICS_SET = set(VALID_TOPICS)
VERIFY_ANSWERS = bool(args.get("verify_answers", False))
BATCH_SIZE = int(args.get("batch_size", 8))
WAVE_SIZE = int(args.get("wave_size", 5))
MODEL = args.get("model", "flash_lite")

with open(SOURCE_JSON, "r", encoding="utf-8") as f:
    source_items = json.load(f)
with open(CATALOG_JSON, "r", encoding="utf-8") as f:
    existing_catalog = json.load(f)

catalog_lines = [
    f"{x['topicId']} | {x.get('conceptTag', '')} | {x['prompt'][:90]}"
    for x in existing_catalog
]

IMPORT_SCHEMA = {
    "type": "object",
    "properties": {
        "questions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "sourceNum": {"type": "integer"},
                    "topicId": {"type": "string", "enum": VALID_TOPICS},
                    "sectionSlot": {"type": "string", "enum": ["s1", "s2", "s3"]},
                    "conceptTag": {"type": "string"},
                    "scope": {
                        "type": "string",
                        "enum": ["protocol-mechanics", "cli-commands", "cross-topic-interactions"],
                    },
                    "format": {
                        "type": "string",
                        "enum": ["single-choice", "multi-select", "cli-analysis", "scenario"],
                    },
                    "difficulty": {
                        "type": "string",
                        "enum": ["Standard", "Hard", "Exam-Level"],
                    },
                    "prompt": {"type": "string"},
                    "cliSnippet": {"type": "string"},
                    "options": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "id": {"type": "string"},
                                "text": {"type": "string"},
                            },
                            "required": ["id", "text"],
                        },
                    },
                    "correctOptionIds": {
                        "type": "array",
                        "items": {"type": "string"},
                    },
                    "explanation": {"type": "string"},
                    "optionBreakdown": {
                        "type": "object",
                        "additionalProperties": {"type": "string"},
                    },
                    "commandOrRfcRef": {"type": "string"},
                },
                "required": [
                    "sourceNum",
                    "topicId",
                    "sectionSlot",
                    "conceptTag",
                    "scope",
                    "format",
                    "difficulty",
                    "prompt",
                    "options",
                    "correctOptionIds",
                    "explanation",
                    "optionBreakdown",
                    "commandOrRfcRef",
                ],
            },
        },
        "skipped": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "sourceNum": {"type": "integer"},
                    "skipReason": {"type": "string"},
                },
                "required": ["sourceNum", "skipReason"],
            },
        },
    },
    "required": ["questions", "skipped"],
}

VERIFY_SCHEMA = {
    "type": "object",
    "properties": {
        "verified": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "sourceNum": {"type": "integer"},
                    "isAccurate": {"type": "boolean"},
                    "correctOptionIds": {"type": "array", "items": {"type": "string"}},
                    "explanation": {"type": "string"},
                    "optionBreakdown": {
                        "type": "object",
                        "additionalProperties": {"type": "string"},
                    },
                },
                "required": [
                    "sourceNum",
                    "isAccurate",
                    "correctOptionIds",
                    "explanation",
                    "optionBreakdown",
                ],
            },
        }
    },
    "required": ["verified"],
}

COMMON_RULES = (
    "You are authoring certification exam questions from source practice items.\n"
    "Every sourceNum in the batch MUST appear in EITHER `questions` OR `skipped` (not both, none omitted).\n\n"
    "CRITICAL RULES:\n"
    "1. DEDUPLICATION & REFORMATTING:\n"
    "   - Compare each source item against the EXISTING CATALOG below.\n"
    "   - If the source item tests the EXACT same narrow trivia fact already covered with no new troubleshooting/CLI/design angle, put its `sourceNum` in `skipped`.\n"
    "   - Otherwise, reformat and elevate it in `questions` so it does NOT repeat the study material verbatim:\n"
    "     * Change ALL IP prefixes/addresses, ASNs, router labels, VRF names, VLANs, interfaces, and framing.\n"
    "     * Turn simple recall into realistic troubleshooting, CLI output analysis, or design scenarios.\n"
    "2. ANTI-GIVEAWAY & AMBIGUITY RULES (MANDATORY):\n"
    "   - Keep all 4 options closely matched in character length (within ~±20%) and parallel in tone/grammar.\n"
    "   - NEVER embed explanations (`because ...`, `since ...`) inside the correct option text; put reasoning in `explanation` and `optionBreakdown`.\n"
    "   - Make at least one wrong distractor equal to or slightly longer than the correct option.\n"
    "   - Use plausible protocol/CLI distractors and avoid giveaway absolutes ('always', 'never', 'impossible').\n"
    "   - For `multi-select`, include `(Choose two.)` in `prompt` and 2 IDs in `correctOptionIds`.\n"
    "3. SCHEMA RULES:\n"
    f"   - `topicId` MUST be one of: {', '.join(VALID_TOPICS)}\n"
    "   - `sectionSlot`: `s1`, `s2`, or `s3`.\n"
    "   - Call `finish` immediately once prepared."
)


def validate_item(item):
    if item.get("topicId") not in VALID_TOPICS_SET:
        return False, f"Invalid topicId {item.get('topicId')}"
    if item.get("sectionSlot") not in ("s1", "s2", "s3"):
        return False, f"Invalid sectionSlot {item.get('sectionSlot')}"
    opts = item.get("options") or []
    if len(opts) < 4:
        return False, f"Too few options ({len(opts)})"
    opt_ids = [o["id"] for o in opts]
    if any(not o["text"].strip() for o in opts):
        return False, "Empty option text"
    corr = item.get("correctOptionIds") or []
    if not corr or any(c not in opt_ids for c in corr):
        return False, f"Invalid correctOptionIds {corr} vs {opt_ids}"
    fmt = item.get("format")
    if fmt == "multi-select" and len(corr) < 2:
        return False, "multi-select must have >=2 correctOptionIds"
    if fmt != "multi-select" and len(corr) != 1:
        return False, f"{fmt} must have exactly 1 correctOptionId"
    if not (item.get("prompt") or "").strip() or not (item.get("explanation") or "").strip():
        return False, "Missing prompt or explanation"
    return True, None


async def run_batch(batch_idx, batch):
    expected_nums = [x["num"] for x in batch]
    last_err = None
    for attempt in range(3):
        retry_note = f"\nPREVIOUS ERROR: {last_err}\nFix this strictly." if attempt > 0 and last_err else ""
        prompt = (
            f"{COMMON_RULES}\n\n"
            f"SOURCE: {SOURCE_DESC}{retry_note}\n\n"
            "EXISTING CATALOG:\n" + "\n".join(catalog_lines) + "\n\n"
            f"SOURCE ITEMS ({len(batch)}, sourceNums={expected_nums}):\n"
            f"{json.dumps(batch, indent=2)}"
        )
        try:
            res = await agent(
                prompt=prompt,
                schema=IMPORT_SCHEMA,
                role=f"Import batch {batch_idx + 1}",
                model=MODEL,
            )
            qs = res.get("questions", [])
            sk = res.get("skipped", [])
            q_nums = [x["sourceNum"] for x in qs]
            s_nums = [x["sourceNum"] for x in sk]
            if set(q_nums) & set(s_nums):
                last_err = "Overlap between questions and skipped"
                continue
            if set(q_nums) | set(s_nums) != set(expected_nums):
                last_err = f"sourceNum mismatch: expected {expected_nums}, got q={q_nums} skipped={s_nums}"
                continue
            bad = None
            for it in qs:
                ok, err = validate_item(it)
                if not ok:
                    bad = f"sourceNum {it.get('sourceNum')}: {err}"
                    break
            if bad:
                last_err = bad
                continue
            return {"questions": qs, "skipped": sk}
        except Exception as exc:
            last_err = str(exc)
    raise RuntimeError(f"Import batch {batch_idx + 1} failed: {last_err}")


async def verify_batch(batch_idx, items):
    expected_nums = [x["sourceNum"] for x in items]
    compact = [
        {
            "sourceNum": x["sourceNum"],
            "format": x["format"],
            "prompt": x["prompt"],
            "cliSnippet": x.get("cliSnippet", ""),
            "options": x["options"],
            "correctOptionIds": x["correctOptionIds"],
            "explanation": x["explanation"],
            "optionBreakdown": x.get("optionBreakdown", {}),
        }
        for x in items
    ]
    last_err = None
    for attempt in range(3):
        retry_note = f"\nPREVIOUS ERROR: {last_err}" if attempt > 0 and last_err else ""
        prompt = (
            "Independently verify every question below against official protocol/OS behavior.\n"
            "If `correctOptionIds` is accurate, set `isAccurate: true`; otherwise fix `correctOptionIds`, `explanation`, and `optionBreakdown`."
            f"{retry_note}\n\nQuestions:\n{json.dumps(compact, indent=2)}"
        )
        try:
            res = await agent(
                prompt=prompt,
                schema=VERIFY_SCHEMA,
                role=f"Verify batch {batch_idx + 1}",
                model=MODEL,
            )
            by_num = {v["sourceNum"]: v for v in res.get("verified", [])}
            if set(by_num.keys()) != set(expected_nums):
                last_err = f"sourceNum mismatch: expected {expected_nums}, got {sorted(by_num.keys())}"
                continue
            return by_num
        except Exception as exc:
            last_err = str(exc)
    raise RuntimeError(f"Verify batch {batch_idx + 1} failed: {last_err}")


batches = [source_items[i : i + BATCH_SIZE] for i in range(0, len(source_items), BATCH_SIZE)]
phase(f"Importing {len(source_items)} source items across {len(batches)} {MODEL} batches")
results = []
for start in range(0, len(batches), WAVE_SIZE):
    wave = list(enumerate(batches[start : start + WAVE_SIZE], start=start))
    log(f"Import wave {start // WAVE_SIZE + 1} ({len(wave)} batches)")
    results.extend(await parallel(wave, lambda pair: run_batch(pair[0], pair[1])))

kept = [q for r in results for q in r["questions"]]
skipped = [s for r in results for s in r["skipped"]]
log(f"Import complete: kept={len(kept)}, skipped={len(skipped)}")

if VERIFY_ANSWERS and kept:
    phase(f"Running independent technical verification on {len(kept)} imported items")
    v_batches = [kept[i : i + 10] for i in range(0, len(kept), 10)]
    v_nested = await parallel(list(enumerate(v_batches)), lambda pair: verify_batch(pair[0], pair[1]))
    v_map = {}
    for m in v_nested:
        v_map.update(m)
    for it in kept:
        v = v_map.get(it["sourceNum"])
        if v:
            opt_ids = {o["id"] for o in it["options"]}
            v_corr = [c for c in v["correctOptionIds"] if c in opt_ids]
            if v_corr:
                it["correctOptionIds"] = v_corr
                it["explanation"] = v["explanation"].strip()
                if v.get("optionBreakdown"):
                    it["optionBreakdown"] = {
                        k: val.strip() for k, val in v["optionBreakdown"].items() if k in opt_ids
                    }

final_questions = []
for idx, it in enumerate(kept, start=1):
    topic_id = it["topicId"]
    q = {
        "id": f"{ID_PREFIX}-{idx:03d}",
        "certId": CERT_ID,
        "topicId": topic_id,
        "sectionId": f"{topic_id}-{it['sectionSlot']}",
        "conceptTag": (it.get("conceptTag") or "Core Concept").strip(),
        "scope": it["scope"],
        "format": it["format"],
        "difficulty": it["difficulty"],
        "prompt": it["prompt"].strip(),
    }
    if (it.get("cliSnippet") or "").strip():
        q["cliSnippet"] = it["cliSnippet"].strip()
    q["options"] = [{"id": o["id"], "text": o["text"].strip()} for o in it["options"]]
    q["correctOptionIds"] = it["correctOptionIds"]
    q["explanation"] = it["explanation"].strip()
    if it.get("optionBreakdown"):
        q["optionBreakdown"] = {k: v.strip() for k, v in it["optionBreakdown"].items()}
    if (it.get("commandOrRfcRef") or "").strip():
        q["commandOrRfcRef"] = it["commandOrRfcRef"].strip()
    final_questions.append(q)

os.makedirs(os.path.dirname(os.path.abspath(OUTPUT_JSON)), exist_ok=True)
with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
    json.dump(final_questions, f, indent=2)

log(f"Saved {len(final_questions)} questions to {OUTPUT_JSON}")
