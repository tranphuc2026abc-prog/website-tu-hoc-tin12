# Kiểm thử phân quyền PostgreSQL cô lập
Ngày 26/12/2026, ứng viên giai đoạn 3.

Thực thi migrations thực tế của repository bằng **PGlite 0.3.14**, PostgreSQL 17.5 WASM trong bộ nhớ. Tạo schema auth giả lập, auth.uid() đọc claim thử, 2 GV/2 HS và 2 lớp hoàn toàn giả, role anon/authenticated. Không gọi Supabase API, không dùng JWT thật, không đọc hoặc ghi dữ liệu thật. Chỉ bỏ DDL tạo extension pgcrypto vì extension chưa có trên WASM; hàm gen_random_uuid() có sẵn trong lõi PostgreSQL. Không sửa policy/grant/trigger/helper và không thay migrations sản xuất.

Lệnh node --test tests/test_rls_engine.cjs (cài @electric-sql/pglite@0.3.14 cho test). **10/10 Node test pass** gồm test cha và 9 nhóm con:
1. Anonymous không được SELECT 5 bảng riêng.
2. Authenticated không có claim trả 0 dòng.
3. HS A không đọc hồ sơ, tiến độ, lượt thi, câu trả lời HS B.
4. HS chỉ đổi display_name, không đổi role/class/code/birth date hay tự phân công GV.
5. HS ghi tiến độ bản thân, không ghi người khác, không đổi owner/xóa qua client.
6. HS không thêm lượt/câu trả lời của HS khác; không cập nhật/xóa lượt đã nộp; vẫn có thể tự gửi điểm luyện tập của mình.
7. GV A chỉ đọc lớp A; không sửa tiến độ HS hoặc tạo phân công.
8. GV B tương tự với lớp B.
9. Sau thu hồi phân công, RLS ngay lập tức không trả dữ liệu lớp cũ.

**Giới hạn:** đây không phải kiểm thử JWT được Supabase xác thực, PostgREST schema exposure, Edge Function ở môi trường Deno thật, thu hồi session, rate limit hoặc kiểm thử tích hợp đa thiết bị. Không coi điểm do trình duyệt gửi là điểm chính thức. Cần staging Supabase độc lập trước phát hành. Không dùng bất kỳ credential thật nào. Dependency test không đưa vào Pages artifact.
