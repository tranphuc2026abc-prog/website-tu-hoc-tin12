# Giai đoạn 2 — Công cụ soạn đề theo ma trận (nháp)
  
## Phạm vi
 
- `matrix.html?grade=10|11|12`: tạo đề nháp từ dữ liệu công bố kỹ thuật, không đăng nhập, không truy cập thông tin học sinh.
- Phạm vi: khối lớp, định hướng ICT/CS theo ánh xạ PPCT đã cung cấp, cả năm/HK1/HK2, chủ đề hoặc từng bài. Nếu tài liệu chỉ có một định hướng thì không tự thêm định hướng khác. Với lớp 10, mặc định ICT và có thể chuyển CS; gộp hai định hướng chỉ để tham khảo.
- Mỗi dòng ma trận xác định phạm vi, dạng câu (trắc nghiệm 4 lựa chọn, một nhóm Đúng/Sai gồm 4 ý, trả lời ngắn, tự luận), mức độ theo metadata hiện có, số câu/nhóm và điểm mỗi câu/nhóm.
- Kiểm tra trước khả năng đáp ứng từng dòng và toàn bộ ma trận bằng ghép cặp cực đại giữa các vị trí và câu hỏi. Không rút trùng câu trong cùng mã đề, không tự giảm yêu cầu, không chuyển câu chưa gán mức độ sang mức độ có nhãn.
- Mẫu nhanh: 10 câu TN; 24 TN × 0,25 + 4 nhóm Đ/S × 1 (10 điểm); 10 câu TN với tỷ lệ số câu 4:3:2:1. Mẫu chỉ là gợi ý cấu hình; giáo viên phải đối chiếu yêu cầu hiện hành. Tỷ lệ 4:3:2:1 không được tự diễn giải thành tỷ lệ điểm nếu điểm từng dòng khác nhau.
- Tạo từ 1 đến 10 mã đề (tối đa 30 dòng, 150 câu/nhóm mỗi mã), với cùng bộ câu hoặc rút độc lập. Hạt giống cho phép tái tạo kết quả khi dữ liệu, phiên bản kho, thứ tự dòng, cấu hình và phiên bản thuật toán không đổi.
- In riêng đề, đáp án/gợi ý chấm và ma trận yêu cầu + phân bố mức độ/dạng câu thực tế. Đề và đáp án mang mã đề, điểm, phiên bản kho và phạm vi; in bằng trình duyệt (có thể chọn lưu PDF trong hộp thoại in).

## Cổng kỹ thuật và an toàn

Tải danh mục và tệp câu hỏi bằng `fetch` cùng nguồn, `credentials:'omit'`, phân tích lớp bọc dữ liệu JSON chính xác chứ không thực thi JavaScript. Chỉ đọc các mã bài hợp lệ thuộc danh mục, dừng nếu thiếu tệp. Loại khỏi máy sinh đề các bản ghi không đạt điều kiện kỹ thuật, câu mẫu đã phát hiện, câu thiếu nguồn/đáp án (tự luận/trả lời ngắn cần gợi ý hoặc tiêu chí chấm), cấu trúc/khóa đáp án lỗi và câu trùng. Không thay đổi bộ dữ liệu học của học sinh. Nội dung câu hỏi và phương án chỉ được đưa vào DOM dưới dạng văn bản; CSP trang hạn chế tài nguyên về cùng nguồn, không dùng cookie/localStorage/sessionStorage.

Đảo phương án trắc nghiệm mặc định **tắt**. Khi giáo viên bật, công cụ giữ nguyên thứ tự phương án nếu phát hiện các dạng tham chiếu vị trí/nhãn đã biết (ví dụ "cả A và B"). Đáp án được ánh xạ lại theo khóa gốc sau khi đảo. Heuristic không bảo đảm tìm được mọi dạng tham chiếu; luôn cần giáo viên rà soát. Nhóm Đ/S giữ nguyên thứ tự bốn ý.

