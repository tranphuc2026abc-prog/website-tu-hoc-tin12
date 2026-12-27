# G5 — sửa các ứng viên học liệu và tự đối chiếu (27/12/2026)

## Thay đổi
- 59 bản ghi ứng viên hiện có, không thay ID/loại/trạng thái kỹ thuật, không tăng số lượng bằng cách thêm câu mẫu. 5 nhóm Đ/S Tin 12 có đủ 20 giải thích cụ thể (trước đó thiếu 13); 3 câu tự luận lớp 12 có gợi ý và tiêu chí.
- 35 câu tự luận/trả lời ngắn Tin 10 B07–12 có checklist riêng theo nội dung; cùng 3 câu Tin 12 là 38 câu có checklist. Đây là tự đối chiếu, không phải rubric cho điểm chính thức; không tự gán mức độ nhận thức hoặc điểm.
- Biên soạn 7 mục B07–12 lớp 10, gồm 38 thuật ngữ có thẻ ghi nhớ; tình huống có đầu ra và cách kiểm tra. Sửa nhầm lẫn Google Drive (ứng dụng SaaS; phân biệt dịch vụ khối lưu trữ IaaS), Wi-Fi/Internet, mật khẩu, DoS/DDoS, mã độc, quyền sử dụng tác phẩm, bitmap/vector. Bài về pháp luật hướng học sinh tra cứu văn bản đang có hiệu lực, không khẳng định mức xử phạt hoặc ngoại lệ sử dụng tác phẩm theo tài liệu cũ. Không coi việc thay câu nhớ số điều thành tình huống kiểm chứng là đối chiếu pháp luật đầy đủ.
- Tin 12: đồng bộ nội dung 5 bài B01/B02/B03/B04/B07 trong kho kiến thức, thẻ thuật ngữ và văn bản tìm kiếm với các câu hỏi đã sửa; định nghĩa Wi-Fi theo IEEE 802.11, phân biệt DNS A/AAAA, phạm vi quản lý .vn của VNNIC, ICMP, ngữ nghĩa HTML, tránh khẳng định lâm sàng không có chứng cứ và việc AI luôn tự học sau mỗi tương tác; bài nghiên cứu trợ lý ảo dùng tài liệu cập nhật.
- G5 sửa trực tiếp nội dung kỹ thuật của các ứng viên đã qua cổng cấu trúc, không duyệt chính thức. Cần giáo viên thẩm định tất cả thay đổi. Chưa phát hành, 644 bản ghi soạn thay thế riêng vẫn cần duyệt. Lịch sử kết quả cũ không bị tự động chấm lại; cần cân nhắc phiên bản đề khi dùng báo cáo so sánh giữa các bản dựng.

## Nguồn đối chiếu chọn lọc
- NIST Wi-Fi glossary: https://csrc.nist.gov/glossary/term/wi_fi
- NIST SP 800-145 (các mô hình dịch vụ): https://csrc.nist.gov/pubs/sp/800/145/final
- VNNIC, Quản lý đăng ký tên miền/IP: https://www.vnnic.vn/sites/default/files/books/dns-system.pdf#page=26
- MDN HTML: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta ; https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/Heading_Elements ; https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/title
- Hướng tra cứu pháp luật (không xác nhận hiệu lực từng điều khoản): https://vbpl.vn/ ; https://vanban.chinhphu.vn/
- Nội dung gốc từ nguồn lưu trữ trong repo. Giáo viên cần kiểm chứng thêm ví dụ/giao diện phần mềm theo phiên bản và chi tiết pháp luật. Không có một nguồn nào chứng thực toàn bộ 59 bản ghi.

## Tái lập và kiểm thử
- Nguồn cũ giữ nguyên. Hai manifest G5 độc lập lưu giá trị trước/sau hoặc digest toàn bộ 7 mục. Các thay đổi thuật ngữ Tin 12 đối chiếu chuỗi nguồn/chuỗi sửa; chặn nếu cả hai không còn xuất hiện. Builder chạy sau nhập dữ liệu 3 khối, trước PPCT; kiểm tra ID và nguồn drift, chuẩn bị mọi thay đổi trước khi ghi, có nhãn `qa_status: needs-teacher-review` và `qa_revision`. dataVersion khối 10/12 dựa trên nội dung phục vụ, kết hợp PPCT như trước; không thay đổi sau chạy lại.
- 7 unit mới: kiểm tra nhất quán bài học/câu hỏi Tin 12; xác nhận 59 mục đúng manifest; 38 rubric; 20 giải thích Đ/S; 6 bài/38 thuật ngữ (tìm kiếm), ngăn mâu thuẫn SaaS/pháp luật cũ; phát hiện drift không ghi đè; dựng overlay + PPCT hai lần giống byte. Cổng mẫu vẫn giữ 93 file/2.186 câu. E2E mới kiểm tra thật 6 bài, hiển thị bài cloud, lật thẻ, tiêu chí tự đối chiếu; chờ Actions xác nhận.
- Còn 197 câu ngắn/tự luận lớp 10 chưa có checklist (232−35), 28 bài lớp 10 chưa có thẻ thuật ngữ đầy đủ; không cam kết mọi câu trong 59 bản ghi đã chuẩn hàn lâm. 1.375 MCQ cần phân loại nhận thức, 644 bản nháp cần giáo viên duyệt, 18 bài lớp 12 vẫn trống sau cách ly. Chưa kiểm định tiêu chuẩn tiếp cận/hiệu suất độc lập.
