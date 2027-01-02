import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build_course_summary import generate


class CourseSummaryTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        for grade in ("10", "11", "12"):
            lesson = f"ICT{grade}_B01"
            no_bank = f"ICT{grade}_B02"
            self.put(f"data/catalog{'-' + grade if grade != '12' else ''}.js", ".cat=", {"dataVersion": "v1", "lessons": [{"id": lesson}, {"id": no_bank}], "qfiles": [lesson]})
            self.put(f"data/lessons/{lesson}.js", f'.L["{lesson}"]=', {"terms": [{"t": "test"}]})
            self.put(f"data/lessons/{no_bank}.js", f'.L["{no_bank}"]=', {"terms": []})
            self.put(f"data/questions/{lesson}.js", f'.Q["{lesson}"]=', [{"lesson": lesson, "st": "ok"}, {"lesson": lesson, "st": "review"}])

    def put(self, name, prefix, value):
        p = self.root / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text("(window.T=window.T||{L:{},Q:{}})" + prefix + json.dumps(value) + ";\n", encoding="utf-8")

    def test_counts_exclude_drafts_and_no_bank_is_zero(self):
        generate(self.root)
        for grade in ("10", "11", "12"):
            raw = (self.root / f"data/catalog{'-' + grade if grade != '12' else ''}.js").read_text()
            catalog = json.loads(raw.split(".cat=")[1].strip().removesuffix(";"))
            self.assertEqual(catalog["summary"], {f"ICT{grade}_B01": {"terms": 1, "questions": 1}, f"ICT{grade}_B02": {"terms": 0, "questions": 0}})
            self.assertEqual(catalog["dataVersion"], "v1")
        before = (self.root / "data/catalog.js").read_bytes()
        generate(self.root)
        self.assertEqual(before, (self.root / "data/catalog.js").read_bytes())

    def test_reject_cross_lesson_bank(self):
        self.put("data/questions/ICT12_B01.js", '.Q["ICT12_B01"]=', [{"lesson": "ICT12_B02", "st": "ok"}])
        with self.assertRaisesRegex(ValueError, "Invalid question list"):
            generate(self.root)

    def test_reject_missing_lesson(self):
        (self.root / "data/lessons/ICT10_B01.js").unlink()
        with self.assertRaisesRegex(ValueError, "Missing"):
            generate(self.root)


if __name__ == "__main__":
    unittest.main()
