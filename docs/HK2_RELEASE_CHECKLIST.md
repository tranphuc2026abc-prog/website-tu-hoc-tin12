# Chuẩn bị dùng website trong học kỳ II năm học 2026–2027

Cập nhật 02/01/2027, nhánh PR #88. Tài liệu vận hành, không phải biên bản nghiệm thu. Không có thao tác nào ở đây tự chạy; mọi bước trên production và việc merge do chủ dự án quyết định.

## 1. Hiện trạng học liệu cho HK II (đếm từ `data/questions`, bản build của nhánh)

| Khối | Bài HK II | Câu đã dùng được | Bài chưa có câu |
|---|---:|---:|---:|
| Tin 10 | 14 | 422 | 0 |
| Tin 11 | 15 | 495 | 0 |
| Tin 12 (bài 16–28) | 13 | 4 | 10 |

Tin 12 HK II là khoảng trống lớn nhất. Đã có sẵn 260 câu trắc nghiệm nháp (20 câu/bài, 8 NB · 6 TH · 4 VD · 2 VDC), 13 câu đúng/sai và 26 câu tự luận nháp cho 13 bài này, **chưa câu nào được giáo viên duyệt**. Bài chưa có câu vẫn học được và ôn bằng thẻ ghi nhớ; trang luyện tập ghi rõ "chưa có câu hỏi".

Soát kỹ thuật của agent ngày 02/01/2027 (không thay thế thẩm định chuyên môn): đã đọc toàn bộ 260 câu trắc nghiệm bài 16–28, tính lại các câu có phép tính hộp CSS, trọng số bộ chọn, đường dẫn tương đối, flex; chưa phát hiện đáp án sai. Điểm cần giáo viên đối chiếu SGK/giao diện thật: tên nút và mục menu Google Sites ở bài 23–28 (ví dụ "điểm neo" ảnh nền đầu trang, các kiểu header), vì giao diện Google có thể đã đổi so với SGK.

## 2. Giáo viên duyệt câu hỏi Tin 12 HK II (việc của thầy/tổ, làm theo lô)

Thứ tự đề nghị theo tiến độ dạy: lô 1 bài 16–18 (60 câu), lô 2 bài 19–22 (80 câu), lô 3 bài 23–28 (120 câu).

1. Tải về máy 2 tệp từ nhánh `pks-dl/master-001-phase1-20261226`: `docs/tools/review-mcq.html` và tệp lô `docs/audit/review-batches/TIN12_HK2_LO1_B16_B18.json` (60 câu, trích nguyên văn từ tệp nháp; kiểm thử bảo đảm mã băm từng câu khớp). Lô 2: `TIN12_HK2_LO2_B19_B22.json` (80 câu); lô 3: `TIN12_HK2_LO3_B23_B28.json` (120 câu), cùng thư mục. Có thể mở cả 4 tệp nháp đầy đủ thay cho tệp lô.
2. Mở `review-mcq.html` bằng Chrome/Edge, chọn tệp JSON. Nhập tên người thẩm định. Lọc theo bài.
3. Với từng câu: xem đáp án và căn cứ, chọn **Duyệt**, **Cần sửa** (ghi lý do) hoặc **Loại** (ghi lý do). Không có nút duyệt hàng loạt.
4. Bấm xuất biên bản JSON. Biên bản có tên người duyệt nên **lưu riêng** (Drive của trường), không đưa lên GitHub.
5. Chuyển biên bản cho người vận hành kỹ thuật. Lệnh đưa câu đã duyệt vào ngân hàng:

```sh
python scripts/publish_reviewed_mcq.py --receipt bien-ban.json --draft docs/audit/TIN12_MC_DRAFT_PILOT.json docs/audit/TIN12_MC_DRAFT_PART_A.json docs/audit/TIN12_MC_DRAFT_PART_B.json docs/audit/TIN12_MC_DRAFT_PART_C.json
python scripts/build_all_grades.py nguon
```

Lệnh chỉ nhận câu có mã băm khớp đúng nội dung đã duyệt; câu sửa sau khi duyệt bị từ chối. Trong ngân hàng công khai chỉ lưu mã băm biên bản và ngày duyệt, không lưu tên người duyệt. Câu "Cần sửa" được biên tập lại thành phiên bản mới rồi duyệt lại.

## 3. Thứ tự phát hành an toàn (chỉ khi chủ dự án đồng ý)

Phát hành = merge PR #88 vào `main`; workflow Pages tự build và đăng lên GitHub Pages. Trước khi merge:

| # | Việc | Ai làm | Điều kiện đạt |
|---|---|---|---|
| 1 | 3 workflow gốc xanh trên đúng SHA sẽ merge | agent kiểm tra | Pages, Supabase isolated integration, Question bank E2E đều SUCCESS |
| 2 | Kiểm tra migration history của Supabase **production** (`tin12-lms`) | chủ dự án | Biết chính xác migration nào đã có; `main` mới có 3 migration đầu |
| 3 | Chạy trên production 2 migration mới của PR, theo đúng thứ tự: `202612270001_class_assignments.sql`, `202701010001_service_role_explicit_grants.sql` | chủ dự án | Sao lưu trước; chạy thử trên staging đã PASS (G10) |
| 4 | Deploy lại Edge `create-student-account` (2 tệp `index.ts`, `handler.mjs`) trên production | chủ dự án | Danh sách Edge hiển thị phiên bản mới; GV thử cấp lại mật khẩu 1 HS thử |
| 5 | Merge PR #88 | chủ dự án | Sau bước 1–4 |
| 6 | Kiểm tra sau phát hành 10 phút | chủ dự án + agent | Trang chủ, Tin 10/11/12, 1 bài học, luyện tập, đăng nhập GV, giao bài lớp thử |

Nếu bước 3–4 chưa làm được: phần học liệu, luyện tập, ôn tập, thi thử, ngoại tuyến vẫn chạy; riêng khung **Bài được giao** sẽ báo "Chưa tải được bài giao… migration LMS mới" và GV chưa giao bài được. Nên làm 3–4 trước khi merge.

Rollback: revert commit merge trên `main` (Pages tự đăng lại bản cũ). Migration mới chỉ thêm bảng/quyền, không xóa dữ liệu cũ; không cần gỡ khi rollback giao diện.

## 4. Chưa nằm trong phát hành HK II

- Cổng hosted staging R3 (chờ khóa staging), WCAG thao tác tay, thiết bị thật: tiếp tục song song, không chặn việc dạy học.
- 644 câu nháp còn lại (HK I Tin 12, đúng/sai, tự luận): duyệt sau lô HK II.
- Không tự công bố điểm 100/100; điểm theo `docs/QUALITY_SCORECARD.md`.
