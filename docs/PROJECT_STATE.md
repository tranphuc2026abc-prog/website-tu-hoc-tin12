# PROJECT STATE — PKS-DL-MASTER-001
Ngày 26/12/2026.
- Baseline main d86202963a0d23bc992906394ed67b8d9b8a1586; PR #88 draft, branch pks-dl/master-001-phase1-20261226, không tác động Supabase/main.
- GĐ1 head 2bc8a0b9b9f5f58c40aaea9a178ffe52a6ce445d, 2 CI success, điểm sàn 36/100. GĐ2 head 8384d3dadd1cd1855bf13faa47fe09f34d9f05aa: hai CI xanh (runs 51972116219 và 51972116329, deploy skipped), điểm sàn 46/100. GĐ3 ứng viên kỹ thuật 51/100, chờ CI head mới và xác nhận.
- VERIFIED (workspace): cổng câu hỏi mới loại 560 MCQ mẫu bổ sung; tổng cách ly 644, 2.186 khả dụng kỹ thuật, Tin12 chỉ 43 trong 10/28 bài. Không xác nhận duyệt chuyên môn.
- VERIFIED (workspace): đối chiếu PPCT 10 CS/ICT, 11 ICT, 12 ICT (70 tiết mỗi chương trình); kiểm thử 2/2 và Chromium; còn xác nhận tổ.
- VERIFIED (workspace): phòng lab thực thi Python/SQL WASM và HTML/CSS, 30 browser checkpoints; ma trận đúng quota hỗ trợ scope, 13 unit + 11 browser checkpoints; PWA chỉ cache công khai opt-in, 6 unit + 5 manifest + 8 browser checkpoints. Kiểm thử Chromium, không phải nghiệm thu mọi trình duyệt/thiết bị.
- VERIFIED (workspace): 560 MCQ nháp mới (224 NB/168 TH/112 VD/56 VDC; 20 câu x 28 bài); 4 test cấu trúc, nguồn, không trùng, không phát hành. 84 nháp GĐ1 vẫn riêng. Công cụ GV thẩm định, SHA-256, 5 unit và Chromium; chưa có quyết định thật. Cải chính 4 bài HTML/CSS, 2 regression. Lọc ICT/CS toàn learner, Chromium & offline 8/8. RLS 10/10 trên PG WASM cô lập claim giả lập, không phải Supabase staging.
- IN_PROGRESS: GitHub Actions candidate, tích hợp build artifact; sau CI vẫn phải xử lý các yêu cầu chuyên môn/staging.
- NEEDS_HUMAN_REVIEW: 93 bài và các câu hỏi, metadata mức nhận thức, PPCT, ma trận theo văn bản/đề thực tế; 84 nháp GĐ1 và 560 MCQ nháp GĐ2–3 vẫn không đưa vào luyện tập.
- BLOCKED: môi trường staging Supabase và bộ dữ liệu/tài khoản giả lập, không deploy migration/Edge sản xuất; nguồn CS 11–12 chưa cung cấp.
- Chưa có phép merge/release production; không làm giả minh chứng ứng dụng thực tế hoặc kết quả thí điểm.
- Xem QUALITY_SCORECARD.md, NEXT_ACTIONS.md, ISSUE_REGISTER.md, docs/audit.

## G6 — 27/12/2026
- G5 head 61776cbacf72ce8485a077e87ca39bc67628ff35 đạt 3/3 CI. G6 triển khai trên PR #88, main không đổi.
- VERIFIED dữ liệu: 197/197 checklist mới, tổng 232/232 câu ngắn/tự luận khối 10; 28/28 bài biên tập, 34/34 bài có 167 thuật ngữ; 1.375/1.375 nhãn (1.329 nguồn, 46 đề xuất). Tất cả chờ GV thẩm định.
- VERIFIED rà soát sơ bộ: 644 hồ sơ từng câu, sửa 10 ứng viên, 222 ưu tiên và 422 thông thường; chưa có receipt duyệt của giáo viên, giữ cách ly.
- IN_PROGRESS cổng bảo mật/hiệu năng/tiếp cận trên artifact; không tự tuyên bố 100/100. Xem docs/audit/G6_RELEASE_QUALITY.md và CI của head hiện tại.
