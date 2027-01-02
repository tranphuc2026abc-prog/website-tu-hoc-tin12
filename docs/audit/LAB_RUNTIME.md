# Phòng thực hành HTML/CSS, Python, SQL — PKS-DL-MASTER-001 / giai đoạn 2

## Phạm vi

- `lab.html` cho phép soạn và chạy HTML/CSS thực (xem trước cách ly), Python thực trong Pyodide 0.26.4 (Python 3.12.1) và SQL thực trong SQLite qua sql.js 1.11.0.
- 8 bài thực hành mẫu được xây dựng riêng cho dự án: HTML/CSS (2), Python (3) và SQL (3). Các mẫu là hoạt động luyện tập, không phải bài kiểm tra chính thức.
- Python/SQL chỉ dùng dữ liệu trong phiên luyện tập; bảng SQL là dữ liệu sản phẩm giả lập. Mỗi lần chạy xóa môi trường cũ, không có tích hợp điểm, tài khoản, Supabase hoặc thông tin học sinh.
- Giao diện tiếng Việt, dùng được trên thiết bị di động. Không sử dụng dịch vụ tính phí, CDN bên thứ ba hoặc API key. Tệp WASM tải từ chính website, khi người học yêu cầu chạy.

## Build và kiểm thử

```sh
npm install --no-save playwright pyodide@0.26.4 sql.js@1.11.0
npx playwright install --with-deps chromium
node scripts/build_lab_runtime.cjs
PW="$PWD/node_modules/playwright" node tests/test_lab_e2e.js
```

Build tự kiểm tra phiên bản và SHA-256 đã ghim của 8 tệp từ hai gói NPM, sinh `assets/vendor/lab/` (~14,48 MB). Không commit tệp WASM sinh ra; `scripts/package_pages.sh` đóng gói thư mục assets. Khi triển khai, có thể chạy kiểm thử trực tiếp đối với thư mục phát hành bằng biến `LAB_SITE_ROOT=_site`.

Kiểm thử cục bộ ngày 26/12/2026: 30/30 kiểm tra Playwright/Chromium 131, dùng runtime thật đã tải từ NPM, trong thư mục HTTP riêng (CSS chung cũ chưa có trong bản fixture; giao diện phòng lab có CSS riêng). Kiểm tra SHA-256, kết quả HTML/CSS, Python/SQL thật, input, lỗi cú pháp/thực thi, dữ liệu không lưu qua lượt, thời gian, dừng thủ công, giới hạn đầu ra/dòng/lệnh, chạy lại sau quá hạn, chặn truy cập DOM/storage/fetch từ Python, iframe HTML không chạy script/form/link ngoài, màn hình 390px, không có yêu cầu ra ngoài website hoặc lỗi JS không xử lý. Đây là kết quả của bản thử nghiệm cục bộ, không phải kết quả triển khai sản xuất.

## Mô hình cách ly và giới hạn

- HTML/CSS được dựng lại từ danh sách cho phép trong template, lọc thuộc tính nguồn/liên kết, loại các thẻ hoạt động, sau đó đưa vào iframe sandbox không cấp quyền; CSP chặn script, mạng ngoài, biểu mẫu và embedded frame.
- Python/SQL chạy trong dedicated worker được tạo từ iframe sandbox có opaque origin; runner từ chối tự tải hoặc chạy trong iframe cùng origin không sandbox. Tệp runtime công khai được nạp trên trang cha và chuyển qua postMessage giới hạn bằng nonce, không gửi thông tin xác thực. CSP chặn kết nối mạng; worker thay fetch/importScripts bằng bộ nạp tệp runtime cho phép, Python-JS bridge không expose các global trình duyệt.
- Mỗi lượt có thời gian khởi động tối đa 30 giây, thời gian chạy tối đa 5 giây, tổng thời gian từ lúc yêu cầu tải tối đa 60 giây. Giới hạn mã 20.000 ký tự/mỗi ô, stdin 2.000 ký tự, đầu ra 16.000 ký tự, SQL tối đa 100 dòng và 20 lệnh. Cơ chế thử giới hạn bộ nhớ WASM 256 MiB không phải giới hạn bộ nhớ tuyệt đối của trình duyệt.
- Không cho cài gói Python từ mạng; chỉ thư viện chuẩn có trong bộ chạy được đóng gói. Chức năng offline Python/SQL phụ thuộc việc runtime đã sẵn sàng trong cache; lần đầu cần tải, không đảm bảo truy cập offline với mọi thiết bị.
- Cách ly này phục vụ thực hành trong lớp, **không phải sandbox phòng thủ tuyệt đối trước mã độc tùy ý**, không chạy mã không tin cậy hoặc nhập dữ liệu học sinh thật, chưa đánh giá trên Safari/Firefox và thiết bị thực tế cấu hình thấp.
- Đánh giá chuyên môn từng bài thực hành, chuẩn WCAG đầy đủ và kiểm tra bảo mật độc lập vẫn chờ nghiệm thu; không tự cấp 100/100 chỉ từ việc chạy test tự động.

## Nguồn và giấy phép

- Pyodide 0.26.4: [mã nguồn đúng phiên bản](https://github.com/pyodide/pyodide/tree/0.26.4). Tệp LICENSE dự án là MPL-2.0; metadata NPM khai Apache-2.0. Cả hai văn bản được lưu trong `assets/licenses/lab/`.
- CPython 3.12.1: [mã nguồn và LICENSE](https://github.com/python/cpython/tree/v3.12.1); Emscripten 3.1.58: [mã nguồn và LICENSE](https://github.com/emscripten-core/emscripten/tree/3.1.58). Hai văn bản LICENSE đúng tag cũng được đóng gói.
- sql.js 1.11.0: [mã nguồn và MIT LICENSE](https://github.com/sql-js/sql.js/tree/v1.11.0); giấy phép sao chép nguyên văn từ gói NPM trong thư mục runtime. SQLite [public domain](https://sqlite.org/copyright.html).
- Chưa chỉnh sửa mã nhị phân bên thứ ba; cung cấp chỉ dẫn truy xuất mã nguồn và văn bản giấy phép. Cần rà soát thông báo giấy phép toàn bộ phụ thuộc WASM khi nghiệm thu pháp lý chính thức.
