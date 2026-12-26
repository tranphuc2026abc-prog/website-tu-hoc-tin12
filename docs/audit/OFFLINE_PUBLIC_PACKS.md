# PKS-DL – gói học liệu ngoại tuyến công khai (giai đoạn 2)

## Phạm vi

- Trang chọn khối/trang học: giao diện chọn khối 10, 11 hoặc 12; người dùng bấm **Lưu / cập nhật học liệu** thì mới đăng ký Service Worker và tải. Chưa bấm thì không đăng ký/ghi CacheStorage.
- Mỗi gói gồm HTML/CSS/JS học liệu công khai, ảnh giao diện, catalog, các tệp bài học và câu hỏi có trong `qfiles` của đúng khối. Trang chọn khối và tài nguyên chung nằm trong mỗi gói.
- Tạo `offline-manifest.json` từ **thư mục Pages đã đóng gói**, không phải từ nguồn chưa kiểm định. Mỗi tệp có số byte và SHA-256; kiểm tra sau tải, chỉ ghi mốc gói hoàn chỉnh khi tải đủ. Bản cũ được giữ nếu cập nhật thất bại. Không dùng runtime cache tùy ý.
- Chỉ cho phép đường dẫn công khai đã định danh, GET cùng origin/trong scope của website; không lưu header Authorization, Range, query token, API, Supabase, dashboard, PDF/đề thi tốt nghiệp, phòng thực hành, bộ sinh đề hay trợ lý AI.
- Khi mất mạng, chỉ mở được khối đã lưu. Không trả học liệu của khối khác nếu chưa tải. Xóa một gói không xóa tiến độ/localStorage, gói khối khác hoặc cache của ứng dụng khác.
- Gói học liệu không phải bản sao lưu tiến độ; tính năng tài khoản và đồng bộ đám mây vẫn cần xác thực và kết nối trực tuyến. Các tính năng ngoài phạm vi gói chỉ dùng trực tuyến.

## Kiểm thử

- `node --test tests/offline-core.test.cjs`: 6 nhóm kiểm tra allowlist, truy vấn/token/phạm vi, manifest, opt-in, tải có xác minh hash, rollback/grade isolation và xóa. **PASS 6/6 tại workspace**.
- `python -B tests/test_offline_manifest.py`: **PASS 5/5** kiểm tra tính tái lập, digest từng tệp, đúng allowlist, catalog sai khối, thiếu tệp và symlink.
- `python scripts/build_offline_manifest.py _site`: tạo danh mục từ artifact, CI thất bại nếu có tệp thiếu, sai catalog/ID, vượt giới hạn kích thước. Thử với bản sao public files trong workspace: 81 tệp khối 10 (~1,59 MB), 75 tệp khối 11 (~1,34 MB), 51 tệp khối 12 (~0,96 MB); trị số thay đổi theo bản build.
- `node tests/offline-e2e.js _site`: thử trên Chromium với staged artifact dưới subdirectory, không truy cập production, không tài khoản thật: opt-in, lưu 2 khối, kiểm tra mọi cache key, mở tab mới khi server mất mạng, reload bài học, kiểm tra tiến độ, khối chưa lưu bị từ chối và xóa gói chọn. **PASS 8/8 mốc tại workspace**, dùng Chromium thực và bản sao học liệu phase 2 từ các tệp công khai; chờ CI xác minh lại trên artifact cuối cùng.

## Giới hạn nghiệm thu

- Chưa kiểm thử trên thiết bị điện thoại/tablet thật, Firefox/Safari, bền vững cache sau khi hệ điều hành giải phóng bộ nhớ, hoặc tính năng cài ứng dụng ở mọi trình duyệt.
- Cache có thể bị trình duyệt/OS thu hồi. Giao diện báo thiếu tệp; người dùng tải lại khi có mạng. Không cam kết tồn tại vĩnh viễn.
- Cần nghiệm thu trên staged artifact và sau đó kiểm tra thực tế HTTPS tại môi trường staging trước phát hành. Không coi kết quả kiểm thử đơn vị là minh chứng nghiệm thu toàn bộ.
