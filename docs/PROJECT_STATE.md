# PROJECT STATE — PKS-DL-MASTER-001
Ngày 26/12/2026.
- Baseline main d86202963a0d23bc992906394ed67b8d9b8a1586; PR #88 draft, branch pks-dl/master-001-phase1-20261226, không tác động Supabase/main.
- GĐ1 head 2bc8a0b9b9f5f58c40aaea9a178ffe52a6ce445d, 2 CI success, điểm sàn 36/100. GĐ2 điểm sàn kỹ thuật 45/100, chờ full CI mới và xác nhận.
- VERIFIED (workspace): cổng câu hỏi mới loại 560 MCQ mẫu bổ sung; tổng cách ly 644, 2.186 khả dụng kỹ thuật, Tin12 chỉ 43 trong 10/28 bài. Không xác nhận duyệt chuyên môn.
- VERIFIED (workspace): đối chiếu PPCT 10 CS/ICT, 11 ICT, 12 ICT (70 tiết mỗi chương trình); kiểm thử 2/2 và Chromium; còn xác nhận tổ.
- VERIFIED (workspace): phòng lab thực thi Python/SQL WASM và HTML/CSS, 30 browser checkpoints; ma trận đúng quota hỗ trợ scope, 13 unit + 11 browser checkpoints; PWA chỉ cache công khai opt-in, 6 unit + 5 manifest + 8 browser checkpoints. Kiểm thử Chromium, không phải nghiệm thu mọi trình duyệt/thiết bị.
- IN_PROGRESS: GitHub Actions candidate, tích hợp build artifact; sau CI vẫn phải xử lý các yêu cầu chuyên môn/staging.
- NEEDS_HUMAN_REVIEW: 93 bài và các câu hỏi, metadata mức nhận thức, PPCT, ma trận theo văn bản/đề thực tế; 84 nháp GĐ1 và 54 MCQ nháp GĐ2 (3 câu x 18 bài: NB/TH/VD, 4 test cấu trúc/nguồn PASS) vẫn không đưa vào luyện tập.
- BLOCKED: môi trường staging Supabase và bộ dữ liệu/tài khoản giả lập, không deploy migration/Edge sản xuất; nguồn CS 11–12 chưa cung cấp.
- Chưa có phép merge/release production; không làm giả minh chứng ứng dụng thực tế hoặc kết quả thí điểm.
- Xem QUALITY_SCORECARD.md, NEXT_ACTIONS.md, ISSUE_REGISTER.md, docs/audit.
