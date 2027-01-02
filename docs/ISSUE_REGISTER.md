# Sổ theo dõi vấn đề PKS-DL

Baseline d86202963a0d23bc992906394ed67b8d9b8a1586. Severity = mức ưu tiên khắc phục, không coi trạng thái sửa mã là đã sửa sản xuất.

| ID | Mức | Nhóm lỗi | Trạng thái nhánh / điều kiện đóng |
|---|---|---|---|
| DL-01 | HIGH | Khối 10/11 không được đồng bộ đúng vùng lưu trữ; sự kiện không nhất quán | IN_PROGRESS: sửa app/cloud; mock pass; CI + staging |
| DL-02 | HIGH | Tiến độ giáo viên cố định 28 bài và thiếu phân trang | IN_PROGRESS: catalog, dedup, trang dữ liệu; staging xác nhận phạm vi |
| DL-03 | HIGH | 644 câu mẫu Tin12 trong baseline (đính chính: 560 bổ sung bị bỏ sót GĐ1) | IN_PROGRESS: đã cách ly 644 ở build + 28 JS; Tin12 chỉ 43, 18 bài trống; 560 MCQ nháp thay thế và 84 nháp cũ đã có, chờ GV duyệt; CI, production verify |
| DL-04 | HIGH | Chấm điểm luyện tập phía trình duyệt không bảo đảm tính toàn vẹn điểm chính thức | PENDING: ghi nhãn tự luyện; thiết kế chấm server trước khi tính chính thức |
| DL-05 | HIGH | Cơ chế cấp lại tài khoản, bảo vệ dữ liệu nhập/xuất và đổi tài khoản | IN_PROGRESS: handler + test mock, UI gia cố; staging bắt buộc |
| DL-06 | HIGH | Thẩm định câu hỏi và PPCT chưa có hồ sơ đầy đủ | NEEDS_HUMAN_REVIEW: thẩm định 93 bài, 2.186 câu, 84 nháp GĐ1 và 560 MCQ thay thế đã soạn, cần duyệt |
| DL-07 | MEDIUM | 14/34 bài 10 chưa phân loại, định hướng chưa được quản lý rõ | IN_PROGRESS: đã đối chiếu PPCT 10 ICT/CS, 11/12 ICT; bộ lọc learner thật; còn GV xác nhận và CS 11/12 |
| DL-08 | MEDIUM | 28 tệp lessons cũ trùng; HTML một tệp có thể stale | PENDING: chưa xóa; build & verify trước phát hành |
| DL-09 | MEDIUM | Guard dữ liệu thi thử và điểm lưu thiết bị | IN_PROGRESS: bổ sung test, nhãn; CI toàn bank |
| DL-10 | HIGH | Môi trường staging và test RLS vắng | IN_PROGRESS: 10/10 RLS PG WASM claim giả; BLOCKED Supabase staging độc lập/JWT/Edge thật |
| DL-11 | MEDIUM | CI cần cô lập quyền triển khai, kiểm tra cả branch mới | IN_PROGRESS: workflow đề xuất; đợi kiểm tra Actions |
| DL-12 | HIGH | PWA, lab tương tác, ma trận đề, cá nhân hóa và giao bài chưa nghiệm thu | IN_PROGRESS: lab/ma trận/PWA chạy Chromium, CI + staging; cá nhân hóa/giao bài còn thiếu |
| DL-13 | MEDIUM | AI KTC draft #87 chưa nghiệm thu end-to-end | PENDING; không hợp nhất nhánh khác |
| DL-14 | MEDIUM | Hiệu năng và WCAG chưa đo chính thức | PENDING |
| DL-15 | MEDIUM | 5 Đ/S thiếu giải thích, một tự luận thiếu rubric | NEEDS_HUMAN_REVIEW: không xóa câu hợp lệ |

| DL-16 | HIGH | Các diễn giải HTML/CSS sai hoặc đơn giản hóa ở Tin12 B12/14/16/17 | IN_PROGRESS: đã sửa nguồn và dữ liệu legacy, test 2/2; kiểm định toàn bộ 93 bài còn thiếu |

Chi tiết bằng chứng kỹ thuật: docs/audit. Cần xác nhận mọi tiêu chí đóng theo commit cụ thể.
