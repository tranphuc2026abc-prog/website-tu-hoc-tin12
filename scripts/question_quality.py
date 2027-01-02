"""Conservative template quarantine for browser question data.

This is a publication quality control, not a subject-matter approval.
Original source records must remain in the authoring archive.
"""
import json
import re
from pathlib import Path


def placeholder_reason(question):
    """Identify known generic templates by their actual content, not by ID."""
    stem = question.get("q", "")
    kind = question.get("type")
    if kind == "mcq" and re.match(r"Câu hỏi trắc nghiệm gốc [0-9]+ về ", stem):
        if any(re.fullmatch(r"Phương án nhiễu [0-9]+", option.get("x", ""))
               for option in question.get("opts", [])):
            return "mcq-template"
    if kind == "mcq" and re.match(
        r"Câu hỏi [0-9]+ bổ sung \((?:Nhận biết|Thông hiểu|Vận dụng|Vận dụng cao)\): Nội dung trắc nghiệm 4 lựa chọn chuẩn hóa về ",
        stem,
    ):
        if any(re.fullmatch(r"Phương án [A-D] (?:đúng chuẩn kiến thức cho câu [0-9]+|nhiễu [0-9]+)", option.get("x", ""))
               for option in question.get("opts", [])):
            return "mcq-supplement-template"
    if kind == "tf":
        statements = question.get("sts", [])
        generic_stem = re.match(r"Xét tính Đúng/Sai của các mệnh đề liên quan đến bài \d+:", stem)
        generic_statements = [
            re.match(r"Mệnh đề [a-d] (?:mô tả chính xác về nguyên lý|đưa ra nhận định sai lệch về ứng dụng|khẳng định đúng đắn về đặc điểm thuộc tính|đưa ra giả định sai về phương pháp thực hành) ", item.get("x", ""))
            for item in statements
        ]
        generic_explanations = [
            re.fullmatch(r"Phân tích căn cứ Đúng/Sai cho từng ý a, b, c, d của bài \d+\.", item.get("e", ""))
            for item in statements
        ]
        if generic_stem and statements and (all(generic_statements) or all(generic_explanations)):
            return "tf-template"
    if kind == "essay":
        hint = question.get("hint", "")
        if (stem.startswith("Trình bày khái niệm, vai trò và ý nghĩa cốt lõi của ")
                and re.match(r"Hướng dẫn trả lời tự luận bài \d+: Phân tích đầy đủ 3 ý trọng tâm gồm Định nghĩa, Vai trò ứng dụng và Các lưu ý thực hành của ", hint)):
            return "essay-definition-template"
        if (stem.startswith("Nêu quy trình thực hành hoặc các bước triển khai kỹ thuật liên quan đến ")
                and hint.startswith("Các bước thực hiện theo chuẩn tài liệu nguồn: Bước 1 (Chuẩn bị/Khởi tạo), Bước 2 (Cấu hình/Thiết lập), Bước 3 (Kiểm tra/Xuất bản).")):
            return "essay-procedure-template"
    return None


def quarantine_templates(records):
    """Return publishable records and metadata for excluded templates, without mutation."""
    accepted, excluded = [], []
    for question in records:
        reason = placeholder_reason(question)
        if reason:
            excluded.append({
                "id": question.get("id"),
                "lesson": question.get("lesson"),
                "type": question.get("type"),
                "source": question.get("src"),
                "reason": reason,
                "review_status": "needs-review",
            })
        else:
            accepted.append(question)
    return accepted, excluded


def validate_question_bank(data_dir):
    """Fail the build if a generated question bank contains a known template.

    Accept legacy valid records without interpreting st='ok' as professional review.
    """
    data_dir = Path(data_dir)
    failures, files, total = [], 0, 0
    for grade, count in ((10, 34), (11, 31), (12, 28)):
        for n in range(1, count + 1):
            lid = f"ICT{grade}_B{n:02d}"
            path = data_dir / "questions" / f"{lid}.js"
            if not path.is_file():
                failures.append(f"{lid}: missing question data")
                continue
            files += 1
            raw = path.read_text(encoding="utf-8")
            match = re.search(r'\.Q\["' + re.escape(lid) + r'"\]=(\[.*\]);\s*$', raw, re.S)
            if not match:
                failures.append(f"{lid}: invalid browser question data")
                continue
            questions = json.loads(match.group(1))
            total += len(questions)
            for question in questions:
                reason = placeholder_reason(question)
                if reason:
                    failures.append(f"{lid}/{question.get('id')}: {reason}")
    if failures:
        raise ValueError("Known template or missing bank in generated data:\n" + "\n".join(failures))
    return {"files": files, "questions": total}
