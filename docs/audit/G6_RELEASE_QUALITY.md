# G6 — Kiểm định ứng viên phát hành, 27/12/2026

**Phạm vi:** nhánh PR #88, không merge, không triển khai migration/Edge Function, không thay khóa hoặc dữ liệu học sinh thật. Không đồng nhất kiểm thử kỹ thuật với nghiệm thu chuyên môn.

## Ngân hàng nháp 644 câu
- 560 MCQ (224 NB, 168 TH, 112 VD, 56 VDC là **nhãn đề xuất**), 28 nhóm Đ/S (112 ý) và 56 tự luận. Đã đọc lượt biên tập thân câu và đáp án được chọn của 560 MCQ, 112 ý Đ/S và yêu cầu/gợi ý 56 tự luận. Kiểm tra kỹ thuật cả 644: ID/version/digest, đường dẫn nguồn, mục và chủ đề của MCQ, đáp án hợp lệ, số phương án, cấu trúc/chân trị Đ/S, gợi ý tự luận, cách ly khỏi ngân hàng sử dụng.
- 10 ứng viên được hiệu chỉnh phiên bản 2, có lý do trong TSV; không tạo receipt giả hoặc ký thay giáo viên. Chưa xác minh thực hành mọi phiên bản phần mềm hoặc đối chiếu toàn bộ phương án nhiễu với yêu cầu cần đạt.
- Báo cáo định danh từng câu: [G6_DRAFT_ASSESSMENT.tsv](G6_DRAFT_ASSESSMENT.tsv). Thống kê máy đọc: [G6_DRAFT_ASSESSMENT_SUMMARY.json](G6_DRAFT_ASSESSMENT_SUMMARY.json). 222 ưu tiên, 422 thông thường; cờ có thể chồng lặp, không phải kết luận câu sai. 81 phương án đúng dài bất thường, 51 có nhiều nhiễu tuyệt đối, 56 VDC cần xác nhận độ phức tạp thực, 68 cần rà mốc/phiên bản/giao diện. 56 tự luận còn cần thang điểm chuyên môn, 28 nhóm Đ/S cần gán mức cho từng ý.
- Cổng CI tái sinh kết quả trong bộ nhớ và so khớp TSV/digest, thất bại nếu câu thay đổi mà hồ sơ đánh giá chưa cập nhật. Chưa duyệt 644/644; chỉ đưa vào nguồn công bố qua quy trình thẩm định/PR tiếp theo.

## Bảo mật
- Giới hạn định tuyến SPA vào các route tự có, không truy cập thuộc tính prototype, không crash khi URI percent-encoding lỗi; tìm kiếm HTML được hiển thị dưới dạng văn bản.
- Iframe xem kết quả HTML của học liệu có sandbox origin mờ, chặn script; CSP bổ sung từ chối tải tài nguyên ngoài, form, base và chỉ cho CSS inline/ảnh font data. Không tuyên bố CSP toàn site; phòng lab đã có sandbox và chính sách riêng.
- Quét artifact thực tế của Pages: đường dẫn riêng tư, symlink, đuôi khóa, tiền tố token/khóa phổ biến, câu nháp không được phát hành. Không in giá trị khả nghi. Quét mẫu không thay thế quét lịch sử Git, dependency audit, pentest hay kiểm tra hệ thống thật.
- Tái chạy bộ kiểm thử RLS, Auth/JWT/REST Supabase cô lập, tài khoản/mật khẩu mock, offline, phân quyền bài giao và artifact. Còn yêu cầu kiểm thử hosted staging/Edge, chính sách rate-limit server, nhật ký và thu hồi phiên; điểm thi chính thức chưa chấm server.

## Hiệu năng và khả năng tiếp cận
- Thêm skip link ở sáu trang chính, focus nội dung chính, nav không lặp chữ và aria-current, tên progressbar, lựa chọn trắc nghiệm/Đ-S có trạng thái, phản hồi đọc được, focus sau render câu hỏi; giữ checkbox tự đối chiếu trong lượt luyện. Tăng tương phản màu trạng thái và nút sáng/tối.
- Chromium trên artifact: 11 route ở 390 px, không tải ngoài trong luồng guest, đo thời gian sẵn sàng, số request và decoded body bytes, giới hạn ngang trang; axe-core chạy quy tắc WCAG 2.0/2.1 A/AA, báo mọi lỗi và cổng chặn các lỗi tên điều khiển/nhãn/ngôn ngữ/ảnh/iframe/ARIA được liệt kê trong test. Có thêm audit tối và lượt luyện đang hoạt động. Các kiểm tra chưa bao phủ toàn bộ WCAG, màn hình đọc thật, đa trình duyệt, người học khuyết tật, điều kiện mạng hoặc Core Web Vitals ngoài môi trường lab. Chưa có số Lighthouse; không thay bằng điểm tự đặt.
- Kết quả CI lưu artifact g6-quality gồm browser.json và security.json; không chứa thông tin học sinh. Nếu CI thất bại, không coi kiểm định hoàn tất.

## Cổng nghiệm thu
- Chưa xác nhận toàn bộ nội dung giáo viên/PPCT và 644 bản nháp; không công nhận 100/100 bằng kiểm tra tự động.
- Cần xác nhận chuyên môn, thử nghiệm đa thiết bị/khả năng tiếp cận thủ công, staging bảo mật và triển khai đúng commit sau phê duyệt.

### Run 52035092840 (head 79a4d09358e0da358d3e1d325d529aad49522654)
- Supabase isolated integration và Question bank E2E SUCCESS; Pages tất cả bước đến quality gate PASS, gồm 337 tệp text / 12.375.383 byte được quét, 0 dấu hiệu khớp mẫu. Gate browser FAIL do trang duyệt đề PDF tải 6.671.479 byte (ngưỡng 5.000.000). 11/11 route không tràn ngang; 10/11 không có axe violation, bài Tin12 B07 có 4 lỗi scrollable-region-focusable.
- Portal 323.961 byte/5 request; khối 10 1.803.405 byte/81 request, khối 11 1.527.919/75, khối 12 1.045.533/51; thời gian ready trong lab 77–336 ms, không phải tốc độ mạng thực tế. Chi tiết [artifact](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/52035092840/artifacts/17946496097).
- Sửa nguyên nhân: duyệt PDF chỉ nạp manifest, trì hoãn questions.json/source-audit.json đến khi chọn Thi thử hoặc có lượt thi đang dở cần khôi phục. Không thay ngưỡng 5 MB; thêm assertion không tải bank khi duyệt PDF và chỉ tải đúng lúc thi thử, giữ kiểm tra khôi phục thời gian/đáp án/chấm điểm. Thêm tabindex và nhãn vùng mã, đưa scrollable-region-focusable vào cổng bắt buộc. Chờ lần đo mới.
