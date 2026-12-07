#!/usr/bin/env python3
"""Serialize a QuizQuestion JSON array into a cleanly formatted TypeScript data module."""

import argparse
import json
import os

KEY_ORDER = [
    "id",
    "certId",
    "topicId",
    "sectionId",
    "conceptTag",
    "isDynamic",
    "relatedTopicIds",
    "scope",
    "format",
    "difficulty",
    "prompt",
    "cliSnippet",
    "options",
    "correctOptionIds",
    "explanation",
    "optionBreakdown",
    "commandOrRfcRef",
]


def unescape_str(value: str) -> str:
    """Collapse accidental double-escaped quotes from LLM JSON outputs."""
    while r'\"' in value:
        value = value.replace(r'\"', '"')
    return value.strip()


def ts_str(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


def clean_question(q: dict, clean_escapes: bool) -> dict:
    if not clean_escapes:
        return q
    cleaned = dict(q)
    for field in ("prompt", "explanation", "commandOrRfcRef", "conceptTag"):
        if isinstance(cleaned.get(field), str):
            cleaned[field] = unescape_str(cleaned[field])
    if isinstance(cleaned.get("options"), list):
        cleaned["options"] = [
            {"id": o["id"], "text": unescape_str(o["text"])}
            for o in cleaned["options"]
        ]
    if isinstance(cleaned.get("optionBreakdown"), dict):
        cleaned["optionBreakdown"] = {
            k: unescape_str(v) for k, v in cleaned["optionBreakdown"].items()
        }
    return cleaned


def format_question(q: dict) -> str:
    lines = ["  {"]
    for key in KEY_ORDER:
        if key not in q or q[key] is None:
            continue
        val = q[key]
        if key == "options":
            lines.append("    options: [")
            for opt in val:
                lines.append(
                    f"      {{ id: {ts_str(opt['id'])}, text: {ts_str(opt['text'])} }},"
                )
            lines.append("    ],")
        elif key in ("correctOptionIds", "relatedTopicIds"):
            arr = ", ".join(ts_str(x) for x in val)
            lines.append(f"    {key}: [{arr}],")
        elif key == "optionBreakdown":
            lines.append("    optionBreakdown: {")
            for bk, bv in val.items():
                lines.append(f"      {ts_str(bk)}: {ts_str(bv)},")
            lines.append("    },")
        elif key == "isDynamic":
            lines.append(f"    isDynamic: {'true' if val else 'false'},")
        else:
            lines.append(f"    {key}: {ts_str(val)},")
    lines.append("  },")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Convert a QuizQuestion JSON file into a TypeScript QuizQuestion[] module."
    )
    parser.add_argument("--input", required=True, help="Input JSON file path.")
    parser.add_argument("--output", required=True, help="Output TypeScript file path.")
    parser.add_argument(
        "--export",
        required=True,
        help="Exported TypeScript constant name (e.g. ENARSI_QUESTIONS_EXAM_BANK).",
    )
    parser.add_argument(
        "--no-clean-escapes",
        action="store_true",
        help="Preserve strings verbatim without collapsing double-escaped quotes.",
    )
    args = parser.parse_args()

    with open(args.input, "r", encoding="utf-8") as f:
        raw_questions = json.load(f)

    clean_escapes = not args.no_clean_escapes
    questions = [clean_question(q, clean_escapes) for q in raw_questions]

    out_lines = [
        "import type { QuizQuestion } from '@/types';",
        "",
        f"export const {args.export}: QuizQuestion[] = [",
    ]
    for q in questions:
        out_lines.append(format_question(q))
    out_lines.append("];")
    out_lines.append("")

    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
    with open(args.output, "w", encoding="utf-8") as f:
        f.write("\n".join(out_lines))

    print(f"Wrote {len(questions)} questions to {args.output} ({args.export})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
