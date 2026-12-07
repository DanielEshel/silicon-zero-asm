**Goal:** lessons that teach a protocol in a logical order, one focused concept per lesson, following the packet headers — not an info dump.

Structure
- Topic → Parts (`sections`, ids `<topicId>-s1..sN`, 4–8 parts) → Lessons (`lessons`, ids `<partId>-l1..`, 2–8 per part).
- Part order: (1) Overview & fundamentals, (2..n) mechanism parts that follow the packet/message flow, then feature/design parts, and **the last part is always "Troubleshooting & Failure Modes"**.
- Part fields: `heading`, `summary` (1 sentence), `content` = 1–3 sentence intro saying what this part covers and why, `lessons`, `keyTakeaways` (3–6 bullets recapping the part). `edgeCases` only in the Troubleshooting part (3–8 items, each tied to a mechanism taught earlier, with "see Part N" in behavior text where useful). Part-level `headerDiagram`/`equipmentDiagram` optional (one equipmentDiagram per topic is enough, usually in Part 1 or the design part).
- One concept per lesson. A lesson's paragraphs must all be about its heading. Never drop an unrelated fact mid-paragraph (bad example: explaining Hello-based neighbor formation and then mentioning that MTU mismatch causes EXSTART — MTU belongs to the DBD lesson and to Troubleshooting).
- Order lessons so every concept is explained before it is used. If an overview must name something taught later, add "(Part N)".

Lesson anatomy (in this order)
1. What it is and why it exists (1 paragraph).
2. How it works, step by step (paragraphs and/or `sequence` for ordered processes/state machines/handshakes).
3. Where it lives in the packet: a `headerDiagrams` entry for every message/header/TLV/attribute/LSA the lesson covers. `encapsulationStack` shows the full wire stack from L2 to the item, with the item last (e.g. `['Ethernet II (EtherType 0x0800)', 'IPv4 (Protocol 89, TTL 1, dst 224.0.0.5)', 'OSPF Common Header (24 B)', 'Hello Body']`). `fields` list EVERY field in wire order with exact `bits` (e.g. '16 bits'), `offset` relative to the start of that header (e.g. 'Bytes 4–7'), a realistic `valueExample`, and a `description` that explains meaning, legal values and what the receiver does with it. Flag bytes: list each meaningful flag as its own field ('1 bit', offset 'Byte 22, bit 6') or explain every bit in the description. `totalOverheadBytes` = size of this header.
4. Rules/behaviors/defaults (Cisco IOS-XE defaults stated as such), with a `comparisonTable` where a comparison helps.
5. Optional single `callout` that is directly about this lesson (exam trap, RFC note, best practice).
6. Optional 2–4 `keyTakeaways`.

Style
- Paragraphs 2–5 sentences, ≤ ~110 words, plain technical English. No hype ("crucially", "exam-critical trap!"), no exclamation marks, no ALL-CAPS emphasis.
- Commands and literal values inside backticks: `ip ospf mtu-ignore`, `224.0.0.5`.
- Accuracy over volume: field widths/offsets/values must match the RFC. If unsure of a detail, omit it rather than guess.
- TS strings: single quotes; inside prose use the typographic apostrophe ’ (never a raw ' inside a single-quoted string). Avoid `${` in strings.
- Cover the ENARSI blueprint depth: config syntax and verification output belong in `cliCommands` (unchanged), but lessons may mention the key command that controls each mechanism.
