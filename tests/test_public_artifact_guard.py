#!/usr/bin/env python3
"""Regression tests for staged public-artifact checks; no real credentials."""
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from check_g6_public_artifact import scan

REQUIRED = (
    "index.html", "course.html", "matrix.html", "lab.html",
    "curriculum.html", "de-thi-tot-nghiep.html",
    "data/catalog.js", "data/catalog-10.js", "data/catalog-11.js",
)

class PublicArtifactGuardTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        for p in REQUIRED:
            f = self.root / p
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_text("public fixture", encoding="utf-8")

    def flags(self):
        return scan(self.root)["violations"]

    def test_benign_allowlist(self):
        self.assertEqual(self.flags(), [])

    def test_quarantined_draft_in_alternate_js_syntax(self):
        f = self.root / "assets/js/embedded-bank.js"
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text("const question = {id:'DRAFT-T12-B01-001'};", encoding="utf-8")
        self.assertIn(["assets/js/embedded-bank.js", "unapproved-draft"], self.flags())

    def test_quarantined_draft_inside_html_payload(self):
        (self.root / "index.html").write_text("<script>/* DRAFT-T12-TEST */</script>", encoding="utf-8")
        self.assertIn(["index.html", "unapproved-draft"], self.flags())

    def test_private_and_key_file_blocked(self):
        f = self.root / "supabase/private.json"
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text("{}", encoding="utf-8")
        (self.root / ".env.production").write_text("test-only", encoding="utf-8")
        self.assertIn(["supabase/private.json", "forbidden-path"], self.flags())
        self.assertIn([".env.production", "forbidden-path"], self.flags())

    def test_missing_required_entrypoint(self):
        (self.root / "matrix.html").unlink()
        self.assertIn(["matrix.html", "missing-public-file"], self.flags())

if __name__ == "__main__":
    unittest.main()