## Trạng thái kho khi kiểm thử

| Khối | Bản ghi đã qua lọc build | Đủ điều kiện kỹ thuật để sinh đề | Chưa gán mức độ trong tập sinh đề |
|---|---:|---:|---:|
| 10 | 1.117 | 1.117 | 999 |
| 11 | 1.026 | 1.026 | 1.026 |
| 12 | 43 | 42 | 42 |

Trong 43 câu lớp 12 còn lại sau khi tách 560 câu trắc nghiệm bổ sung dạng mẫu, một nhiệm vụ tự luận mở (ICT12_B01-C02) không có đáp án/gợi ý chấm; công cụ sinh đề loại riêng nhiệm vụ này, nhưng không xóa khỏi bài học. **Các con số không phải chứng nhận thẩm định chuyên môn.** 35 câu TN + 5 nhóm Đ/S + 2 câu tự luận có thể đưa vào đề nháp lớp 12 theo kiểm tra cấu trúc. Hiện không đủ metadata mức độ cho tỷ lệ 4:3:2:1; công cụ báo thiếu thay vì gán nhãn suy đoán. Các đề thi cần kiểm tra độc lập về nội dung, độ khó, câu hỏi phụ thuộc ngữ cảnh, chất lượng phương án nhiễu, độ tương đương giữa các mã đề, đặc tả và biểu điểm. Vẫn chưa có xác nhận giáo viên duyệt toàn bộ ngân hàng.

Điểm mỗi nhóm Đ/S là tổng điểm dòng dành cho một nhóm; không tự coi bốn ý là bốn câu riêng và không tự quy định cách cho điểm thành phần. Không có tính năng tổ chức thi, chấm thi trực tuyến, lưu đề qua cloud, xuất DOCX hoặc sinh mã đề có cam kết không trùng nhau giữa các mã. Với ma trận gồm dòng một câu, chế độ cùng bộ chỉ đảo thứ tự trong dòng nên không bảo đảm các mã khác thứ tự khi không bật đảo phương án.

## Minh chứng kiểm thử

- `node --test tests/test_matrix_core.js`: 13 ca kiểm thử cốt lõi, PASS 13/13 trên dữ liệu đã rebuild trong workspace. Bao gồm dữ liệu sai cấu trúc, câu mẫu, câu trùng, mức độ chưa gán, phạm vi PPCT, hạn ngạch giao nhau, thiếu khả năng đáp ứng, tỷ lệ 4:3:2:1 với dữ liệu thử hợp lệ, tái tạo seed, ánh xạ đáp án, nhóm Đ/S, tự luận, giới hạn và kiểm tra kho thực tế ở cả 3 khối.
- `node tests/test_matrix_e2e.js`: thực thi Playwright/Chromium trên bản HTML/JS/CSS và danh mục PPCT + ngân hàng phase 2 trong thư mục cục bộ riêng, PASS 11/11. Kiểm thử tải nguồn đầy đủ, chặn tỷ lệ mức độ không đáp ứng, 4 mã đề 24 TN + 4 nhóm Đ/S đúng 10 điểm, bản in tách riêng đề/đáp án/ma trận, ma trận vượt giới hạn, bài 16 lớp 12 thuộc cả 2 HK, phạm vi ICT/CS lớp 10, giao diện 390px, thiếu tệp thì khóa chức năng, chuỗi HTML/script hiển thị văn bản không thực thi, không lỗi JS/kết nối ngoài/dữ liệu trình duyệt.
- Trên CI sử dụng Playwright Chromium đã được thiết lập theo workflow; có thể dùng `MATRIX_SITE_ROOT` để kiểm thử bản site đã đóng gói, `PW` chỉ đường dẫn thư viện Playwright, `CHROMIUM_EXECUTABLE` khi cần chỉ trình duyệt cục bộ.
- Kết quả tại máy cục bộ không thay thế CI của commit, kiểm thử sau triển khai hoặc quyết định nghiệm thu chuyên môn.
