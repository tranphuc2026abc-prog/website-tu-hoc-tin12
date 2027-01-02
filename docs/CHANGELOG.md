# Giai đoạn 3 — 26/12/2026

- Đủ 560 MCQ nháp nguyên bản theo 28 bài Tin12 và 4:3:2:1; không phát hành/không gán duyệt thật. Công cụ thẩm định file HTML, biên bản có SHA-256, CLI staging an toàn.
- Chọn ICT hoặc CS tại lớp 10: learner, bài tiếp theo, luyện/ôn, tìm kiếm, tiến độ; lọc PPCT/ma trận và học offline theo định hướng. Giữ storage toàn khối.
- Sửa diễn giải HTML/CSS B12/14/16/17, điều chỉnh nguồn và chặn legacy tái xuất hiện; hash nguồn không phụ thuộc đường dẫn tuyệt đối.
- Kiểm thử RLS/grant SQL thực trên PostgreSQL WASM cô lập, hai lớp, hai GV, hai HS giả với auth.uid shim; không JWT, không Supabase production.
- Hai CI GĐ2 đã xanh, deploy skipped; bổ sung các kiểm thử GĐ3. Không merge hoặc deploy thật.

# Giai đoạn 2 — 26/12/2026

- Đối chiếu PPCT 4 hướng/khối có nguồn; catalog chủ đề, tiết/học kỳ, trang tra cứu.
- Đính chính cổng ngân hàng: loại 560 câu mẫu MCQ còn sót; tổng 644 mẫu bị cách ly, 2.186 câu kỹ thuật. Ngăn file câu rỗng dùng lại nội dung cũ. Không coi đây là ngân hàng đã duyệt.
- Lab HTML/CSS, Python, SQL runtime tự lưu trữ; ma trận đề nháp exact quotas, không tự bịa mức độ; PWA tải công khai theo khối khi chủ động.
- Gia cố loader để hệ thống học vẫn chạy khi cloud gặp lỗi/mất mạng; sửa banner che tiêu đề kết quả; bảo toàn luồng luyện tập và backup.
- Biên soạn 54 MCQ nháp cho 18 bài trống, kiểm thử 4/4, chờ GV duyệt.
- Bổ sung kiểm thử và gate cho package; giữ draft PR #88, không deploy production.

# Changelog

## 2026-12-26 — Phase 1 candidate, chưa phát hành
- Cổng phát hành ngân hàng loại 84 bản ghi mẫu Tin12, 28 JS được tái tạo; nguồn gốc giữ trong Git; 84 câu nháp mới tách khỏi gói phát hành.
- Sửa đồng bộ theo khối/tài khoản, tiến độ dashboard động, gia cố import/CSV và phiên dùng chung.
- Tách Edge handler, kiểm tra phân quyền và truy xuất tối thiểu; 12 test mock.
- Sửa guard đề thi thử và ghi nhãn điểm luyện tập; 3 kiểm thử mới.
- Bổ sung CI regression và giới hạn triển khai main; kiểm thử đầy đủ cần Actions.
- Thêm hồ sơ baseline và trạng thái.
- Rollback: giữ nguyên main hiện tại; nếu sau này merge và lỗi, revert PR rồi chạy CI/Pages; Edge deploy riêng cần kế hoạch staging/rollback, không có thay đổi DB từ PR này.
