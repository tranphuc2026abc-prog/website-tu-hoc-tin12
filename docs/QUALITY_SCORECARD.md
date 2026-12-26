# Bảng nghiệm thu PKS-DL — điểm sàn có minh chứng

Ngày 26/12/2026. Thang tự kiểm nội bộ 100 điểm theo Master Prompt, **không phải chứng nhận độc lập hoặc điểm của website hiện hành**. Chỉ cộng điểm cho tiêu chí con đã có chứng cứ; phần chưa xác minh để 0. Điểm ứng viên kỹ thuật giai đoạn 1 sau CI là 36/100. Giai đoạn 2 sửa sai phát hiện thiếu sót ở cổng câu hỏi và tái đánh giá, không lấy số lượng câu mẫu làm minh chứng.

| Nhóm | Tối đa | Baseline | Ứng viên GĐ2 | Minh chứng và phần còn thiếu |
|---|---:|---:|---:|---|
| 1. Khoa học/chính xác | 15 | 2 | 2 | 93 bài có 7 trường; còn 12 thành phần, rà soát toàn bộ ví dụ/nội dung, nhất là khối 10. |
| 2. CT/PPCT/CS-ICT | 10 | 3 | 6 | Catalog 34/31/28; 4 PPCT/6 theo nguồn được đối chiếu; 2 test phủ 70 tiết và chủ đề + 1 Chromium. Chưa có CS 11–12, xác nhận tổ và gắn lớp. |
| 3. Ngân hàng | 12 | 4 | 7 | Kiểm kê cấu trúc, cổng loại 644 câu mẫu (đính chính thiếu sót 560), test 11/11; ma trận exact quota/seed kiểm thử 13 unit + 11 browser. 18 bài Tin12 trống khi phát hành, 54 nháp thí điểm có kiểm tra 4/4; metadata thiếu; chưa duyệt nội dung. |
| 4. Học và thực hành | 10 | 3 | 6 | Cổng học/ôn, lab HTML/CSS, Python, SQL và 30 test Chromium (runtime thật), 8 mẫu; còn mô phỏng, bài tập gắn bài và nghiệm thu đa thiết bị. |
| 5. Thi thử TN | 8 | 5 | 6 | 96 mã/2.880 lượt trên baseline, guard test; còn đối chiếu chính thức mỗi năm và đáp án. |
| 6. Cá nhân hóa/tiến độ | 8 | 2 | 3 | lưu cục bộ, test mock sync, tiến độ giữ offline; còn staging đa thiết bị và gợi ý phù hợp. |
| 7. Giáo viên/học sinh | 8 | 1 | 2 | dashboard theo catalog, test mock; còn phân quyền/lớp thật, giao bài, báo cáo. |
| 8. Bảo mật | 10 | 1 | 2 | RLS/grant trong mã, Edge mock, giới hạn lab/cache; chưa staging JWT/RLS/live, rate limit/chấm server, kiểm định bảo mật độc lập. |
| 9. UI/tốc độ | 7 | 2 | 3 | Trang responsive; kiểm tra 390px lab/matrix, chưa WCAG/Lighthouse/thiết bị thật. |
| 10. Kiến trúc/CI | 7 | 4 | 5 | builder, Actions giai đoạn 1 xanh; giai đoạn 2 thiết kế CI cho dữ liệu, lab, ma trận, manifest, artifact. Chưa cộng CI giai đoạn 2 trước khi hoàn tất. |
| 11. Offline/PWA | 3 | 1 | 2 | Bản một tệp; PWA opt-in, hash, ngắt mạng/tải lại thật 8 browser, 6 unit, 5 manifest. Chưa cloud sync offline/reconnect và thiết bị thật. |
| 12. Hồ sơ | 2 | 1 | 1 | báo cáo, README, tài liệu kiểm toán; còn biên bản nghiệm thu/thí điểm. |
| **Tổng điểm sàn** | **100** | **29** | **45** | **+9 điểm so với GĐ1 sau CI. Còn 55 điểm cần bằng chứng.** |

Điểm GĐ2 là đánh giá nội bộ phần mã và kiểm thử workspace, chưa phát hành. Nếu CI mới thất bại, không nghiệm thu tính năng liên quan; cập nhật điểm sau khi đủ bằng chứng. Không tự chấm 100. Chi tiết: docs/audit, CHANGELOG, PR #88.
