#!/usr/bin/env python3
"""Audit JSON question bank files for option-length bias, giveaways, leaks, and duplicates."""

import argparse
import json
import os
import re
import sys
from collections import Counter

DEFAULT_ENARSI_TOPICS = {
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
}

GIVEAWAY_RE = re.compile(
    r"\b(because|since|so that|therefore|which ensures|which prevents|meaning that)\b",
    re.IGNORECASE,
)
ARTIFACT_RE = re.compile(r"\b(no,\s*wait|wait:|todo|fixme)\b", re.IGNORECASE)
LEAK_RE = re.compile(r'cliSnippet|optionBreakdown|\$cli|"\}\s*\]\s*\}')


def tokenize(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]{3,}", text.lower()))


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Audit QuizQuestion JSON files for length bias, giveaways, and structural issues."
    )
    parser.add_argument("files", nargs="+", help="One or more JSON question files to audit.")
    parser.add_argument(
        "--out-flagged",
        help="Optional path to write flagged questions & Jaccard overlap report JSON.",
    )
    parser.add_argument(
        "--valid-topics",
        help="Comma-separated list of allowed topicIds (defaults to the 18 ENARSI topics).",
    )
    parser.add_argument(
        "--any-topic",
        action="store_true",
        help="Disable topicId allowlist validation (useful for new certifications).",
    )
    parser.add_argument(
        "--skip-section-check",
        action="store_true",
        help="Skip checking that sectionId starts with '<topicId>-s'.",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit non-zero if any file exceeds 40%% longest_is_corr or structural errors exist.",
    )
    args = parser.parse_args()

    valid_topics = (
        None
        if args.any_topic
        else (
            {t.strip() for t in args.valid_topics.split(",") if t.strip()}
            if args.valid_topics
            else DEFAULT_ENARSI_TOPICS
        )
    )

    all_qs = []
    flagged = []
    structural_errors = []
    high_bias_files = []

    for fpath in args.files:
        with open(fpath, "r", encoding="utf-8") as f:
            qs = json.load(f)
        label = os.path.basename(fpath)

        longest_any = 0
        strict_longest = 0
        sum_ratio = 0.0

        for q in qs:
            all_qs.append((label, q))
            opts = q.get("options", [])
            corr_set = set(q.get("correctOptionIds", []))
            lens = {o["id"]: len(o["text"]) for o in opts}

            if not opts or not corr_set:
                structural_errors.append(f"{label} {q.get('id')}: missing options or correctOptionIds")
                continue

            max_len = max(lens.values())
            max_ids = {k for k, v in lens.items() if v == max_len}
            if max_ids & corr_set:
                longest_any += 1
            if len(max_ids) == 1 and (max_ids & corr_set):
                strict_longest += 1

            corr_lens = [lens[o["id"]] for o in opts if o["id"] in corr_set]
            wrong_lens = [lens[o["id"]] for o in opts if o["id"] not in corr_set]
            reasons = []

            if corr_lens and wrong_lens:
                avg_c = sum(corr_lens) / len(corr_lens)
                avg_w = sum(wrong_lens) / len(wrong_lens)
                sum_ratio += avg_c / max(1.0, avg_w)

                if max(corr_lens) > 1.25 * max(wrong_lens):
                    reasons.append(f"max_corr({max(corr_lens)}) > 1.25*max_wrong({max(wrong_lens)})")
                if avg_c > 1.30 * avg_w:
                    reasons.append(f"avg_corr({avg_c:.1f}) > 1.30*avg_w({avg_w:.1f})")
                if (
                    len(max_ids) == 1
                    and (max_ids & corr_set)
                    and max(corr_lens) - max(wrong_lens) >= 6
                ):
                    reasons.append(f"strictly_longest(+{max(corr_lens) - max(wrong_lens)} chars)")

            corr_texts = [o["text"] for o in opts if o["id"] in corr_set]
            wrong_texts = [o["text"] for o in opts if o["id"] not in corr_set]
            if any(GIVEAWAY_RE.search(t) for t in corr_texts) and not any(
                GIVEAWAY_RE.search(t) for t in wrong_texts
            ):
                reasons.append("giveaway_because_in_correct_only")

            texts = (
                [q.get("prompt", ""), q.get("explanation", "")]
                + [o["text"] for o in opts]
                + list((q.get("optionBreakdown") or {}).values())
            )
            for t in texts:
                if r'\"' in t or r"\n" in t or LEAK_RE.search(t):
                    structural_errors.append(f"{label} {q['id']}: escape or JSON leak in text")
                if ARTIFACT_RE.search(t):
                    structural_errors.append(f"{label} {q['id']}: drafting artifact in text")

            if valid_topics is not None and q.get("topicId") not in valid_topics:
                structural_errors.append(f"{label} {q['id']}: invalid topicId {q.get('topicId')}")
            if not args.skip_section_check and q.get("sectionId"):
                if not q["sectionId"].startswith(q["topicId"] + "-s"):
                    structural_errors.append(
                        f"{label} {q['id']}: invalid sectionId {q['sectionId']}"
                    )

            opt_ids = [o["id"] for o in opts]
            if any(c not in opt_ids for c in corr_set):
                structural_errors.append(f"{label} {q['id']}: invalid correctOptionIds")
            if q.get("format") == "multi-select" and len(corr_set) < 2:
                structural_errors.append(f"{label} {q['id']}: multi-select needs >=2 correctOptionIds")
            if q.get("format") != "multi-select" and len(corr_set) != 1:
                structural_errors.append(f"{label} {q['id']}: single choice needs 1 correctOptionId")
            if q.get("optionBreakdown") and set(q["optionBreakdown"].keys()) != set(opt_ids):
                structural_errors.append(f"{label} {q['id']}: optionBreakdown key mismatch")

            if reasons:
                flagged.append({"id": q["id"], "file": label, "reasons": reasons})

        total = max(1, len(qs))
        longest_pct = 100.0 * longest_any / total
        strict_pct = 100.0 * strict_longest / total
        avg_ratio = sum_ratio / total
        print(
            f"{label:28s}: n={len(qs):3d} | longest_corr={longest_pct:5.1f}% | "
            f"strict_longest={strict_pct:5.1f}% | avg(c/w)={avg_ratio:.2f}"
        )
        if longest_pct > 40.0:
            high_bias_files.append((label, longest_pct))

    id_counts = Counter(q["id"] for _, q in all_qs)
    dup_ids = [k for k, v in id_counts.items() if v > 1]
    if dup_ids:
        structural_errors.append(f"Duplicate IDs: {dup_ids}")

    jaccard_pairs = []
    toks = [(q["id"], q.get("topicId", ""), tokenize(q.get("prompt", ""))) for _, q in all_qs]
    for i in range(len(toks)):
        for j in range(i + 1, len(toks)):
            if toks[i][1] != toks[j][1]:
                continue
            inter = len(toks[i][2] & toks[j][2])
            union = len(toks[i][2] | toks[j][2])
            if union > 0 and inter / union >= 0.65:
                jaccard_pairs.append((toks[i][0], toks[j][0], round(inter / union, 2)))

    print(f"Duplicate IDs: {dup_ids}")
    print(f"High prompt-overlap pairs (>=0.65 within same topic): {len(jaccard_pairs)}")
    print(f"Flagged length/wording outliers: {len(flagged)}/{len(all_qs)}")

    if args.out_flagged:
        os.makedirs(os.path.dirname(os.path.abspath(args.out_flagged)), exist_ok=True)
        with open(args.out_flagged, "w", encoding="utf-8") as f:
            json.dump({"flagged": flagged, "jaccard_pairs": jaccard_pairs}, f, indent=2)
        print(f"Wrote flagged report to {args.out_flagged}")

    if structural_errors:
        print("\nStructural errors:", file=sys.stderr)
        for err in structural_errors:
            print(f"  ERROR: {err}", file=sys.stderr)
        return 1

    if args.strict and high_bias_files:
        print(
            f"\nStrict bias check failed (>40% longest_corr): {high_bias_files}",
            file=sys.stderr,
        )
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
