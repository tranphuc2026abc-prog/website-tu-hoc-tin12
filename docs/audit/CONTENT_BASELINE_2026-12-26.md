# Kiểm toán kỹ thuật học liệu ba khối — 26/12/2026

**Baseline:** `d86202963a0d23bc992906394ed67b8d9b8a1586` trên `main`.  
**Phạm vi thực tế:** đọc và phân tích JSON trong 3 catalog, 93 tệp bài học và 93 tệp câu hỏi JavaScript. Đây không phải kết luận thẩm định từng kiến thức, đáp án và PPCT.

## 1. Thống kê xác minh

| Khối | Bài | TN 4 phương án | Đ/S (nhóm 4 mệnh đề) | Trả lời ngắn | Tự luận | Tổng |
|---|---:|---:|---:|---:|---:|---:|
| 10 | 34 | 720 | 165 | 114 | 118 | 1.117 |
| 11 | 31 | 620 | 155 | 157 | 94 | 1.026 |
| 12 | 28 | 595 | 33 | 0 | 59 | 687 |
| Tổng | 93 | 1.935 | 353 | 271 | 271 | 2.830 |

- 93/93 bài có dữ liệu tại đủ bảy mục kỹ thuật `obj`, `key`, `terms`, `ex`, `steps`, `err`, `rem`. Không đồng nghĩa mọi mục đủ chất lượng hoặc đáp ứng đủ 12 thành phần mục tiêu.
- 2.830/2.830 câu có trạng thái kỹ thuật `ok`; trạng thái này chưa có bằng chứng duyệt chuyên môn từng câu.
- Không phát hiện ID câu trùng trong từng khối, mã bài của câu không khớp tệp, câu MCQ không đủ 4 khóa hoặc đáp án ngoài khóa, hoặc câu Đ/S không đủ 4 khóa/đáp án Boolean.
- Catalog lớp 10 có đúng 14 bài gắn “Chủ đề chưa phân loại”; chưa thay nhãn vì cần đối chiếu PPCT CS/ICT.
- Có 28 tệp lớp 12 song song trong `data/lesons/` và `data/lessons/`. Theo `scripts/build_data.py` dòng 106–115 của baseline, builder tìm `lessons` trước và chỉ dùng `lesons` làm nguồn dự phòng; bộ đóng gói Pages chỉ đưa `lessons` ra công bố. Không tự xóa thư mục cũ.

## 2. Lỗi và nguyên nhân gốc

| Mã | Mức | Bằng chứng tại baseline | Trạng thái |
|---|---|---|---|
| CONTENT-01 | Cao | 28 nhóm Đ/S có nội dung mẫu: `T12-B01-ORIG-TF-001` đến `T12-B28-ORIG-TF-001`; mệnh đề chỉ tự tuyên bố đúng/sai thay vì diễn đạt kiến thức | Đã cách ly bằng builder; bản phát hành mới cần CI xác minh |
| CONTENT-02 | Cao | 56 câu tự luận thuộc `T12-B01-ORIG-SA-001/002` đến `T12-B28-ORIG-SA-001/002`; câu hỏi và lời giải chứa mẫu lặp | Đã cách ly bằng builder; thay thế vẫn cần duyệt |
| CONTENT-03 | Cao | `scripts/build_data.py` dòng 245 tự gán `st: ok` cho mọi kỷ lục nguồn JSON; dòng 287–293 chỉ loại MCQ giả lập | Đã mở rộng kiểm tra kỹ thuật phát hành, chưa thiết lập quy trình duyệt chuyên môn toàn ngân hàng |
| CONTENT-04 | Trung bình | 5 nhóm Đ/S có ít nhất một giải thích trống; `ICT12_B01-C02` không có gợi ý hay tiêu chí tự đánh giá | Cần giáo viên rà soát; không tự ý xóa câu thật |
| CONTENT-05 | Trung bình | `data/catalog-10.js`: 14/34 bài chưa phân loại chủ đề | NEEDS_HUMAN_REVIEW — cần PPCT |
| CONTENT-06 | Trung bình | `data/lesons/` có 28 tệp cũ; `data/lessons/` có 93 tệp được nạp | PENDING — đối chiếu và quyết định lưu trữ, không xóa |
| CONTENT-07 | Cao | Chưa có hồ sơ thẩm định từng câu theo chương trình/định hướng; kiểm tra cấu trúc không thay thế duyệt nội dung | NEEDS_HUMAN_REVIEW |

## 3. Khắc phục đã triển khai và kiểm tra

