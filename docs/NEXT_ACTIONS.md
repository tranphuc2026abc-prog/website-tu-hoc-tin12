# NEXT ACTIONS — theo thứ tự chặn phát hành

1. G6 head 004476e7d26ad051fac363d95678ea65f24a4fff đã xác minh 3/3 workflow SUCCESS, deploy skipped. G7 sửa kiểm định loại tệp/byte artifact, xác minh hash khi đọc cache và tránh trộn snapshot. G7 head 1253fc716be9e6ce22f10c97d374eae0dec42a66 đã xanh 3/3, gồm E2E cache bị sửa và scanner artifact. G8 head 17f4a8b đã đạt 40/40 và 3/3 CI, điểm 67/100. G9 bổ sung 8 phép đo Lighthouse mobile/desktop với evidence JSON và cổng ngưỡng định trước; kiểm tra CI đúng SHA, sửa lỗi thực tế nếu có (không merge khi thiếu cổng kiểm định).
2. 560 MCQ nháp mới và 84 nháp cũ đã có; thẩm định từng câu bằng công cụ nội bộ, sửa/loại câu chưa đạt, kiểm tra quyền duyệt rồi nhập nguồn qua PR riêng, gán mức độ nhận thức có căn cứ, rubric/đáp án; kiểm chứng toàn bộ nội dung 93 bài và metadata.
3. Xác nhận PPCT 4 định hướng đã đối chiếu; bổ sung CS 11–12/chuyên đề hoặc chốt chính thức phạm vi khác; gắn lớp, định hướng, học kỳ cho tiến độ và giao bài.
4. Nghiệm thu staging Supabase độc lập với 2 lớp/2 GV/2 HS giả lập; xác minh JWT/RLS/Edge live với staging (SQL RLS đã kiểm thử cô lập), role, đổi thiết bị, mất mạng, xung đột, rate limit, chấm điểm server nếu dùng chính thức. Không thay production trước phê duyệt.
5. Mở rộng lab gắn bài, mô phỏng, ma trận đủ metadata và duyệt đề, cá nhân hóa; verify đề tốt nghiệp/đáp án và đánh giá mức độ chính thức.
6. Đo WCAG, Lighthouse, đa trình duyệt và thiết bị thật; kiểm thử PWA HTTPS và đồng bộ khi nối lại mạng; backup/rollback.
7. Nghiệm thu với tổ chuyên môn, thí điểm có số liệu thật; phát hành chỉ sau phê duyệt và kiểm tra đúng commit. Không tự khai 100 điểm.

## G6 cập nhật
- 197 checklist, 28 bài và 1.375 nhãn đã có ứng viên với căn cứ. Dùng G6_DRAFT_ASSESSMENT.tsv để thẩm định chuyên môn theo ưu tiên (222 trước, 422 sau); kiểm tra lại từng phương án nhiễu, mức độ và PPCT, biên bản theo quy trình hiện có.
- Xem kết quả g6-quality trong Actions, xử lý các vấn đề axe/hiệu năng/bảo mật thực tế; xác nhận độc lập WCAG, Lighthouse, thiết bị thật và hosted staging. Không chữa lỗi bằng bỏ test hoặc tự cấp điểm.

- G8 đã có cổng bắt buộc Firefox/WebKit và 2 viewport trong Pages. G8 đã đạt 40/40 + 3/3 CI. G9 chạy Lighthouse trên artifact, giữ ngưỡng và kiểm tra WCAG/thiết bị thực, không lặp lại G6–G7 đã xác minh; duy trì cổng kiểm định chuyên môn và hosted staging. Xem docs/audit/G7_ARTIFACT_OFFLINE_INTEGRITY_2026-12-31.md.


Cập nhật 01/01/2027: staging Free Healthy ref jqfutmmnajwhketdbkzo đã hoàn thành 5 migration, kiểm thử quyền SQL với dữ liệu giả và rollback PASS. Không khởi tạo lại, không dùng production; xem G10 audit. Tiếp theo xác minh Auth/JWT/PostgREST và Edge thực trên đúng staging (credential chỉ dùng qua môi trường bí mật tối thiểu, không đưa vào repo/chat); kiểm thử đa thiết bị. G9 đã đọc report CI gốc, sửa root cause và bổ sung test; kiểm tra CI head mới, chỉ tính điểm khi các ngưỡng giữ nguyên và đạt. Hồ sơ 644 câu nháp vẫn cần nghiệm thu giáo viên.

## Cập nhật G11 — 01/01/2027
1. R3 hosted (P0): workflow `Hosted Supabase staging acceptance` đã có trên PR #88. Cần chủ dự án lưu 2 secrets **của staging** vào environment `pks-hosted-staging`: `PKS_STAGING_ANON_KEY` (publishable/anon) và `PKS_STAGING_SERVICE_ROLE_KEY` (secret/service_role). Không gửi khóa qua chat, không dùng PAT. Khi thiếu, job `live` FAIL với thông báo NOT RUN.
2. Edge `create-student-account` trên staging chưa deploy. Probe hosted báo rõ HTTP 404 nếu chưa có; phần Auth/REST/thu hồi vẫn chạy trước để có minh chứng riêng.
3. Sau khi hosted PASS: mở rộng probe cho giao bài/nộp bài (cần cleanup tối thiểu quyền vì `lesson_assignments.teacher_id` không cascade), rate limit cấp/reset tài khoản, sync đa thiết bị.
4. Giữ nguyên thứ tự P1–P4 ở trên; WCAG thủ công và thiết bị thật là điều kiện cho điểm cuối nhóm 9.
