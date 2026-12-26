#!/usr/bin/env python3
"""Regression tests for the public-pack manifest generated from staged Pages assets."""
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "build_offline_manifest.py"
SPEC = importlib.util.spec_from_file_location("pks_offline_builder", SCRIPT)
BUILDER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(BUILDER)


class BuilderTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        for path in BUILDER.CORE_FILES:
            self.write(path, b"public")
        self.write("course.html", b'<script src="assets/js/app.js?v=test-v2"></script>')
        self.write("assets/js/supabase-config.js", b"not included")
        self.write("assets/js/supabase-cloud.js", b"not included")
        self.write("data/exams/manifest.json", b"not included")
        self.write("lab.html", b"not included")
        self.write("matrix.html", b"not included")
        for grade in BUILDER.GRADES:
            ident = f"ICT{grade}_B01"
            cat = {
                "dataVersion": f"v-{grade}",
                "lessons": [{"id": ident}],
                "qfiles": [ident],
            }
            self.catalog(grade, cat)
            self.write(f"data/lessons/{ident}.js", b"public lesson")
            self.write(f"data/questions/{ident}.js", b"public question")

    def write(self, path, data):
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)

    def catalog(self, grade, data):
        self.write(
            "data/catalog.js" if grade == "12" else f"data/catalog-{grade}.js",
            ("window.T=window.T||{};window.T.cat=" + json.dumps(data) + ";").encode(),
        )

    def test_manifest_deterministic_digest_and_exact_allowlist(self):
        first = BUILDER.build(self.root)
        self.assertEqual(first, BUILDER.build(self.root))
        for grade, pack in first["packs"].items():
            expected = set(BUILDER.CORE_FILES) | {
                "data/catalog.js" if grade == "12" else f"data/catalog-{grade}.js",
                f"data/lessons/ICT{grade}_B01.js",
                f"data/questions/ICT{grade}_B01.js",
            }
            self.assertEqual({f["path"] for f in pack["files"]}, expected)
            self.assertEqual(pack["bytes"], sum(f["bytes"] for f in pack["files"]))
            for file in pack["files"]:
                content = (self.root / file["path"]).read_bytes()
                self.assertEqual(file["sha256"], hashlib.sha256(content).hexdigest())
                self.assertEqual(file["bytes"], len(content))
            app = next(f for f in pack["files"] if f["path"] == "assets/js/app.js")
            self.assertEqual(app["versions"], ["test-v2"])
            lesson = next(f for f in pack["files"] if "/lessons/" in f["path"])
            self.assertEqual(lesson["versions"], [f"v-{grade}"])
        self.write("data/questions/ICT12_B01.js", b"changed question")
        updated = BUILDER.build(self.root)
        self.assertNotEqual(first["packs"]["12"]["revision"], updated["packs"]["12"]["revision"])
        self.assertEqual(first["packs"]["10"]["revision"], updated["packs"]["10"]["revision"])

    def test_missing_resource_fails_closed(self):
        (self.root / "data/questions/ICT12_B01.js").unlink()
        with self.assertRaisesRegex(ValueError, "Missing or unsafe"):
            BUILDER.build(self.root)

    def test_reject_cross_grade_question(self):
        self.catalog("12", {"dataVersion":"v-12", "lessons":[{"id":"ICT12_B01"}], "qfiles":["ICT11_B01"]})
        with self.assertRaisesRegex(ValueError, "identifier"):
            BUILDER.build(self.root)

    def test_reject_unknown_question_in_catalog(self):
        self.catalog("12", {"dataVersion":"v-12", "lessons":[{"id":"ICT12_B01"}], "qfiles":["ICT12_B02"]})
        with self.assertRaisesRegex(ValueError, "outside the lesson list"):
            BUILDER.build(self.root)

    def test_reject_symlink(self):
        target = self.root / "course.html"
        target.unlink()
        target.symlink_to(self.root / "index.html")
        with self.assertRaisesRegex(ValueError, "Missing or unsafe"):
            BUILDER.build(self.root)


if __name__ == "__main__":
    unittest.main()
