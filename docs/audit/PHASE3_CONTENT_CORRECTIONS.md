# Cải chính có căn cứ HTML/CSS – Tin học 12
Ngày 26/12/2026. Chỉ sửa lỗi đã nhận diện ở 4 bài, không coi toàn bộ 93 bài hoặc ngân hàng đã duyệt.

| Bài | Thiếu sót | Sửa |
|---|---|---|
| 12 | Đồng nhất che ký tự ô password với mã hóa dữ liệu | Phân biệt hiển thị che ký tự và bảo mật truyền tải. |
| 14 | Mặc định line-height cố định 2em; selector * chỉ khớp phần tử chưa định dạng; !important tuyệt đối; thứ bậc cố định nội tuyến/trong/ngoài; em chỉ theo cha | Giá trị ban đầu normal; * có specificity 0; xét cascade; font-size theo cha, nhiều độ dài em theo font-size hiện tại. |
| 16 | Hộp inline nói chung không đặt được width/height, gồm img | Phân biệt inline không thay thế với phần tử thay thế như ảnh có kích thước riêng. |
| 17 | @media là bậc ưu tiên; !important tuyệt đối; tổng điểm specificity luôn quyết định | Điều kiện áp dụng trước cascade; xét nguồn, importance, layer, specificity theo bộ ba, cuối cùng thứ tự nếu các tiêu chí trước bằng nhau; 100–10–1 chỉ là minh họa nhỏ. |

Tham chiếu MDN:
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/password
- https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Basic_native_form_controls
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/line-height
- https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Specificity
- https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Images/Replaced_element_properties
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-size

Sửa nguồn Markdown đã có trong repo (4 bài), cập nhật build để chuẩn hóa cả khối legacy được ghép vào; nếu không làm, bản cũ có thể tái xuất hiện. Hai lần rebuild liên tiếp tạo hash giống nhau ở 4 bài và catalog 12; câu hỏi public không thay đổi. Test 2/2 PASS, kiểm tra các chuỗi sai cũ không còn, câu đúng xuất hiện và phép biến đổi lặp lại ổn định. Bộ 560 MCQ nháp vẫn qua kiểm tra trace nguồn sau sửa. Các phát biểu và mức độ còn lại vẫn cần GV kiểm định.
