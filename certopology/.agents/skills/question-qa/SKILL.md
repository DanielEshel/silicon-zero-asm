---
name: question-qa
description: >-
  Authoring, importing, rewriting, and auditing quiz questions in Certopology.
  Activate whenever adding new exam questions, importing from PDFs/web sources,
  rebalancing distractors, or validating the static/dynamic question bank.
---

# Certopology Question QA & Import Skill

Before creating, modifying, or importing any quiz questions in this repository, read [docs/question-qa-workflow.md](../../../docs/question-qa-workflow.md) and follow its standards.

## Mandatory Rules

1. **No length or wording giveaways**:
   - Keep all options roughly balanced in character length (within ±20%) and parallel in tone.
   - Never put `because ...` / `since ...` / parenthetical rationales inside the correct option text — put explanations in `explanation` and `optionBreakdown`.
   - Ensure `longest_corr` remains **≤ 40%** per question pool (target ~15%–35%).
2. **Use `flash_lite` workflows for bulk rewrites & imports**:
   - Prefer `run_workflow` with the parameterized scripts in `scripts/quiz-qa/workflows/` (`model="flash_lite"`):
     - `rewrite_static.py` for rebalancing existing static JSON pools.
     - `refine_flagged.py` for tightening audit-flagged outliers.
     - `import_exam_bank.py` for deduplicating, reformatting (new IPs, ASNs, router/VRF/VLAN names, troubleshooting framing), and verifying imported PDF/HTML questions.
   - Stage temporary JSON files in the conversation scratch directory or `/tmp/`, never inside `src/`.
3. **Serialize safely**:
   - Use `scripts/quiz-qa/serialize-questions.py` to convert JSON question banks into TypeScript modules so escapes and canonical field ordering stay clean.
4. **Always verify before finishing**:
   - Run `npm run quiz:check:strict`
   - Run `npm run typecheck`
   - Run `npm run build` if UI or aggregator files changed.
