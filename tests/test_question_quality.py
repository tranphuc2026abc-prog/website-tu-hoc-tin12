#!/usr/bin/env python3
"""Run: python tests/test_question_quality.py (does not rebuild the bank)."""
from pathlib import Path
import json
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from question_quality import placeholder_reason, quarantine_templates, validate_question_bank


class QuestionQualityTests(unittest.TestCase):
    def test_known_mcq_template(self):
        q = {"type": "mcq", "q": "Câu hỏi trắc nghiệm gốc 1 về HTML",
             "opts": [{"x": "Phương án nhiễu 1"}]}
        self.assertEqual(placeholder_reason(q), "mcq-template")

    def test_supplement_mcq_template_and_legitimate_question(self):
        synthetic = {"type": "mcq", "q": "Câu hỏi 1 bổ sung (Nhận biết): Nội dung trắc nghiệm 4 lựa chọn chuẩn hóa về HTML.",
                     "opts": [{"x": "Phương án A đúng chuẩn kiến thức cho câu 1"}, {"x": "Phương án B nhiễu 2"}]}
        self.assertEqual(placeholder_reason(synthetic), "mcq-supplement-template")
        legitimate = {"type": "mcq", "q": "Câu hỏi 1 bổ sung (Nhận biết): Nội dung trắc nghiệm 4 lựa chọn chuẩn hóa về HTML.",
                      "opts": [{"x": "Thẻ p"}, {"x": "Thẻ h1"}]}
        self.assertIsNone(placeholder_reason(legitimate))

    def test_empty_bank_is_valid(self):
        # An intentionally empty generated bank is safe, unlike a missing or stale file.
        with tempfile.TemporaryDirectory() as temp:
            data = Path(temp)
            (data / "questions").mkdir()
            for grade, count in ((10, 34), (11, 31), (12, 28)):
                for n in range(1, count + 1):
                    lid = f"ICT{grade}_B{n:02d}"
                    path = data / "questions" / f"{lid}.js"
                    path.write_text(f'(window.T=window.T||{{L:{{}},Q:{{}}}}).Q["{lid}"]=[];', encoding="utf-8")
            self.assertEqual(validate_question_bank(data), {"files": 93, "questions": 0})

    def test_known_tf_template(self):
        q = {"type": "tf", "q": "Xét tính Đúng/Sai của các mệnh đề liên quan đến bài 1: AI:",
             "sts": [{"x": "Mệnh đề a mô tả chính xác về nguyên lý của AI.",
                      "e": "Phân tích căn cứ Đúng/Sai cho từng ý a, b, c, d của bài 1."}]}
        self.assertEqual(placeholder_reason(q), "tf-template")

    def test_definition_essay_template(self):
        q = {"type": "essay", "q": "Trình bày khái niệm, vai trò và ý nghĩa cốt lõi của HTML.",
             "hint": "Hướng dẫn trả lời tự luận bài 7: Phân tích đầy đủ 3 ý trọng tâm gồm Định nghĩa, Vai trò ứng dụng và Các lưu ý thực hành của HTML."}
        self.assertEqual(placeholder_reason(q), "essay-definition-template")

    def test_procedure_essay_template(self):
        q = {"type": "essay", "q": "Nêu quy trình thực hành hoặc các bước triển khai kỹ thuật liên quan đến HTML.",
             "hint": "Các bước thực hiện theo chuẩn tài liệu nguồn: Bước 1 (Chuẩn bị/Khởi tạo), Bước 2 (Cấu hình/Thiết lập), Bước 3 (Kiểm tra/Xuất bản)."}
        self.assertEqual(placeholder_reason(q), "essay-procedure-template")

    def test_specific_essay_with_similar_stem_is_not_quarantined(self):
        q = {"type": "essay", "q": "Trình bày khái niệm, vai trò và ý nghĩa cốt lõi của HTML.",
             "hint": "HTML định nghĩa cấu trúc tài liệu bằng phần tử, ví dụ p biểu diễn đoạn văn."}
        self.assertIsNone(placeholder_reason(q))

    def test_real_tf_with_similar_stem_is_not_quarantined(self):
        q = {"type": "tf", "q": "Xét tính Đúng/Sai của các mệnh đề liên quan đến bài 1: AI:",
             "sts": [{"x": "Hệ thống AI có thể hỗ trợ phân loại hình ảnh.",
                      "a": True, "e": "Phân loại ảnh là một ứng dụng của thị giác máy tính."}]}
        self.assertIsNone(placeholder_reason(q))

    def test_quarantine_preserves_records_and_source(self):
        good = {"id": "good", "type": "mcq", "q": "Mã HTML nào là thẻ đoạn văn?"}
        bad = {"id": "bad", "type": "mcq", "q": "Câu hỏi trắc nghiệm gốc 1 về HTML",
               "opts": [{"x": "Phương án nhiễu 1"}], "src": "source.json", "st": "ok"}
        accepted, excluded = quarantine_templates([bad, good])
        self.assertEqual(accepted, [good])
        self.assertEqual(excluded[0]["id"], "bad")
        self.assertEqual(excluded[0]["source"], "source.json")
        self.assertEqual(excluded[0]["review_status"], "needs-review")
        self.assertEqual(bad["st"], "ok")

    def test_replacement_drafts_are_structured_and_not_approved(self):
        root = Path(__file__).resolve().parents[1]
        bundle = json.loads((root / "docs/audit/TIN12_DRAFT_REPLACEMENTS.json").read_text(encoding="utf-8"))
        drafts = bundle["questions"]
        self.assertEqual(len(drafts), 84)
        self.assertEqual(len({item["id"] for item in drafts}), 84)
        self.assertEqual(len({item["replaces"] for item in drafts}), 84)
        for n in range(1, 29):
            items = [q for q in drafts if q["lesson"] == f"ICT12_B{n:02d}"]
            self.assertEqual(sorted(q["type"] for q in items), ["essay", "essay", "tf"])
        for item in drafts:
            self.assertEqual(item["review_status"], "needs-review")
            self.assertNotEqual(item.get("st"), "ok")
            self.assertTrue(item["source_reference"] and item["q"])
            self.assertIsNone(placeholder_reason(item))
            if item["type"] == "tf":
                self.assertEqual(len(item["sts"]), 4)
                self.assertEqual({s["k"] for s in item["sts"]}, set("abcd"))
                self.assertTrue(all(type(s["a"]) is bool and s["e"] and s["x"] for s in item["sts"]))
            else:
                self.assertTrue(item["answer_hint"])

    def test_generated_bank_gate(self):
        with tempfile.TemporaryDirectory() as temp:
            data = Path(temp)
            (data / "questions").mkdir()
            for grade, count in ((10, 34), (11, 31), (12, 28)):
                for n in range(1, count + 1):
                    lid = f"ICT{grade}_B{n:02d}"
                    path = data / "questions" / f"{lid}.js"
                    good = [{"id": lid, "type": "mcq", "q": "Cú pháp nào đúng?"}]
                    path.write_text(f'(window.T=window.T||{{L:{{}},Q:{{}}}}).Q["{lid}"]={json.dumps(good)};', encoding="utf-8")
            self.assertEqual(validate_question_bank(data), {"files": 93, "questions": 93})
            lid = "ICT12_B28"
            bad = [{"id": "template", "type": "mcq", "q": "Câu hỏi trắc nghiệm gốc 1 về HTML",
                    "opts": [{"x": "Phương án nhiễu 1"}]}]
            (data / "questions" / f"{lid}.js").write_text(f'(window.T=window.T||{{L:{{}},Q:{{}}}}).Q["{lid}"]={json.dumps(bad, ensure_ascii=False)};', encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "ICT12_B28/template: mcq-template"):
                validate_question_bank(data)


if __name__ == "__main__":
    unittest.main()
