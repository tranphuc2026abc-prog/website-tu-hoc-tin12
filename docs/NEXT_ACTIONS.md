# NEXT ACTIONS — theo thứ tự chặn phát hành

1. Chạy Actions cả hai workflow trên commit GĐ3; GĐ2 đã xanh; sửa lỗi cho đến xanh. Kiểm tra artifact Pages (không merge khi thiếu cổng kiểm định).
2. 560 MCQ nháp mới và 84 nháp cũ đã có; thẩm định từng câu bằng công cụ nội bộ, sửa/loại câu chưa đạt, kiểm tra quyền duyệt rồi nhập nguồn qua PR riêng, gán mức độ nhận thức có căn cứ, rubric/đáp án; kiểm chứng toàn bộ nội dung 93 bài và metadata.
3. Xác nhận PPCT 4 định hướng đã đối chiếu; bổ sung CS 11–12/chuyên đề hoặc chốt chính thức phạm vi khác; gắn lớp, định hướng, học kỳ cho tiến độ và giao bài.
4. Nghiệm thu staging Supabase độc lập với 2 lớp/2 GV/2 HS giả lập; xác minh JWT/RLS/Edge live với staging (SQL RLS đã kiểm thử cô lập), role, đổi thiết bị, mất mạng, xung đột, rate limit, chấm điểm server nếu dùng chính thức. Không thay production trước phê duyệt.
5. Mở rộng lab gắn bài, mô phỏng, ma trận đủ metadata và duyệt đề, cá nhân hóa; verify đề tốt nghiệp/đáp án và đánh giá mức độ chính thức.
6. Đo WCAG, Lighthouse, đa trình duyệt và thiết bị thật; kiểm thử PWA HTTPS và đồng bộ khi nối lại mạng; backup/rollback.
7. Nghiệm thu với tổ chuyên môn, thí điểm có số liệu thật; phát hành chỉ sau phê duyệt và kiểm tra đúng commit. Không tự khai 100 điểm.

## G6 cập nhật
- 197 checklist, 28 bài và 1.375 nhãn đã có ứng viên với căn cứ. Dùng G6_DRAFT_ASSESSMENT.tsv để thẩm định chuyên môn theo ưu tiên (222 trước, 422 sau); kiểm tra lại từng phương án nhiễu, mức độ và PPCT, biên bản theo quy trình hiện có.
- Xem kết quả g6-quality trong Actions, xử lý các vấn đề axe/hiệu năng/bảo mật thực tế; xác nhận độc lập WCAG, Lighthouse, thiết bị thật và hosted staging. Không chữa lỗi bằng bỏ test hoặc tự cấp điểm.
