#!/usr/bin/env python3
"""Extract raw practice exam questions from PDF (pdftotext) or CodingNConcepts HTML into JSON."""

import argparse
import html
import json
import os
import re
import subprocess


def extract_pdf(pdf_path: str) -> list[dict]:
    pdf_text = subprocess.check_output(["pdftotext", pdf_path, "-"], text=True)
    pdf_text = pdf_text.replace("\x0c", "\n")
    pdf_text = re.sub(r"©\s*\d{4}\s*.*?\n", "\n", pdf_text)

    m_ans = re.search(r"(?m)^(?:Questions and )?Answers\s*$", pdf_text)
    section = pdf_text[m_ans.end():] if m_ans else pdf_text

    parts = re.split(r"(?m)^(?=\s*\d+\.\s+)", section)
    blocks = {}
    for p in parts:
        p = p.strip()
        m = re.match(r"^(\d+)\.\s+(.*)", p, re.S)
        if m:
            blocks[int(m.group(1))] = m.group(2).strip()

    items = []
    for num in sorted(blocks.keys()):
        body = blocks[num]
        vid_m = re.search(r"Video Reference:\s*(.+)$", body, re.M)
        video_ref = vid_m.group(1).strip() if vid_m else ""
        body_no_vid = body[:vid_m.start()].strip() if vid_m else body

        exp_m = re.search(r"(?m)^Explanation:\s*(.*)$", body_no_vid, re.S)
        explanation = exp_m.group(1).strip() if exp_m else ""
        before_exp = body_no_vid[:exp_m.start()].strip() if exp_m else body_no_vid

        ans_m = re.search(r"(?m)^Answers?:\s*(.+)$", before_exp)
        answer = ans_m.group(1).strip() if ans_m else ""
        before_ans = before_exp[:ans_m.start()].strip() if ans_m else before_exp

        opt_matches = list(re.finditer(r"(?m)^([A-F])\.\s+", before_ans))
        if not opt_matches:
            question_text = before_ans
            options = []
        else:
            question_text = before_ans[:opt_matches[0].start()].strip()
            options = []
            for idx, om in enumerate(opt_matches):
                start = om.end()
                end = opt_matches[idx + 1].start() if idx + 1 < len(opt_matches) else len(before_ans)
                opt_text = re.sub(r"\s+", " ", before_ans[start:end].strip())
                options.append({"letter": om.group(1), "text": opt_text})

        explanation = re.sub(r"\s+", " ", explanation).strip()
        items.append(
            {
                "num": num,
                "question": question_text,
                "options": options,
                "answer": answer,
                "explanation": explanation,
                "videoRef": video_ref,
            }
        )
    return items


def strip_html_tags(raw: str) -> str:
    s = re.sub(r"<code>(.*?)</code>", r"`\1`", raw, flags=re.S)
    s = re.sub(r"<br\s*/?>", "\n", s)
    s = re.sub(r"<[^>]+>", "", s)
    return html.unescape(s).strip()


def extract_html(html_path: str) -> list[dict]:
    with open(html_path, "r", encoding="utf-8") as f:
        raw_html = f.read()

    start_idx = raw_html.find("<div autonumbering>")
    end_idx = raw_html.find("</div>", start_idx) if start_idx != -1 else -1
    chunk = raw_html[start_idx:end_idx] if start_idx != -1 and end_idx != -1 else raw_html

    tokens = re.split(r"(<h3[^>]*>.*?</h3>|<h6[^>]*>.*?</h6>)", chunk, flags=re.S)
    items = []
    current_domain = ""
    q_num = 0

    for i, tok in enumerate(tokens):
        if tok.startswith("<h3"):
            current_domain = strip_html_tags(tok)
        elif tok.startswith("<h6"):
            q_num += 1
            q_text = strip_html_tags(tok)
            after = tokens[i + 1] if i + 1 < len(tokens) else ""
            pre_blocks = re.findall(r"<pre[^>]*>(.*?)</pre>", after, flags=re.S)
            cli_extra = "\n".join(strip_html_tags(p) for p in pre_blocks) if pre_blocks else ""
            after_no_pre = re.sub(r"<pre[^>]*>.*?</pre>", "", after, flags=re.S)

            opt_lines = []
            for line in strip_html_tags(after_no_pre).splitlines():
                line = line.strip()
                if "⬜" in line:
                    opt_lines.append(line.replace("⬜", "").strip())

            p_blocks = re.findall(r"<p[^>]*>(.*?)</p>", after_no_pre, flags=re.S)
            extra_ctx = [
                strip_html_tags(pb)
                for pb in p_blocks
                if "⬜" not in strip_html_tags(pb) and strip_html_tags(pb)
            ]

            full_q = q_text
            if extra_ctx:
                full_q += "\n" + "\n".join(extra_ctx)
            if cli_extra:
                full_q += "\n```\n" + cli_extra + "\n```"

            items.append(
                {
                    "num": q_num,
                    "domain": current_domain,
                    "question": full_q,
                    "options": opt_lines,
                }
            )
    return items


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extract practice exam questions from a PDF or HTML file to JSON."
    )
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--pdf", help="Path to practice exam PDF file.")
    group.add_argument("--html", help="Path to saved HTML exam page.")
    parser.add_argument("--output", required=True, help="Output JSON file path.")
    args = parser.parse_args()

    items = extract_pdf(args.pdf) if args.pdf else extract_html(args.html)
    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2)

    print(f"Extracted {len(items)} items to {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
