# Changelog

## 2026-12-26 — Phase 1 candidate, chưa phát hành
- Cổng phát hành ngân hàng loại 84 bản ghi mẫu Tin12, 28 JS được tái tạo; nguồn gốc giữ trong Git; 84 câu nháp mới tách khỏi gói phát hành.
- Sửa đồng bộ theo khối/tài khoản, tiến độ dashboard động, gia cố import/CSV và phiên dùng chung.
- Tách Edge handler, kiểm tra phân quyền và truy xuất tối thiểu; 12 test mock.
- Sửa guard đề thi thử và ghi nhãn điểm luyện tập; 3 kiểm thử mới.
- Bổ sung CI regression và giới hạn triển khai main; kiểm thử đầy đủ cần Actions.
- Thêm hồ sơ baseline và trạng thái.
- Rollback: giữ nguyên main hiện tại; nếu sau này merge và lỗi, revert PR rồi chạy CI/Pages; Edge deploy riêng cần kế hoạch staging/rollback, không có thay đổi DB từ PR này.
