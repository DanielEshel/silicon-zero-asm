"""Parameterized run_workflow script to rebalance flagged questions using flash_lite.

Required Args:
  input_json: Path to QuizQuestion[] JSON file.
  flagged_json: Path to report JSON produced by audit-json.py or validate-questions.ts (--out-flagged).
  output_json: Path to write refined QuizQuestion[] JSON file.
Optional Args:
  batch_size (int, default 6): Flagged items per worker batch.
  wave_size (int, default 5): Concurrent worker batches per wave.
  model (str, default "flash_lite"): Model tier for workflow agents.
"""

import json
import os

INPUT_JSON = args["input_json"]
FLAGGED_JSON = args["flagged_json"]
OUTPUT_JSON = args["output_json"]
BATCH_SIZE = int(args.get("batch_size", 6))
WAVE_SIZE = int(args.get("wave_size", 5))
MODEL = args.get("model", "flash_lite")

with open(INPUT_JSON, "r", encoding="utf-8") as f:
    questions = json.load(f)
with open(FLAGGED_JSON, "r", encoding="utf-8") as f:
    flagged_data = json.load(f)

flagged_ids = {item["id"] for item in flagged_data.get("flagged", [])}
flagged_items = [q for q in questions if q["id"] in flagged_ids]

REFINE_SCHEMA = {
    "type": "object",
    "properties": {
        "questions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "prompt": {"type": "string"},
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
                    "explanation": {"type": "string"},
                    "optionBreakdown": {
                        "type": "object",
                        "additionalProperties": {"type": "string"},
                    },
                },
                "required": ["id", "prompt", "options", "explanation"],
            },
        }
    },
    "required": ["questions"],
}

INSTRUCTIONS = """You are tightening and rebalancing multiple-choice options to eliminate length and wording giveaways.
Every question below currently has a correct option that is noticeably longer than the distractors (or contains giveaway phrasing).

MANDATORY RULES:
1. Return EVERY individual question in `questions` with its EXACT original `id`. Never combine or summarize items.
2. Keep option `id`s, `correctOptionIds`, and the underlying technical truth 100% UNCHANGED.
3. Shorten/condense the correct option(s) (strip rationale clauses like "because...", "so that...", "ensuring...") AND add realistic technical detail to wrong distractors so:
   - ALL options are within ~±15% character length of each other.
   - At least ONE wrong distractor has strictly MORE characters than the longest correct option.
4. Keep `explanation` accurate and update `optionBreakdown` (if present) to match all rewritten options.
5. Call `finish` immediately with the full `questions` array."""


async def refine_batch(batch_idx, batch):
    payload = []
    orig_map = {}
    for q in batch:
        orig_map[q["id"]] = q
        entry = {
            "id": q["id"],
            "format": q["format"],
            "prompt": q["prompt"],
            "options": q["options"],
            "correctOptionIds": q["correctOptionIds"],
            "explanation": q["explanation"],
        }
        if q.get("cliSnippet"):
            entry["cliSnippet"] = q["cliSnippet"]
        if q.get("optionBreakdown"):
            entry["optionBreakdown"] = q["optionBreakdown"]
        payload.append(entry)

    expected_ids = list(orig_map.keys())
    last_err = None
    for attempt in range(3):
        retry_note = (
            f"\nPREVIOUS ERROR: {last_err}\nReturn all {len(expected_ids)} questions with exact IDs {expected_ids}."
            if attempt > 0 and last_err
            else ""
        )
        prompt = (
            f"{INSTRUCTIONS}{retry_note}\n\n"
            f"Expected exact IDs ({len(expected_ids)}): {expected_ids}\n"
            f"Questions:\n{json.dumps(payload, indent=2)}"
        )
        try:
            res = await agent(
                prompt=prompt,
                schema=REFINE_SCHEMA,
                role=f"Refine flagged batch {batch_idx + 1}",
                model=MODEL,
            )
            items = res.get("questions", [])
            by_id = {x["id"]: x for x in items}
            if set(by_id.keys()) != set(orig_map.keys()):
                last_err = f"ID mismatch: expected {sorted(orig_map.keys())}, got {sorted(by_id.keys())}"
                continue
            bad = None
            for qid, orig in orig_map.items():
                rw = by_id[qid]
                if [o["id"] for o in rw["options"]] != [o["id"] for o in orig["options"]]:
                    bad = f"{qid}: option IDs changed"
                    break
                if any(not o["text"].strip() for o in rw["options"]):
                    bad = f"{qid}: empty option text"
                    break
            if bad:
                last_err = bad
                continue
            return by_id
        except Exception as exc:
            last_err = str(exc)
    raise RuntimeError(f"Refine batch {batch_idx + 1} failed after 3 attempts: {last_err}")


if not flagged_items:
    phase("No flagged questions found; writing input unchanged")
    refined_map = {}
else:
    batches = [
        flagged_items[i : i + BATCH_SIZE] for i in range(0, len(flagged_items), BATCH_SIZE)
    ]
    phase(f"Refining {len(flagged_items)} flagged questions across {len(batches)} batches")
    refined_map = {}
    for start in range(0, len(batches), WAVE_SIZE):
        wave = list(enumerate(batches[start : start + WAVE_SIZE], start=start))
        log(f"Refine wave {start // WAVE_SIZE + 1} ({len(wave)} batches)")
        res_wave = await parallel(wave, lambda pair: refine_batch(pair[0], pair[1]))
        for m in res_wave:
            refined_map.update(m)

updated_list = []
for q in questions:
    rw = refined_map.get(q["id"])
    if rw:
        q = dict(q)
        q["prompt"] = rw["prompt"].strip()
        q["options"] = [{"id": o["id"], "text": o["text"].strip()} for o in rw["options"]]
        q["explanation"] = rw["explanation"].strip()
        if rw.get("optionBreakdown"):
            q["optionBreakdown"] = {k: v.strip() for k, v in rw["optionBreakdown"].items()}
    updated_list.append(q)

os.makedirs(os.path.dirname(os.path.abspath(OUTPUT_JSON)), exist_ok=True)
with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
    json.dump(updated_list, f, indent=2)

log(f"Refined {len(refined_map)} flagged questions -> {OUTPUT_JSON}")
