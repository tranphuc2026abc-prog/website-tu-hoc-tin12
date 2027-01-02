#!/usr/bin/env python3
"""Build the public offline-pack manifest from the final staged Pages files."""
import argparse
import hashlib
import json
import re
from pathlib import Path

CORE_FILES = (
    "index.html", "course.html", "manifest.webmanifest",
    "assets/css/style.css", "assets/css/multigrade.css", "assets/css/panels.css",
    "assets/images/banner-tin-hoc-10-12.webp", "assets/images/pks-offline-icon.svg",
    "assets/js/course-loader.js", "assets/js/app.js", "assets/js/panels.js", "assets/js/offline.js",
)
GRADES = ("10", "11", "12")
MAX_PACK = 20 * 1024 * 1024
MAX_FILE = 8 * 1024 * 1024
SAFE_VERSION = re.compile(r"^[A-Za-z0-9._-]{1,128}$")


def read_static(root, path):
    resource = root / path
    if not resource.is_file() or resource.is_symlink() or not resource.resolve().is_relative_to(root):
        raise ValueError(f"Missing or unsafe static resource: {path}")
    return resource.read_bytes()


def parse_catalog(root, path, grade):
    raw = read_static(root, path).decode("utf-8")
    match = re.search(r"\.cat\s*=\s*(\{[\s\S]*\})\s*;?\s*$", raw)
    if not match:
        raise ValueError(f"Invalid catalog: {path}")
    catalog = json.loads(match.group(1))
    version = catalog.get("dataVersion")
    if not isinstance(version, str) or not SAFE_VERSION.fullmatch(version):
        raise ValueError(f"Invalid dataVersion in {path}")
    if not isinstance(catalog.get("lessons"), list) or not isinstance(catalog.get("qfiles"), list):
        raise ValueError(f"Invalid lesson/question lists in {path}")
    lesson_ids = [lesson["id"] for lesson in catalog["lessons"]]
    question_ids = catalog["qfiles"]
    for ids in (lesson_ids, question_ids):
        if not ids or len(ids) != len(set(ids)) or any(
            not isinstance(i, str) or not re.fullmatch(rf"(?:ICT|CS){grade}_B\d{{2}}", i) for i in ids
        ):
            raise ValueError(f"Invalid or duplicate grade-{grade} lesson identifier")
    if not set(question_ids).issubset(lesson_ids):
        raise ValueError("Question file is outside the lesson list")
    return version, lesson_ids, question_ids


def build(root):
    root = root.resolve()
    # Keep exact build version tokens from known public HTML and course loader only.
    # No generic query normalization, no Supabase config or data/exams.
    shared_versions = set()
    for path in ("index.html", "course.html", "assets/js/course-loader.js"):
        raw = read_static(root, path).decode("utf-8")
        shared_versions.update(re.findall(r"\?v=([A-Za-z0-9._-]{1,128})", raw))
    if len(shared_versions) > 32:
        raise ValueError("Too many public asset versions")
    shared_versions = sorted(shared_versions)

    def describe(path, versions):
        data = read_static(root, path)
        if not 0 < len(data) <= MAX_FILE:
            raise ValueError(f"Offline static resource too large or empty: {path}")
        return {
            "path": path,
            "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest(),
            "versions": versions,
        }

    common = [describe(path, shared_versions if path.endswith((".js", ".css")) else []) for path in CORE_FILES]
    packs = {}
    for grade in GRADES:
        catalog_path = "data/catalog.js" if grade == "12" else f"data/catalog-{grade}.js"
        data_version, lessons, questions = parse_catalog(root, catalog_path, grade)
        files = [*common, describe(catalog_path, shared_versions)]
        files += [describe(f"data/lessons/{lesson_id}.js", [data_version]) for lesson_id in lessons]
        files += [describe(f"data/questions/{lesson_id}.js", [data_version]) for lesson_id in questions]
        total = sum(f["bytes"] for f in files)
        if total > MAX_PACK or len(files) > 160:
            raise ValueError(f"Grade {grade} offline pack exceeds safety limits")
        revision = hashlib.sha256(json.dumps(files, ensure_ascii=True, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        packs[grade] = {"revision": revision, "dataVersion": data_version, "bytes": total, "files": files}
        print(f"Offline pack grade {grade}: {len(files)} public files, {total:,} bytes, revision {revision[:12]}")
    return {"schema": 1, "packs": packs}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path, help="Final Pages staging directory (_site)")
    args = parser.parse_args()
    manifest = build(args.site)
    data = json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + "\n"
    if len(data.encode("utf-8")) > 256 * 1024:
        raise ValueError("Offline manifest exceeds safety limit")
    (args.site / "offline-manifest.json").write_text(data, encoding="utf-8")


if __name__ == "__main__":
    main()
