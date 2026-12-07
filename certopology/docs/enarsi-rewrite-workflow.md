# ENARSI Lesson Rewrite Workflow & Handoff Guide (Batch 2)

This document links all authoring standards, outlines, scripts, and workflow definitions used to restructure ENARSI curriculum topics into packet-driven **Parts → Lessons**, so any future agent can resume and complete **Batch 2** cleanly.

---

## Linked Docs & Tools

### Authoring Specs
- [Lesson Authoring Guide](./lesson-authoring-guide.md) — Structure, lesson anatomy, RFC packet-header diagram rules, and style constraints.
- [ENARSI Lesson Outlines](./enarsi-lesson-outlines.md) — Part-by-part minimum coverage and required header diagrams (`HD`) for all 18 ENARSI topics.
- [Curriculum Types](../src/types/curriculum.ts) — `StudySection`, `StudyLesson`, `LessonStep`, `PacketHeaderDiagram`, and `HeaderField` (`offset` supported).

### Automation & QA Scripts
- [dump-questions.ts](../scripts/content-qa/dump-questions.ts) — Exports per-topic static questions (`questions-by-topic/<topic>.json`) and `dynamic-templates.json` into a working directory.
- [rewrite_topics.py](../scripts/content-qa/workflows/rewrite_topics.py) — Parameterized `run_workflow` script that runs an **Author** agent followed by an independent **Reviewer** agent per topic in parallel, editing only `src/data/enarsi/topics/<topic>.ts` and `<work_dir>/remap/<topic>.json`.
- [apply-remaps.py](../scripts/content-qa/apply-remaps.py) — Idempotently applies `<work_dir>/remap/*.json` to:
  - `src/data/enarsi/questions-expanded.ts`
  - `src/data/enarsi/questions-exam-bank.ts`
  - `src/data/enarsi/questions.ts` (`LEGACY_QUESTION_META`)
  - `src/lib/dynamic-questions.ts` (`sectionSlots`)
- [check-lessons.ts](../scripts/content-qa/check-lessons.ts) — Structural and style QA validator (`npm run lessons:check`, supports `--topic=<topic-id>`).

---

## Topic Status (10 Done, 8 Remaining for Batch 2)

### Already Completed & Remapped (10 topics)
- `1.1` `ad-route-selection`
- `1.2` `route-maps-pbr`
- `1.3` `loop-prevention`
- `1.4` `route-redistribution`
- `1.5` `route-summarization`
- `1.6` `eigrp-advanced`
- `1.7` `ospf-advanced`
- `1.8` `bgp-advanced`
- `1.9` `vrf-lite`
- `2.1` `mpls-operations`

### Remaining — Batch 2 (8 topics)
- `2.2` [mpls-l3vpn.ts](../src/data/enarsi/topics/mpls-l3vpn.ts) (`mpls-l3vpn`)
- `2.3` [dmvpn-architecture.ts](../src/data/enarsi/topics/dmvpn-architecture.ts) (`dmvpn-architecture`)
- `3.1` [device-access-aaa.ts](../src/data/enarsi/topics/device-access-aaa.ts) (`device-access-aaa`)
- `3.2` [router-security-copp-urpf.ts](../src/data/enarsi/topics/router-security-copp-urpf.ts) (`router-security-copp-urpf`)
- `3.3` [ipv6-first-hop-security.ts](../src/data/enarsi/topics/ipv6-first-hop-security.ts) (`ipv6-first-hop-security`)
- `4.1` [device-management.ts](../src/data/enarsi/topics/device-management.ts) (`device-management`)
- `4.2` [dhcp-ipv4-ipv6.ts](../src/data/enarsi/topics/dhcp-ipv4-ipv6.ts) (`dhcp-ipv4-ipv6`)
- `4.3` [network-assurance-troubleshooting.ts](../src/data/enarsi/topics/network-assurance-troubleshooting.ts) (`network-assurance-troubleshooting`)

---

## Step-by-Step Procedure for Batch 2

### 1. Dump current questions & dynamic templates into a scratch/temp work directory
```bash
npx jiti scripts/content-qa/dump-questions.ts --out-dir=/tmp/enarsi-rewrite
```
This creates `/tmp/enarsi-rewrite/questions-by-topic/<topic>.json`, `/tmp/enarsi-rewrite/dynamic-templates.json`, and `/tmp/enarsi-rewrite/remap/`.

### 2. Run the Author + Reviewer workflow on Batch 2
Call `run_workflow` with:
- `ScriptPath`: `/home/Daniel/GeminiSpaces/Code/certopology/scripts/content-qa/workflows/rewrite_topics.py`
- `Description`: `Rewrite and review Batch 2 (8 ENARSI topics)`
- `Args`:
```json
{
  "topics": [
    "mpls-l3vpn",
    "dmvpn-architecture",
    "device-access-aaa",
    "router-security-copp-urpf",
    "ipv6-first-hop-security",
    "device-management",
    "dhcp-ipv4-ipv6",
    "network-assurance-troubleshooting"
  ],
  "work_dir": "/tmp/enarsi-rewrite",
  "model": "pro"
}
```
*(You can split into two smaller waves of 4 topics if preferred. If any topic returns an `error`, re-run `rewrite_topics.py` with just the failed topic ID(s).)*

### 3. Apply Batch 2 question & dynamic-template remaps
```bash
python3 scripts/content-qa/apply-remaps.py --work-dir /tmp/enarsi-rewrite
```
Because `/tmp/enarsi-rewrite/remap/` only contains the newly generated Batch 2 remap JSONs, this updates Batch 2 without disturbing the 10 already-remapped topics.

### 4. Run full verification across all 18 ENARSI topics
```bash
npm run typecheck
npm run lessons:check
npm run quiz:check:strict
npm run build
```
All 18 topics in `npm run lessons:check` should report `PASS`, `npm run quiz:check:strict` should report zero structural errors, and `npm run build` should succeed cleanly.

---

## Copy-Paste Prompt for a Future Agent

> Read `docs/enarsi-rewrite-workflow.md` and execute the Batch 2 rewrite procedure for the remaining 8 ENARSI topics (`mpls-l3vpn`, `dmvpn-architecture`, `device-access-aaa`, `router-security-copp-urpf`, `ipv6-first-hop-security`, `device-management`, `dhcp-ipv4-ipv6`, `network-assurance-troubleshooting`): dump questions via `scripts/content-qa/dump-questions.ts`, run `scripts/content-qa/workflows/rewrite_topics.py`, apply remaps via `scripts/content-qa/apply-remaps.py`, and verify with `npm run typecheck`, `npm run lessons:check`, `npm run quiz:check:strict`, and `npm run build`.
