# G8 — kiểm định đa trình duyệt và gia cố phản hồi xác thực

31/12/2026, PR #88, nối tiếp G7 đã xanh cả 3 workflow trên 1253fc716be9e6ce22f10c97d374eae0dec42a66. Không deploy, không thay production Supabase, không tự nghiệm thu học liệu.

## Lỗi kỹ thuật được tái hiện

API cloud kiểm tra ID tài khoản ngay sau khi fetch nhận header, nhưng chưa kiểm tra lại sau await đọc body. Khi tab khác đăng xuất/đổi tài khoản trong thời gian body đang tải, API có thể trả dữ liệu tài khoản cũ cho caller. Test mô phỏng đúng khoảng await này: mã cũ 10/11 PASS (1 fail vì không reject), sau sửa **11/11 PASS**. Bổ sung kiểm tra ID sau khi đọc body và trước retry đã refresh. Test đối chứng xác nhận tài khoản không đổi vẫn nhận được dữ liệu. Không sử dụng khóa/tài khoản thật.

## Cổng mới đa trình duyệt

Workflow Pages dựng đúng artifact như trước, thêm cài Firefox và WebKit thông qua Playwright, sau đó chạy `tests/g7_cross_browser.cjs`. 2 engine × 2 viewport (390×844 và 1280×900) × 10 luồng = **40 ca bắt buộc**. Bao gồm chọn khối, 3 trang tổng quan, bài học/lưu tiến độ sau reload, luyện tập giữ tự đối chiếu, PPCT, ma trận, lab và duyệt đề. Mỗi ca kiểm tra render, tràn ngang, skip-link chuyển focus, lỗi JS và không tải ngoài mạng localhost. JSON lưu phiên bản engine, viewport, kết quả từng ca và lỗi; upload cùng g6-quality kể cả khi test thất bại. Cổng thất bại nếu thiếu bất kỳ ca hoặc có lỗi. Không thay/hạ cổng Chromium/axe/hiệu năng trước đó.
- Kiểm tra syntax Node và parse YAML: PASS tại workspace. Không có browser executable cục bộ; **chưa có kết quả 40/40** cho tới khi GitHub Actions thực thi.
- Đây là headless Firefox/WebKit, không phải kiểm định Safari thật, thiết bị thật, screen reader, Lighthouse hay WCAG độc lập. Không tăng điểm nếu test không đủ kết quả.

## Điểm và phát hành

G7 66/100 đã có CI. G8 đề xuất **67/100 chỉ khi đủ 40/40 cross-browser và 3/3 workflow của head G8 xanh** (nhóm 9 UI/tốc độ 4→5/7 cho bằng chứng đa engine/viewport, còn 2 điểm cho đo độc lập và nghiệm thu thiết bị/khả năng tiếp cận thật). Không cộng thêm điểm bảo mật cho sửa một lỗi trong nhóm đã chấm; hosted staging và kiểm định độc lập vẫn thiếu. Chưa thẩm định chuyên môn 644 câu, 93 bài, PPCT, nhãn nhận thức; chưa phát hành.
