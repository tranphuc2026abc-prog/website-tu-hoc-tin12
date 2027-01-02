#!/usr/bin/env python3
"""Derive startup statistics from the exact public lesson/question files."""
import argparse
import json
import re
from pathlib import Path
from build_offline_manifest import GRADES, read_static, parse_catalog


def parse_member(root, folder, member, lesson_id):
    path = f"data/{folder}/{lesson_id}.js"
    # The repository's JS data files are JSON assignments, never executed at build time.
    raw = read_static(root, path).decode("utf-8")
    match = re.search(rf'\.{member}\["{re.escape(lesson_id)}"\]\s*=\s*([\s\S]+?)\s*;?\s*$', raw)
    if not match:
        raise ValueError(f"Invalid {member} assignment in {path}")
    return json.loads(match.group(1))


def generate(root):
    root = root.resolve()
    for grade in GRADES:
        path = "data/catalog.js" if grade == "12" else f"data/catalog-{grade}.js"
        _version, lessons, questions = parse_catalog(root, path, grade)
        raw = read_static(root, path).decode("utf-8")
        match = re.search(r"\.cat\s*=\s*(\{[\s\S]*\})\s*;?\s*$", raw)
        catalog = json.loads(match.group(1))
        summary = {}
        for lesson_id in lessons:
            lesson = parse_member(root, "lessons", "L", lesson_id)
            terms = lesson.get("terms") if isinstance(lesson, dict) else None
            if not isinstance(terms, list):
                raise ValueError(f"Invalid terms for {lesson_id}")
            bank = parse_member(root, "questions", "Q", lesson_id) if lesson_id in questions else []
            if not isinstance(bank, list) or any(not isinstance(q, dict) or q.get("lesson") != lesson_id for q in bank):
                raise ValueError(f"Invalid question list for {lesson_id}")
            summary[lesson_id] = {"terms": len(terms), "questions": sum(q.get("st") == "ok" for q in bank)}
        catalog["summary"] = summary
        # Keep the source dataVersion for resource URLs; the offline manifest hashes these new catalog bytes.
        (root / path).write_text(raw[:match.start(1)] + json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
        print(f"Course summary grade {grade}: {len(summary)} lessons")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    generate(parser.parse_args().site)
