"""Parameterized run_workflow script to rewrite static QuizQuestion JSON using flash_lite.

Required Args:
  input_json: Path to input QuizQuestion[] JSON file.
  output_json: Path to write rewritten QuizQuestion[] JSON file.
Optional Args:
  batch_size (int, default 10): Questions per worker batch.
  wave_size (int, default 5): Concurrent worker batches per wave.
  model (str, default "flash_lite"): Model tier for workflow agents.
"""

import json
import os

INPUT_JSON = args["input_json"]
OUTPUT_JSON = args["output_json"]
BATCH_SIZE = int(args.get("batch_size", 10))
WAVE_SIZE = int(args.get("wave_size", 5))
MODEL = args.get("model", "flash_lite")

with open(INPUT_JSON, "r", encoding="utf-8") as f:
    questions = json.load(f)

batches = [questions[i : i + BATCH_SIZE] for i in range(0, len(questions), BATCH_SIZE)]

REWRITE_SCHEMA = {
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

INSTRUCTIONS = """You are a senior networking certification exam editor.
Rewrite each question below so it CANNOT be guessed by option length, level of detail, or loaded wording, while keeping the core concept, technical accuracy, and exact `correctOptionIds` UNCHANGED.

CRITICAL RULES:
1. KEEP `id`, option `id`s, and which option(s) `correctOptionIds` refer to 100% IDENTICAL.
2. ELIMINATE LENGTH & DETAIL GIVEAWAYS:
   - Strip inline explanations (`because ...`, `since ...`, parenthetical rationales) OUT of the correct option text; keep full reasoning in `explanation` and `optionBreakdown`.
   - Match all options closely in character length (within ~±20%) and parallel grammatical structure.
   - Make at least one wrong distractor equal to or slightly longer than the correct option on most questions so "longest option = correct" fails.
3. MAKE DISTRACTORS PLAUSIBLE & AMBIGUOUS:
   - Replace absurd distractors or giveaway absolutes ("always", "never", "impossible") with realistic protocol behaviors, adjacent timers/ADs, or common misconfigurations.
4. REMOVE PROMPT SPOILERS & ARTIFACTS:
   - Strip parenthetical hints or loaded phrases in `prompt` without contradicting `cliSnippet`.
5. Update `optionBreakdown` keys (if present on input) to match all rewritten options.
6. Return plain unescaped text in JSON strings and call `finish` immediately."""


async def process_batch(batch_idx, batch):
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

    last_err = None
    for attempt in range(3):
        retry_note = f"\nPREVIOUS ERROR: {last_err}\nFix this strictly." if attempt > 0 and last_err else ""
        prompt = (
            f"{INSTRUCTIONS}{retry_note}\n\n"
            f"Batch {batch_idx + 1} ({len(payload)} questions):\n"
            f"{json.dumps(payload, indent=2)}"
        )
        try:
            res = await agent(
                prompt=prompt,
                schema=REWRITE_SCHEMA,
                role=f"Rewrite static batch {batch_idx + 1}",
                model=MODEL,
            )
            items = res.get("questions", [])
            by_id = {item["id"]: item for item in items}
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

    raise RuntimeError(f"Batch {batch_idx + 1} failed after 3 attempts: {last_err}")


phase(f"Rewriting {len(questions)} static questions in {len(batches)} {MODEL} batches")
merged_by_id = {}
for start in range(0, len(batches), WAVE_SIZE):
    wave = list(enumerate(batches[start : start + WAVE_SIZE], start=start))
    log(f"Wave {start // WAVE_SIZE + 1} ({len(wave)} batches)")
    res_wave = await parallel(wave, lambda pair: process_batch(pair[0], pair[1]))
    for m in res_wave:
        merged_by_id.update(m)

updated_questions = []
for q in questions:
    rw = merged_by_id[q["id"]]
    updated = dict(q)
    updated["prompt"] = rw["prompt"].strip()
    updated["options"] = [{"id": o["id"], "text": o["text"].strip()} for o in rw["options"]]
    updated["explanation"] = rw["explanation"].strip()
    if rw.get("optionBreakdown"):
        updated["optionBreakdown"] = {k: v.strip() for k, v in rw["optionBreakdown"].items()}
    elif "optionBreakdown" in updated:
        del updated["optionBreakdown"]
    updated_questions.append(updated)

os.makedirs(os.path.dirname(os.path.abspath(OUTPUT_JSON)), exist_ok=True)
with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
    json.dump(updated_questions, f, indent=2)

log(f"Saved {len(updated_questions)} rewritten questions to {OUTPUT_JSON}")