- Module `scripts/question_quality.py`: nhận diện mẫu theo tổ hợp nội dung câu, mệnh đề, phương án và lời giải; không dùng ID hoặc chỉ dựa trên từ khóa chung để loại các câu hợp lệ.
- `scripts/build_data.py`: giữ nguyên các JSON trong `nguon/ngan-hang-cau-hoi/`, loại những mẫu nhận diện chắc chắn khỏi mảng câu hỏi trình duyệt, liệt kê các bản ghi cách ly trong báo cáo build.
- `scripts/build_all_grades.py`: sau mọi builder kiểm tra 93 tệp sinh ra, dừng build nếu còn mẫu đã nhận diện hoặc thiếu tệp ngân hàng.
- `tests/test_question_quality.py`: 9/9 kiểm thử đơn vị thành công, gồm chống nhận nhầm câu thật, bảo toàn bản ghi nguồn kiểm tra cổng phát hành với dữ liệu giả lập và cấu trúc gói nháp thay thế.

**Kết quả thực nghiệm:** chạy `python scripts/build_data.py nguon` trong bản sao cục bộ gồm các tệp nguồn lớp 12 cần thiết của baseline và dữ liệu đã đọc đủ ba khối. Sau build:

| Đối chiếu | Trước | Sau |
|---|---:|---:|
| Tin 12 MCQ | 595 | 595 |
| Tin 12 Đ/S | 33 | 5 |
| Tin 12 Tự luận | 59 | 3 |
| Tổng Tin 12 | 687 | 603 |
| Tổng ba khối (10–11 là snapshot baseline) | 2.830 | 2.746 |

- Chênh lệch chính xác **84 bản ghi mẫu**: 28 Đ/S + 28 tự luận mẫu định nghĩa + 28 tự luận mẫu quy trình. Không thêm câu mới, không sửa nội dung bất kỳ câu nào trong 2.746 câu giữ lại (so sánh đối tượng JSON).
- Builder đã loại 140 bản ghi mẫu khỏi quá trình hợp nhất nguồn, gồm 56 MCQ mẫu vốn không xuất hiện trong baseline chạy và 84 mẫu mới cách ly. Nguồn gốc vẫn nằm nguyên trong kho.
- Cổng kiểm tra `validate_question_bank` sau dựng lớp 12 chạy thành công trên 93 tệp, 2.746 câu. Cổng sẽ chạy trên đầu ra thật của cả ba builder khi CI chạy.
- 28 JS ngân hàng Tin 12 được tạo lại từ builder trong nhánh sửa; catalog snapshot được đổi dataVersion theo hash 28 tệp sinh lại để tránh cache cũ. Bản HTML một tệp và catalog vẫn cần dựng lại trong CI đầy đủ nguồn để phiên bản, thống kê và mã ứng dụng nhất quán.
- Chưa chạy full build đa khối, E2E trình duyệt hoặc xác minh website sản xuất ở nhánh này tại thời điểm báo cáo.

## 4. Bản nháp thay thế

`docs/audit/TIN12_DRAFT_REPLACEMENTS.json` chứa 84 câu mới do AI biên soạn theo mục tiêu bài học baseline: mỗi bài 1 nhóm Đ/S (4 mệnh đề, đáp án và giải thích riêng từng ý) và 2 tự luận (gợi ý trả lời), có ID và liên kết đến ID bản ghi đã cách ly. Kiểm tra kỹ thuật đủ 28/28 bài và 84/84 ID, không chứa mẫu đã biết; các nhóm Đ/S có 12 kiểu mẫu đáp án khác nhau (không cố định 2 đúng/2 sai). **Toàn bộ ở trạng thái needs-review, không nằm trong dữ liệu nạp bởi website.** Mức độ nhận thức đề xuất, phân loại theo định hướng và tính chính xác chuyên môn vẫn cần giáo viên kiểm tra.

## 5. Tiêu chí nghiệm thu tiếp theo

1. CI chạy lại full build và E2E sau thay đổi, xác nhận bộ đóng gói không có mẫu đã biết.
2. Thẩm định 84 câu thay thế đã biên soạn ở gói nháp; chỉ công bố sau khi giáo viên duyệt.
3. Giáo viên đối chiếu từng bài, chủ đề và định hướng với PPCT và yêu cầu cần đạt.
4. Rà soát chuyên môn tất cả câu còn lại, đặc biệt câu có giải thích/rubric thiếu, câu có nhiều phương án “tất cả” hoặc cách hỏi dễ gây hiểu nhầm.
5. Bổ sung metadata mức độ nhận thức, nguồn, phiên bản và trạng thái duyệt thật sự; không dùng `st: ok` làm bằng chứng phê duyệt chuyên môn.
