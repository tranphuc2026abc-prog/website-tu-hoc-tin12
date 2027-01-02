# G7 — chặn lọt tệp ngoài phạm vi và lỗi học liệu ngoại tuyến (31/12/2026)

Phạm vi: PR #88, không merge, không deploy; không sử dụng tài khoản/dữ liệu học sinh thật. Điểm sàn G6 đã xác minh 66/100, không cộng điểm chỉ vì thêm test. Head trước khi sửa: 004476e7d26ad051fac363d95678ea65f24a4fff. Ba workflow trên đúng head này đều SUCCESS: [Question Bank](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/52105040237), [Supabase isolated](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/52105040235), [Pages validate](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/52105040234). Deploy PR bị bỏ qua theo cấu hình.

## Lỗi có thể tái hiện và bản sửa

1. Scanner Pages trước đây bỏ qua mọi tệp ngoài danh sách đuôi văn bản. Vì script đóng gói sao chép cả các thư mục, metadata ảnh/PDF, tệp CSV/Markdown, tệp không có đuôi hoặc kho nén lạ có thể lọt qua cổng. Chuyển sang quét byte thô từng tệp thường (tối đa 64 MiB/tệp; quá giới hạn làm cổng thất bại); loại tệp không nằm trong danh mục loại công khai, tệp ẩn, đường dẫn riêng tư không phân biệt hoa/thường, symlink và tệp đặc biệt. ZIP/WASM của lab chỉ được chấp nhận đúng đường dẫn và SHA-256 đã khóa ở builder; không giải nén tùy ý. Tệp bắt buộc không được thỏa mãn bằng symlink. Báo cáo không in giá trị token khớp mẫu.
2. CacheStorage có thể bị thay đổi sau khi tải gói. Trước đây status chỉ so sánh tên cache key và fallback trả ngay response, kể cả khi dữ liệu sai hash. Kiểm tra lại số byte và SHA-256 trước khi báo gói sẵn sàng hoặc trả response ngoại tuyến; status đọc tối đa 4 tệp song song, không đưa toàn bộ gói vào bộ nhớ cùng lúc.
3. Trước đây tài nguyên chung bị thiếu trong gói khối đang học có thể rơi sang snapshot khối khác có cùng token phiên bản. Chặn trộn snapshot khi biết khối từ URL/client; trang chọn khối vẫn có thể dùng gói hợp lệ khác. Cập nhật import version Service Worker và thông báo gói thiếu/sai dữ liệu.

## Minh chứng thực hiện tại workspace

- Trước sửa: 5/5 scanner, 6/6 offline core cũ đều đạt. Thêm 7 test scanner, 2 test offline vào mã cũ: scanner thất bại 11 assertion/subtest trong 12 test; offline 2 test mới thất bại. Đây là lỗi tái hiện, không chỉ dự đoán.
- Sau sửa: `python -B tests/test_public_artifact_guard.py`: **13/13 PASS** (thêm cả test archive pin đúng/sai); `node --test tests/offline-core.test.cjs`: **8/8 PASS**. JS syntax và git diff --check đạt. Fixtures chứa marker/token giả, không dùng khóa thật.
- Tải 217 tệp nguồn từ head PR vào workspace, tạo offline manifest từ bản sao công khai đã đặt bản sửa: khối 10 81 tệp/1.600.779 byte; 11 75/1.343.270; 12 51/904.196. Đây là bản sao tập con để thử, không phải artifact Pages xây dựng đầy đủ. Chromium cục bộ không khởi chạy được vì executable thật không có; không ghi PASS browser.
- Bổ sung mốc E2E trên Service Worker thật: sửa 1 byte của bài ICT12_B13 trong CacheStorage, yêu cầu qua mạng đã tắt phải trả 503, UI báo gói 12 hỏng nhưng vẫn nhận gói 10 đủ; không xóa tiến độ. Workflow Pages hiện có sẽ chạy test này và toàn bộ scanner trên artifact xây dựng đầy đủ. Chờ CI mới, không hạ ngưỡng/né test.

## Còn thiếu

Quét raw byte không thay thế kiểm tra nội dung nén/mã hóa của PDF/ảnh, lịch sử Git, dependency audit hoặc kiểm định bảo mật độc lập. Không tuyên bố bảo vệ trước mọi script cùng origin có quyền sửa cả manifest/cache. Chưa nghiệm thu thiết bị thật, HTTPS hosted staging, phân quyền/Edge hosted, duyệt chuyên môn hoặc rollback phát hành. 644 câu nháp vẫn cách ly, không tạo receipt phê duyệt giả.

## CI xác minh trên head G7

Head `1253fc716be9e6ce22f10c97d374eae0dec42a66` (PR #88): **3/3 workflow completed/success**:
- [Question bank E2E](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/52882366683)
- [Supabase isolated integration](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/52882366688)
- [Validate and deploy](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/52882366669): các bước validate, E2E offline trên artifact, G6 security/browser đều thành công; artifact `g6-quality` ID 18295866157, `github-pages` ID 18296030913. Chưa đọc nội dung ZIP riêng trong connector; xác nhận kết luận và từng bước từ Actions API, không tự suy ra số byte đã quét.
- PR vẫn draft, không merge. Điểm 66/100 giữ nguyên theo rubric, G7 đã có minh chứng CI mới; đây là cải thiện thực tế trong nhóm đã được tính điểm.
