# PKS-DL-MASTER-001 — Kiểm toán baseline và đợt khắc phục đầu tiên

**Ngày:** 26/12/2026 · **Baseline:** main `d86202963a0d23bc992906394ed67b8d9b8a1586`  
**Nhánh riêng:** `pks-dl/master-001-phase1-20261226` · Không thay đổi main hoặc dữ liệu sản xuất.

## Bằng chứng kiểm toán

- GitHub tree không bị cắt: 4.061 mục; 3 catalog, 93 tệp bài, 93 tệp ngân hàng, 28 tệp cũ `data/lesons/`, 5 workflow. Không đồng nhất số tệp với số nội dung độc lập.
- Đọc 93 bài / 93 ngân hàng, tổng 2.830 câu theo bảng [kiểm toán học liệu](CONTENT_BASELINE_2026-12-26.md).
- Source-audit đề tốt nghiệp ghi 96 PDF, 384 trang, 96 hash nguồn khác nhau; manifest liệt kê 48 mã/năm. Website trực tuyến ngày 26/12 cho thấy 96/96 mã và 2.880 lượt câu (không phải 2.880 câu độc lập). Chưa kiểm tra lại toàn bộ OCR từng câu.
- [Workflow baseline #315](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/45530963812), chạy 25/11/2026: validate và deploy đều success. Đây là bằng chứng cho baseline, không phải lần chạy của nhánh mới.
- [PR #87](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/pull/87) AI KTC draft, còn điều kiện backend/quota/nghiệm thu chuyên môn; #43, #28, #11 còn mở. Không nhập các nhánh này vào đợt sửa.
- Trình duyệt trực tiếp mở được cổng chọn 3 khối và khu ôn thi; không bắt đầu/nộp bài trên hồ sơ có sẵn. Không xác minh chức năng bằng tài khoản thật.
- Chưa có toàn bộ bản clone nhị phân / môi trường Supabase staging trong phiên; đã đọc Git tree và mã nguồn theo commit, không tuyên bố đã chạy toàn bộ E2E/lighthouse.

## Kết quả chính

| Phạm vi | Hiện trạng baseline | Đợt sửa 1 |
|---|---|---|
| Học liệu | 84 bản ghi mẫu Tin 12 còn công bố; 14 bài 10 chưa phân loại | Cách ly 84, giữ nguồn; 2.746 bản ghi còn lại không đổi theo JSON; 84 câu mới chỉ ở nháp needs-review; 9 unit test |
| Tiến độ | Đồng bộ cứng theo vùng Tin 12; bất nhất sự kiện; mẫu số dashboard 28 | Tách theo tài khoản/khối, chống ghi đè và trùng attempt, tính theo catalog, thử dữ liệu thật của catalog và mock |
| Bảo mật | Cần kiểm tra cấp lại tài khoản, xử lý dữ liệu nhập, RLS và điểm client | Handler Edge có kiểm tra quyền/lớp, kiểm tra dữ liệu và test mock; UI CSV/backup gia cố; chưa deploy Edge |
| Đề thi | Thông tin trang nguồn và hình thức đề cần chặn chặt hơn | Kiểm tra metadata, định hướng, trùng ID; ba test âm/dương mới; điểm chỉ tự luyện |
| CI | Có kiểm thử và Pages, quyền workflow/deploy cần thu hẹp | Thêm cổng regression, hạn chế deploy chỉ main, không deploy nhánh riêng |
| Học offline | Bản một tệp riêng lớp 12; chưa PWA | Vẫn còn phải rebuild một tệp khi build; PWA chưa triển khai |
| Hệ thống thực hành | Chưa chứng minh sandbox Python/HTML/SQL | PENDING |

## Tiêu chí nghiệm thu

Điểm sàn kỹ thuật theo [scorecard](../QUALITY_SCORECARD.md), không tự chấm điểm trên tính năng chưa kiểm chứng. Thiếu phê duyệt PPCT, chuyên môn ngân hàng, RLS staging, full E2E trên commit mới, Lighthouse, trải nghiệm offline và bằng chứng triển khai; chưa đủ điều kiện 100/100.

Chi tiết: [issue register](../ISSUE_REGISTER.md), [báo cáo an toàn](SECURITY_REVIEW_20261226.md), [trạng thái](../PROJECT_STATE.md), [việc tiếp theo](../NEXT_ACTIONS.md).
