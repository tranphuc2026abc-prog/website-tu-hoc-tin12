#!/usr/bin/env python3
"""Regression tests for staged public-artifact checks; no real credentials."""
import hashlib
import json
import sys
import zipfile
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from check_g6_public_artifact import PINNED_RUNTIME, scan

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

    def test_draft_marker_in_nontext_extensions_is_not_skipped(self):
        for path in ("assets/export.csv", "assets/README.md", "assets/NOTICE",
                     "assets/image.png", "assets/exam.pdf"):
            f = self.root / path
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_bytes(b"fixture\x00DRAFT-T12-TEST")
        for path in ("assets/export.csv", "assets/README.md", "assets/NOTICE",
                     "assets/image.png", "assets/exam.pdf"):
            with self.subTest(path=path):
                self.assertIn([path, "unapproved-draft"], self.flags())

    def test_unknown_extension_and_archive_fail_closed(self):
        (self.root / "unexpected.csv").write_text("public-looking fixture")
        with zipfile.ZipFile(self.root / "unexpected.zip", "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("hidden.txt", "DRAFT-T12-TEST")
        self.assertIn(["unexpected.csv", "unsupported-public-type"], self.flags())
        self.assertIn(["unexpected.zip", "unsupported-public-type"], self.flags())

    def test_pinned_runtime_archive_does_not_accept_modified_bytes(self):
        f = self.root / "assets/vendor/lab/python_stdlib.zip"
        f.parent.mkdir(parents=True)
        with zipfile.ZipFile(f, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("new.txt", "test")
        self.assertIn(["assets/vendor/lab/python_stdlib.zip", "runtime-digest-mismatch"], self.flags())

    def test_only_exact_pinned_archive_bytes_are_accepted(self):
        path = "assets/vendor/lab/python_stdlib.zip"
        f = self.root / path
        f.parent.mkdir(parents=True)
        with zipfile.ZipFile(f, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("fixture.txt", "public fixture")
        # Substitute a synthetic digest; no real third-party binary in unit tests.
        with patch.dict(PINNED_RUNTIME, {path: hashlib.sha256(f.read_bytes()).hexdigest()}):
            self.assertEqual(self.flags(), [])
            (self.root / "copy.zip").write_bytes(f.read_bytes())
            self.assertIn(["copy.zip", "unsupported-public-type"], self.flags())
            f.write_bytes(f.read_bytes() + b"modified")
            self.assertIn([path, "runtime-digest-mismatch"], self.flags())

    def test_binary_secret_detected_without_disclosing_value(self):
        f = self.root / "example.pdf"
        synthetic = "sb_" + "secret_" + "z" * 24
        f.write_bytes(b"%PDF-fixture\x00" + synthetic.encode())
        report = scan(self.root)
        self.assertIn(["example.pdf", "supabase-secret"], report["violations"])
        self.assertNotIn(synthetic, json.dumps(report))

    def test_forbidden_path_case_and_hidden_components(self):
        for path in ("Assets/Docs/readme.txt", "assets/.ENV.local", "assets/.git/config"):
            f = self.root / path
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_text("fixture")
            self.assertIn([path, "forbidden-path"], self.flags())

    def test_scan_counts_actual_binary_file(self):
        baseline = scan(self.root)
        blob = b"\x89PNG\r\n\x1a\n" + bytes(range(256))
        (self.root / "image.png").write_bytes(blob)
        report = scan(self.root)
        self.assertEqual(report["violations"], [])
        self.assertEqual(report["files_scanned"], baseline["files_scanned"] + 1)
        self.assertEqual(report["bytes_scanned"], baseline["bytes_scanned"] + len(blob))

    def test_required_symlink_does_not_satisfy_entrypoint(self):
        f = self.root / "matrix.html"
        f.unlink()
        f.symlink_to(self.root / "index.html")
        self.assertIn(["matrix.html", "symlink"], self.flags())
        self.assertIn(["matrix.html", "missing-public-file"], self.flags())

    def test_missing_required_entrypoint(self):
        (self.root / "matrix.html").unlink()
        self.assertIn(["matrix.html", "missing-public-file"], self.flags())

if __name__ == "__main__":
    unittest.main()
