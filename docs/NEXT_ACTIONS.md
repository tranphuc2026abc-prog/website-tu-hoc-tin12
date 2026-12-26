# NEXT ACTIONS — theo thứ tự chặn phát hành

1. Mở draft PR, đối chiếu đầu nhánh/main và toàn bộ diff. Chạy Actions validate + question-bank E2E. Nếu lỗi, sửa và chạy lại; không merge khi đỏ. Kiểm tra cả bản HTML gộp do build sinh; bản Git gộp cũ chưa dùng làm release.
2. Nghiệm thu tích hợp staging Supabase giả lập 2 lớp/2 giáo viên/2 học sinh; kiểm tra đổi thiết bị, mất mạng, session, lớp được phép và chống truy cập chéo. Không triển khai Supabase hoặc migration sản xuất trước phê duyệt.
3. Xác nhận PPCT, định hướng, phạm vi học kỳ; rà soát 14 bài chưa phân loại; rà soát 84 câu thay thế đã soạn nháp trong audit/TIN12_DRAFT_REPLACEMENTS.json, duyệt bởi GV. Không công bố dữ liệu mẫu/nháp; bổ sung metadata và ma trận.
4. Đo tính độc lập của câu tốt nghiệp, rà lại yêu cầu/chấm điểm chính thức từng năm, bảo vệ dữ liệu lưu cục bộ.
5. Xây dựng lab HTML/CSS cách ly, sau đó Python worker và SQL WASM; kiểm tra timeout/giới hạn tài nguyên, không chạm DB thật. Tiếp theo sinh đề theo ma trận, giao bài và cá nhân hóa.
6. PWA/cache theo nhu cầu, offline/sync, WCAG, Lighthouse, E2E đa trình duyệt và kích thước.
7. Khi đủ cổng kiểm định mới phê duyệt phát hành, kiểm tra website đúng commit, bộ tài liệu và minh chứng thực tế. Không tự tạo số liệu thí điểm.
