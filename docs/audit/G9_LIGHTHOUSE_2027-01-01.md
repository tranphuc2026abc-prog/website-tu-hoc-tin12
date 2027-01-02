# G9 — Đo Lighthouse trên artifact Pages (01/01/2027)

G8 17f4a8b đạt 3/3 workflow và cổng 40 ca Firefox/WebKit; điểm sàn nội bộ 67/100. [Minh chứng](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/pull/88#issuecomment-8241434653).

G9 thêm Lighthouse 13.8.0 khóa phiên bản, Chrome từ Playwright, server localhost chỉ đọc artifact đã đóng gói. Tám ca: portal, tổng quan Tin 10 ICT, tổng quan Tin 11, bài Tin 12 B07; mobile và desktop. Không truy cập Supabase production; proxy loopback từ chối kết nối ra ngoài và từ chối báo cáo có HTTP(S) request ngoài origin. Không đăng nhập hoặc nạp hồ sơ học sinh.

Ngưỡng đặt trước khi chạy: mobile performance ≥80, desktop ≥90, accessibility ≥90 và best-practices ≥85 ở cả hai. Mỗi báo cáo phải đủ score, FCP, LCP, TBT, CLS, tuyến đúng và network evidence; không chấp nhận LHR có runtime error. Không sử dụng báo cáo cũ nếu CLI lỗi. Lưu từng JSON và summary vào artifact g6-quality kể cả khi cổng thất bại. Chỉ đo lab mô phỏng, không thay thế đo field, thiết bị thật, WCAG độc lập hay nghiệm thu chuyên môn.

Workspace: 5/5 unit PASS, Node syntax pass. Chrome executable cục bộ không có, chưa đo thật tại workspace; CI bắt buộc chạy 8 ca, không được nâng điểm khi chưa đủ chứng cứ. Không merge/deploy, 644 câu nháp giữ nguyên cách ly. Cần staging Supabase độc lập do chủ dự án cấp quyền an toàn, không gửi key qua chat.
