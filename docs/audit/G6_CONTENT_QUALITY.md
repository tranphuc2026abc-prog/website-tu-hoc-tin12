# G6 — 27/12/2026: dữ liệu và phân loại nhận thức
Trạng thái: ứng viên biên tập, **chưa được giáo viên thẩm định**. Không đổi main hoặc tự phê duyệt câu hỏi nháp.
- 197/197 câu khối 10 được bổ sung tiêu chí tự đối chiếu riêng (103 trả lời ngắn, 94 tự luận); 33 câu có làm rõ yêu cầu/đáp án. Tổng 232 câu ngắn/tự luận khối 10 có gợi ý và tiêu chí. Các tiêu chí không phải thang điểm chính thức.
- 28/28 bài B01–06/B13–34 có kiến thức trọng tâm cô đọng, 129 định nghĩa, ví dụ, quy trình thao tác, lỗi và ghi nhớ. Cùng G5, 34/34 bài có 167 thuật ngữ; giữ nguyên phần bài học gốc chưa sửa và nguồn lưu trữ. Các bài G5 không thuộc phạm vi viết lại.
- 1.375/1.375 câu MCQ hiện có mức độ. Đối chiếu 65 tệp JSON nguồn khối 10–11, theo ID, nội dung, đáp án và phương án: 1.329 nhãn nguồn được khôi phục; 11 câu đã sửa ở G5 và 35 câu khối 12 có đề xuất biên tập riêng. Không gán giả VDC.
  
| Khối | NB | TH | VD | VDC | Tổng |
| --- | ---: | ---: | ---: | ---: | ---: |
| 10 | 355 | 253 | 112 | 0 | 720 |
| 11 | 176 | 199 | 184 | 61 | 620 |
| 12 | 18 | 15 | 2 | 0 | 35 |
| Tổng | 549 | 467 | 298 | 61 | 1375 |

- Nguồn và lý do ghi riêng trong dữ liệu; mọi nhãn vẫn chờ thẩm định. Không cam kết tạo đề tỷ lệ 4:3:2:1 ở khối chưa đủ VDC. Thuật toán ma trận kiểm tra khả năng đáp ứng thay vì tự đổi nhãn.
- Bảy manifest dưới nguon/qa/G6_*.json và overlay bảo vệ bằng hash dữ liệu cũ, không ghi bất kỳ tệp đầu ra nào khi dữ liệu đầu vào lệch; kiểm tra idempotence, tổng số, provenance và chất lượng cấu trúc. Tái tạo dữ liệu bằng build_all_grades.py, không hand-edit file sinh.
- Kiểm chứng cục bộ: 4/4 test G6, 7/7 G5, 13/13 matrix core. G6 đọc bản sao cả 65 tệp nguồn từ đúng head PR, so khớp cả phương án. Kiểm thử trình duyệt đầy đủ do CI thực hiện; không gán điểm Lighthouse hay WCAG nếu chưa đo.
