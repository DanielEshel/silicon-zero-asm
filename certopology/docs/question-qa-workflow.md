# Certopology Question QA & Import Workflow

This runbook documents the anti-giveaway authoring standards, automated QA checks, and low-cost (`flash_lite`) batch workflows used to maintain and expand the Certopology question bank.

## 1. Anti-Giveaway Authoring Standards

Every question (static or dynamic) must test technical understanding rather than test-taking heuristics:

1. **Option Length & Detail Parity**
   - Keep all options roughly equal in character length (target within **±20%**) and parallel in grammatical form.
   - **Never** embed explanations (`because ...`, `since ...`, parenthetical rationales) inside the correct option text. Move all rationale into `explanation` and `optionBreakdown`.
   - Ensure the longest option is **not** systematically the correct answer. At least ~60–80% of questions should have a distractor that is equal to or slightly longer than the correct option.
2. **Plausible, Ambiguous Distractors**
   - Avoid absurd or obvious throwaway distractors and giveaway absolutes (`always`, `never`, `impossible`).
   - Base distractors on adjacent protocol timers, AD values, LSA types, RFC edge cases, or common configuration mistakes.
3. **Neutral Prompts & UI Spoilers**
   - Strip parenthetical hints or drafting notes from `prompt`.
   - `conceptTag` is hidden in [ScopedQuizRunner.tsx](src/components/quiz/ScopedQuizRunner.tsx) until after the user checks their answer (`isCurrentChecked`).
4. **Deduplication & Reformatting for Imported Materials**
   - Before importing external practice exams, export the current catalog (`--export-catalog`) and skip near-verbatim duplicates of narrow trivia facts already covered.
   - Reformat retained questions with fresh IP prefixes, ASNs, router/VRF/VLAN names, and realistic troubleshooting or `cliSnippet` framing so study materials are never repeated verbatim.

## 2. Quantitative QA Thresholds

| Check | Target / Gate |
|---|---|
| `longest_corr %` (per pool & dynamic sample) | **≤ 40.0%** (healthy range: `15%–35%`; enforced by `--strict`) |
| `avg(correct_len / wrong_len)` | **~0.85–1.05** |
| Duplicate `id`s | **0** |
| Same-topic prompt overlap (`Jaccard >= 0.65`) | **0** |
| Escape / JSON leaks (`\"`, `\n`, `$cli`) | **0** |
| Structural integrity (`topicId`, `sectionId`, `correctOptionIds`, `optionBreakdown`) | **100% valid** |

## 3. Tooling Inventory

- [validate-questions.ts](scripts/quiz-qa/validate-questions.ts) — Validates all live TypeScript static pools + sampled dynamic questions, checks bias/duplicates/leaks, exports catalogs, and emits flagged JSON.
- [audit-json.py](scripts/quiz-qa/audit-json.py) — Standalone Python auditor for JSON question arrays (before TypeScript serialization).
- [extract-sources.py](scripts/quiz-qa/extract-sources.py) — Extracts Q&A items from PDF (`pdftotext`) or HTML pages into JSON.
- [serialize-questions.py](scripts/quiz-qa/serialize-questions.py) — Cleans accidental double-escaped quotes and serializes a JSON array into a typed `QuizQuestion[]` `.ts` file.
- Parameterized `run_workflow` scripts (`model="flash_lite"` by default):
  - [rewrite_static.py](scripts/quiz-qa/workflows/rewrite_static.py) — Rewrites existing static JSON questions to remove length/wording giveaways.
  - [refine_flagged.py](scripts/quiz-qa/workflows/refine_flagged.py) — Tightens and rebalances only the questions flagged by `audit-json.py` / `validate-questions.ts`.
  - [import_exam_bank.py](scripts/quiz-qa/workflows/import_exam_bank.py) — Deduplicates, reformats, and optionally verifies newly extracted exam questions.

## 4. Common Recipes

### A. Check the Live Question Bank

```bash
npm run quiz:check
npm run quiz:check:strict
npm run typecheck
```

To export a compact deduplication catalog or a list of any remaining bias outliers (write temporary files outside the repo, e.g. `/tmp/` or your conversation scratch directory):

```bash
npx jiti scripts/quiz-qa/validate-questions.ts --export-catalog /tmp/catalog.json --out-flagged /tmp/flagged.json
```

### B. Audit & Refine a JSON Question Batch

1. Audit the JSON file and emit flagged items:
   ```bash
   python3 scripts/quiz-qa/audit-json.py /tmp/questions.json --out-flagged /tmp/flagged.json --strict
   ```
2. If any items are flagged (or `longest_corr > 40%`), run `scripts/quiz-qa/workflows/refine_flagged.py` via `run_workflow` with `Args`:
   ```json
   {
     "input_json": "/tmp/questions.json",
     "flagged_json": "/tmp/flagged.json",
     "output_json": "/tmp/questions-refined.json",
     "model": "flash_lite"
   }
   ```
3. Re-audit `/tmp/questions-refined.json`, then serialize to TypeScript:
   ```bash
   python3 scripts/quiz-qa/serialize-questions.py \
     --input /tmp/questions-refined.json \
     --output src/data/enarsi/questions-exam-bank.ts \
     --export ENARSI_QUESTIONS_EXAM_BANK
   ```
4. Verify with `npm run quiz:check:strict` and `npm run typecheck`.

### C. Import New External Exam Questions (PDF or HTML)

1. Extract source items:
   ```bash
   python3 scripts/quiz-qa/extract-sources.py --pdf "exam references/my-exam.pdf" --output /tmp/source.json
   # or --html /tmp/page.html
   ```
2. Export the existing catalog to prevent duplicates:
   ```bash
   npx jiti scripts/quiz-qa/validate-questions.ts --export-catalog /tmp/catalog.json
   ```
3. Run `scripts/quiz-qa/workflows/import_exam_bank.py` via `run_workflow` with `Args`:
   ```json
   {
     "source_json": "/tmp/source.json",
     "catalog_json": "/tmp/catalog.json",
     "output_json": "/tmp/new-questions.json",
     "id_prefix": "enarsi-ref2",
     "cert_id": "ccnp-enarsi",
     "verify_answers": true,
     "model": "flash_lite"
   }
   ```
   *(Set `"verify_answers": true` whenever the source lacks inline answer keys.)*
4. Audit (`/tmp/new-questions.json`) -> refine if needed -> serialize -> wire the exported array into [questions.ts](src/data/enarsi/questions.ts) -> run `npm run quiz:check:strict && npm run typecheck && npm run build`.

### D. Adapting for Future Certifications (e.g. ENCOR)

- Pass `--any-topic --skip-section-check` or `--valid-topics "<comma-list>"` to [audit-json.py](scripts/quiz-qa/audit-json.py).
- Pass `"cert_id": "ccnp-encor"` and `"valid_topics": [...]` in `Args` to [import_exam_bank.py](scripts/quiz-qa/workflows/import_exam_bank.py).
- Add the new cert's pools to [validate-questions.ts](scripts/quiz-qa/validate-questions.ts) once its topic/question modules are created.
