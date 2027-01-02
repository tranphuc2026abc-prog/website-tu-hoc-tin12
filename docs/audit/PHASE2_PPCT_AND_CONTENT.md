# Kiểm toán PPCT và ngân hàng câu hỏi — giai đoạn 2
Ngày 26/12/2026, nhánh draft PR #88. Không có thay đổi production.

## PPCT
Đối chiếu tài liệu nội bộ **PPCT_TIN_CA TO.docx**, năm học 2026–2027, phần THPT trang 9–20, có kế hoạch Tin 10 theo ICT/CS, Tin 11 và 12 ICT. Bản nguồn không công bố trong repository. Bản đối chiếu do trợ lý lập, chờ tổ xác nhận. Không suy diễn CS 11–12 hoặc chuyên đề chưa có nguồn.

| Khối/định hướng | Bài | Tiết bài học | Tiết ôn tập/kiểm tra | Tổng |
|---|---:|---:|---:|---:|
| 10 ICT | 30 | 62 | 8 | 70 |
| 10 CS | 30 | 62 | 8 | 70 |
| 11 ICT | 31 | 62 | 8 | 70 |
| 12 ICT | 28 | 64 | 6 | 70 |

Tin 10 CS có B03–06, không có B12–15; ICT ngược lại. Kho chung 34 bài. Tin 12 B16 gồm tiết 34 và 37, nằm cả hai học kỳ. Catalog có mapping theo định hướng, không thay ID bài, chủ đề/tiết/học kỳ điều chỉnh theo PPCT. Hai kiểm thử tự động xác minh phủ chính xác tiết 1–70 (không trùng/thiếu), độ lặp lại và điều kiện đặc thù. Phạm vi lớp/tài khoản và tiến độ theo định hướng chưa áp dụng; không dùng số liệu tham chiếu làm chương trình đã phê duyệt.

## Phát hiện bổ sung quan trọng
Giai đoạn 1 bỏ 84 câu mẫu nhưng cổng cũ bỏ sót **560 câu MCQ bổ sung** (20/bài x 28), thân câu “Câu hỏi ... bổ sung (...): Nội dung trắc nghiệm 4 lựa chọn chuẩn hóa về ...” và phương án dạng “Phương án ... nhiễu ...” / “đúng chuẩn kiến thức cho câu ...”. Nhận diện theo nội dung, không theo ID; lưu nguyên nguồn, không phát hành vào dữ liệu ứng viên. Tổng cách ly 644; bank 2.830 → 2.746 → 2.186. Tin12 687 → 603 → 43, gồm 35 MCQ, 5 nhóm Đ/S, 3 tự luận. 10 bài còn câu, 18 bài trống. 84 câu nháp của giai đoạn 1 vẫn riêng ở hồ sơ, không phải dữ liệu phát hành. Các câu còn lại đủ điều kiện kỹ thuật, chưa được GV duyệt chuyên môn. Không tự gán mức độ thiếu, không tăng số lượng bằng câu mẫu.

Phạm vi kiểm thử: 93 tệp câu, số giữ nguyên 43 câu Tin12, 560 MCQ mẫu bị loại. File rỗng được ghi đè để không tái sử dụng file cũ. Kiểm thử trình duyệt chọn đúng bài còn câu, ôn tập và hai lượt không lặp trong nhóm 20 câu B01. Ma trận báo thiếu câu/metadata thay vì vượt định mức.

## Việc còn chặn nghiệm thu
Biên soạn lại tối thiểu 560 MCQ thực chất, duyệt cùng GV + 84 câu nháp TF/tự luận, bổ sung metadata NB/TH/VD/VDC có căn cứ và rubric, kiểm định 93 bài (đặc biệt lớp 10), tạo ma trận theo PPCT và cấu trúc đánh giá cụ thể. Không tuyên bố đã đủ câu hoặc đủ đề. Tài liệu PPCT cần tổ xác nhận và bổ sung nguồn còn thiếu.

Kiểm thử giao diện PPCT qua Chromium: lọc đúng ICT/CS lớp 10, B16 xuất hiện hai học kỳ lớp 12, liên kết sang học liệu, không tràn ngang 390px — PASS sau điều chỉnh kích thước select. E2E learner HTTP — 47/47 workspace (không mở cloud/staging; cảnh báo học liệu 34 bài Tin10 còn cần bổ sung, dài nhất 1.879 ký tự). Cổng kỹ thuật không thay thế kiểm định chuyên môn.

Bản một tệp Tin12: Chromium E2E 37/37 workspace.

Bổ sung thí điểm 54 MCQ thực chất (3 câu × 18 bài, mỗi bài 1 NB/1 TH/1 VD theo đề xuất) trong `TIN12_MC_DRAFT_PILOT.json`. Có đáp án, giải thích, căn cứ mục học liệu, rationale mức độ. Test 4/4 cấu trúc, trace, tách dữ liệu phát hành. Chưa thay đủ 560 câu mẫu (còn 506 cần biên soạn), không tự nâng thành đã duyệt.
