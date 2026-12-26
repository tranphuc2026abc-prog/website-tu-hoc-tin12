# Sổ theo dõi vấn đề PKS-DL

Baseline d86202963a0d23bc992906394ed67b8d9b8a1586. Severity = mức ưu tiên khắc phục, không coi trạng thái sửa mã là đã sửa sản xuất.

| ID | Mức | Nhóm lỗi | Trạng thái nhánh / điều kiện đóng |
|---|---|---|---|
| DL-01 | HIGH | Khối 10/11 không được đồng bộ đúng vùng lưu trữ; sự kiện không nhất quán | IN_PROGRESS: sửa app/cloud; mock pass; CI + staging |
| DL-02 | HIGH | Tiến độ giáo viên cố định 28 bài và thiếu phân trang | IN_PROGRESS: catalog, dedup, trang dữ liệu; staging xác nhận phạm vi |
| DL-03 | HIGH | 84 câu mẫu Tin12 còn phát hành | IN_PROGRESS: đã cách ly ở nguồn build + 28 JS; CI, production verify, 84 câu nháp chờ GV |
| DL-04 | HIGH | Chấm điểm luyện tập phía trình duyệt không bảo đảm tính toàn vẹn điểm chính thức | PENDING: ghi nhãn tự luyện; thiết kế chấm server trước khi tính chính thức |
| DL-05 | HIGH | Cơ chế cấp lại tài khoản, bảo vệ dữ liệu nhập/xuất và đổi tài khoản | IN_PROGRESS: handler + test mock, UI gia cố; staging bắt buộc |
| DL-06 | HIGH | Thẩm định câu hỏi và PPCT chưa có hồ sơ đầy đủ | NEEDS_HUMAN_REVIEW: thẩm định 93 bài, 2.746 câu và 84 câu bổ sung |
| DL-07 | MEDIUM | 14/34 bài 10 chưa phân loại, định hướng chưa được quản lý rõ | NEEDS_HUMAN_REVIEW: PPCT CS/ICT |
| DL-08 | MEDIUM | 28 tệp lessons cũ trùng; HTML một tệp có thể stale | PENDING: chưa xóa; build & verify trước phát hành |
| DL-09 | MEDIUM | Guard dữ liệu thi thử và điểm lưu thiết bị | IN_PROGRESS: bổ sung test, nhãn; CI toàn bank |
| DL-10 | HIGH | Môi trường staging và test RLS vắng | BLOCKED: cần môi trường thử độc lập |
| DL-11 | MEDIUM | CI cần cô lập quyền triển khai, kiểm tra cả branch mới | IN_PROGRESS: workflow đề xuất; đợi kiểm tra Actions |
| DL-12 | HIGH | PWA, lab tương tác, ma trận đề, cá nhân hóa và giao bài chưa nghiệm thu | PENDING |
| DL-13 | MEDIUM | AI KTC draft #87 chưa nghiệm thu end-to-end | PENDING; không hợp nhất nhánh khác |
| DL-14 | MEDIUM | Hiệu năng và WCAG chưa đo chính thức | PENDING |
| DL-15 | MEDIUM | 5 Đ/S thiếu giải thích, một tự luận thiếu rubric | NEEDS_HUMAN_REVIEW: không xóa câu hợp lệ |

Chi tiết bằng chứng kỹ thuật: docs/audit. Cần xác nhận mọi tiêu chí đóng theo commit cụ thể.
