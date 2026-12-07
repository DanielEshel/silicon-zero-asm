"""Parameterized run_workflow script to rewrite and independently review ENARSI topic files.

Required Args:
  topics (list[str]): ENARSI topic IDs to rewrite (e.g. ["mpls-l3vpn", "dmvpn-architecture"]).
Optional Args:
  work_dir (str, default "/tmp/enarsi-rewrite"): Directory containing questions-by-topic/,
    dynamic-templates.json, and remap/ (produced by `npx jiti scripts/content-qa/dump-questions.ts`).
  model (str, default "pro"): Model tier for Author and Reviewer agents.
"""

import os

REPO = WORKSPACES[0] if WORKSPACES else os.getcwd()
WORK_DIR = os.path.abspath(args.get("work_dir", "/tmp/enarsi-rewrite"))
MODEL = args.get("model", "pro")
os.makedirs(os.path.join(WORK_DIR, "remap"), exist_ok=True)

AUTHOR_PROMPT = """Rewrite ENARSI topic `{topic}` in `{repo}/src/data/enarsi/topics/{topic}.ts` into organized, packet-driven Parts and Lessons.

Mandatory first steps:
1. Read `{repo}/docs/lesson-authoring-guide.md` and the `{topic}` entry in `{repo}/docs/enarsi-lesson-outlines.md` first and follow them strictly.
2. Read `{repo}/src/types/curriculum.ts` (for `StudySection`, `StudyLesson`, `LessonStep`, `PacketHeaderDiagram`, `HeaderField`) and `{repo}/src/data/enarsi/topics/{topic}.ts` (for existing facts worth keeping, and to preserve untouched fields).

Editing rules:
- Restructure `sections` completely into Parts -> Lessons per the guide and outline. You may also update `subtitle`, `summary`, `estimatedMinutes` (and optionally append to `officialDocs` / `rfcReferences`).
- Keep all other top-level fields (`id`, `certId`, `domainId`, `blueprintCode`, `title`, `difficulty`, `protocolTags`, `equipmentInteractions`, `prerequisites`, `relatedTopicIds`, `cliCommands`, `interactions`, `labGuide`) byte-for-byte unchanged.
- Edit `{repo}/src/data/enarsi/topics/{topic}.ts` incrementally (part by part using `edit_file`, NOT one giant `write_file`).
- Do NOT edit any other file in `{repo}`.

Verification & Question Remapping:
- After editing `{topic}.ts`, run `cd {repo} && npm run typecheck && npx jiti scripts/content-qa/check-lessons.ts --topic={topic}` and fix any errors in `{topic}.ts` only.
- Read `{work_dir}/questions-by-topic/{topic}.json` and `{work_dir}/dynamic-templates.json` (filter `topicId == "{topic}"`).
- Write `{work_dir}/remap/{topic}.json` with exact structure:
  `{{"topicId": "{topic}", "questions": {{"<qid>": "{topic}-sN", ...}}, "dynamicTemplates": {{"<variantKey>": ["sN", ...], ...}}}}`
  mapping EVERY question of `{topic}` and EVERY dynamic template of `{topic}` to the Part(s) that teach its concept.

Call `finish` with a concise summary listing each Part id/heading and its lesson count."""

REVIEW_PROMPT = """Independently review and fix ENARSI topic `{topic}` in `{repo}/src/data/enarsi/topics/{topic}.ts` and its remap `{work_dir}/remap/{topic}.json`.

Read first:
- `{repo}/docs/lesson-authoring-guide.md`
- `{topic}` entry in `{repo}/docs/enarsi-lesson-outlines.md`
- `{repo}/src/data/enarsi/topics/{topic}.ts`
- `{work_dir}/remap/{topic}.json`
- `{work_dir}/questions-by-topic/{topic}.json` and `{work_dir}/dynamic-templates.json`

Check and fix directly in `{topic}.ts` and `{work_dir}/remap/{topic}.json` (edit ONLY those two files):
1. Organization rules from the guide:
   - One focused concept per lesson; no unrelated facts mid-paragraph; no troubleshooting tips inside mechanism lessons (only in the final Troubleshooting part).
   - Logical order: every concept is explained before it is used (or tagged "(Part N)" if an overview names something taught later).
   - `edgeCases` appear ONLY in the final Troubleshooting part.
   - Style: plain technical English, no exclamation marks outside backticks, no ALL-CAPS emphasis, paragraphs <= 900 chars, typographic apostrophe `’` inside single-quoted strings, no `${{`.
2. Technical accuracy:
   - Verify every `headerDiagrams` field name, bit width (`bits`), byte/bit `offset`, wire order, `totalOverheadBytes`, `encapsulationStack`, and `valueExample` against the RFCs listed in the outline and Cisco IOS-XE defaults.
   - Verify `subtitle`, `summary`, `estimatedMinutes`, `sections` were rewritten cleanly while `id`, `certId`, `domainId`, `blueprintCode`, `title`, `protocolTags`, `equipmentInteractions`, `prerequisites`, `relatedTopicIds`, `cliCommands`, `interactions`, `labGuide` remain intact.
3. Question remap completeness:
   - Every question id in `{work_dir}/questions-by-topic/{topic}.json` and every `variantKey` for `{topic}` in `{work_dir}/dynamic-templates.json` is mapped in `{work_dir}/remap/{topic}.json` to valid existing Part ids (`{topic}-s1..sN`) that actually teach that concept.

After any edits, run `cd {repo} && npm run typecheck && npx jiti scripts/content-qa/check-lessons.ts --topic={topic}` and confirm zero failures.
Call `finish` with the list of fixes made (or state that none were needed) and the QA check summary."""


async def do_topic(t):
    try:
        a = await agent(
            AUTHOR_PROMPT.format(topic=t, repo=REPO, work_dir=WORK_DIR),
            schema={"type": "string"},
            role=f"Author {t}",
            model=MODEL,
        )
        r = await agent(
            REVIEW_PROMPT.format(topic=t, repo=REPO, work_dir=WORK_DIR),
            schema={"type": "string"},
            role=f"Review {t}",
            model=MODEL,
        )
        return {"topic": t, "author": a, "review": r}
    except Exception as e:
        return {"topic": t, "error": str(e)}


topics = args.get("topics", [])
if not topics:
    raise ValueError("Provide a non-empty `topics` list in Args.")

phase(f"Rewrite {len(topics)} topic(s)")
results = await parallel(topics, do_topic)
for res in results:
    log(str(res))
results
