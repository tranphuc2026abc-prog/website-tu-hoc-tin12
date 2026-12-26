# Quy trình thẩm định MCQ (chưa phát hành)

Công cụ docs/tools/review-mcq.html là HTML độc lập có thể mở cục bộ (Chrome/Edge) hoặc localhost. Chỉ đọc tệp JSON mà người dùng chọn, xử lý bằng DOM textContent, không gửi mạng. CSP chặn kết nối ngoài. Không có nút duyệt hàng loạt. Tệp nháp ở docs/audit, không dùng trong trang học và không nằm trong artifact Pages.

1. Tải bản HTML và các tệp JSON nháp trong nhánh PR. Mở HTML, chọn cùng lúc các tệp PILOT/PART_A/PART_B/PART_C.
2. Nhập tên/mã người thẩm định (tự khai, không phải xác thực điện tử). Lọc bài, mức độ, trạng thái. Mở đáp án, đối chiếu với nguồn và yêu cầu cần đạt, xác nhận từng câu. Nếu cần sửa/loại, ghi chú.
3. Xuất biên bản JSON; có thể nạp lại cùng các bản nháp đúng phiên bản để tiếp tục. Mỗi quyết định có SHA-256 của nội dung, metadata, mức độ, đáp án, căn cứ. Nếu có sửa nội dung hoặc mức độ sau quyết định, phải thẩm định lại; biên bản không khớp bị từ chối.
4. Dùng CLI python scripts/prepare_reviewed_mcq.py --draft docs/audit/TIN12_MC_DRAFT_PILOT.json docs/audit/TIN12_MC_DRAFT_PART_A.json docs/audit/TIN12_MC_DRAFT_PART_B.json docs/audit/TIN12_MC_DRAFT_PART_C.json --receipt review.json --out staging/reviewed_candidates.json. CLI chỉ xuất ứng viên có quyết định duyệt đủ căn cứ kỹ thuật; không ghi vào data/nguon/assets/_site, từ chối ghi đè. Kiểm tra lại thẩm quyền, chất lượng chuyên môn và quy trình nhập nguồn bằng PR riêng sau đó.

Không giả biên bản/đánh giá tổ. Đây không phải chữ ký điện tử. Biên bản thật lưu riêng, không đẩy thông tin cá nhân lên GitHub công khai. Không tự chuyển câu nháp thành câu đã duyệt hoặc công bố.

Minh chứng: python -B tests/test_review_receipt.py PASS 5/5; node tests/test_review_e2e.js PASS Chromium thực (nạp JSON, bắt buộc xem căn cứ + xác nhận, ghi chú, xuất và nạp lại, Python xác minh digest, từ chối biên bản thay đổi, không tràn ngang ở 390px/không kết nối ngoài). Kiểm thử sử dụng reviewer TEST-ONLY, biên bản tạm bị xóa, không ghi vào nguồn.

## Quy mô nháp đã xác minh

PILOT 54 + PART_A 168 + PART_B 162 + PART_C 176 = **560 câu**. Mỗi bài 20: 8 NB, 6 TH, 4 VD, 2 VDC. Tổng 224/168/112/56. Test full bank 4/4 PASS: ID, quota, stem độc nhất, đáp án/options, digest, nguồn trong lesson, không xuất hiện public bank. Đây là mức độ đề xuất, chưa xác nhận độ khó/độ phân biệt hoặc độ tương đương. Còn 84 TF/tự luận nháp GĐ1 riêng.

## G4 bổ sung — 84 câu đúng/sai và tự luận

Dùng `docs/tools/review-non-mcq.html` (offline, không gửi dữ liệu ra ngoài) và nạp `TIN12_DRAFT_REPLACEMENTS.json`. Gồm 28 câu đúng/sai × 4 ý, 56 tự luận. Với mỗi câu, giáo viên phải đối chiếu nội dung và nguồn, khai báo yêu cầu cần đạt cụ thể; với đúng/sai chọn mức nhận thức **từng ý**, với tự luận chọn mức và ít nhất hai tiêu chí chấm (điểm bội số 0,25, tổng không vượt 10). Gợi ý đáp án không phải rubric. Chưa xác định trọng số đề chính thức; giáo viên cần điều chỉnh theo ma trận đã duyệt. Không duyệt hàng loạt. Biên bản schema 2 riêng cho đúng/sai và tự luận, digest bao phủ nội dung, lời giải, gợi ý, nguồn và metadata bản nháp. Không phải chữ ký số; phải kiểm tra người duyệt, thẩm quyền và biên bản.

```sh
python scripts/prepare_reviewed_non_mcq.py --draft docs/audit/TIN12_DRAFT_REPLACEMENTS.json --receipt review.json --out review-staging/non-mcq.json
```

Script kiểm tra digest và metadata, chỉ tạo tệp staging, không cho ghi vào dữ liệu website. Tất cả 84 bản nháp vẫn `needs-review`; không cộng vào ngân hàng chính thức. Test tự động dùng dữ liệu thẩm định giả, không phải duyệt thật.
