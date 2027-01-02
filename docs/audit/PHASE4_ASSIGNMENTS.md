# G4 — Giao bài học theo lớp (27/12/2026)

**Chưa triển khai Supabase thật.** Chức năng mới chỉ được triển khai trên nhánh PR #88. Không tự động gán lớp/định hướng theo tên lớp, không sử dụng học sinh thật để kiểm thử, không ghi điểm chính thức từ trình duyệt.

## Luồng nghiệp vụ

- Quản trị viên cấu hình `class_course_settings` (khối 10 ICT/CS; 11–12 ICT). Bảng `curriculum_lessons` có 119 cặp bài–định hướng từ 4 PPCT đã đối chiếu; các định hướng chưa có nguồn không được mặc định.
- Giáo viên chọn lớp được phân công, bài trong PPCT, tiêu đề, yêu cầu và hạn nộp. CSDL kiểm tra quyền, bài/định hướng, thời hạn; người tạo và thời điểm tạo do CSDL xác định. Không sửa nội dung đã phát hành; có thể hủy và giao lại.
- Học sinh chỉ thấy bài của lớp hiện tại và giáo viên còn được phân công; mở bài đúng định hướng. Sau khi đánh dấu hoàn thành và đồng bộ qua chức năng tài khoản, học sinh tự xác nhận nộp. CSDL yêu cầu trạng thái `done` của chính học sinh và tự đóng dấu thời gian. Mỗi bài chỉ một xác nhận; có thể nộp muộn, báo cáo phân biệt đúng/muộn. Đây **không phải bằng chứng học sinh làm bài đúng hoặc điểm chính thức** vì tiến độ là tự báo cáo.
- Giáo viên xem số đã xác nhận trên danh sách lớp hiện tại; báo cáo CSV mã, tên, trạng thái, thời gian VN. CSV chống công thức từ dữ liệu tên/mã. Roster hiện tại (không phải snapshot lúc giao). Hủy bài giữ lịch sử; học sinh chuyển lớp/giáo viên bị thu hồi quyền sẽ mất truy cập phạm vi không còn được phân công. Không lưu dữ liệu giao bài/roster trong localStorage hay PWA. Bản HTML một tệp không có chức năng giao bài online mới.

## Cài đặt staging (chỉ người quản trị có quyền)

Áp dụng migration theo thứ tự vào **dự án riêng** hoặc môi trường Supabase CLI cục bộ, không chạy trên project thật khi chưa duyệt. Sau khi tạo 2 giáo viên và 3 học sinh giả, gán mỗi giáo viên vào lớp giả thông qua `teacher_classes`, gán học sinh vào `profiles.class_name`. Ví dụ dữ liệu giả:

```sql
insert into public.class_course_settings(class_name,grade,track)
values ('TEST-10-ICT',10,'ICT'), ('TEST-10-CS',10,'CS');
```

Dùng URL và anon/publishable key staging trong bản chạy cục bộ, không ghi service role key trong frontend/commit. Không sửa `supabase-config.js` production ở PR này. Kiểm tra 2 tài khoản giáo viên, 3 học sinh, đổi phiên, truy cập chéo lớp, giao sai định hướng, thời điểm nộp, hủy, thu hồi quyền, hết phiên JWT, kết nối mạng gián đoạn. Nếu không có migration hoặc chưa cấu hình lớp, UI hiển thị trạng thái và không cho giao bài. Nếu triển khai thật cần sao lưu, phê duyệt schema và chính sách bảo lưu dữ liệu; rollback frontend không xóa bảng/lịch sử.

## Bảng tiến độ theo định hướng

Dashboard giáo viên dùng cấu hình lớp để chọn đúng danh mục bài ICT/CS; lớp đã truy vấn cấu hình nhưng chưa được khai báo không tính phần trăm. Nếu migration chưa có hoặc chưa truy vấn được, dashboard giữ toàn kho theo khối để tham khảo và ghi rõ, không đánh đồng với PPCT. Điểm gần nhất vẫn là dữ liệu tự gửi theo khối, chưa có metadata định hướng của lần làm bài. CSV có cột định hướng/phạm vi.

## Kiểm thử

`tests/test_assignments_rls.cjs`: PostgreSQL PGlite thật với claim giả lập, đúng 119 bản ghi so với catalog, kiểm thử anon, quyền giáo viên, FK lớp/định hướng, thời hạn, quyền học sinh, chống giả mạo thời điểm/chủ sở hữu, chống ghi đè/nộp trùng, hủy và thu hồi quyền. Không phải kiểm thử PostgREST/JWT thật.

`tests/test_assignments_e2e.js`: trình duyệt với API và tài khoản giả, tạo bài, chọn đúng phạm vi, xuất báo cáo, từ chối khi chưa hoàn thành, nộp, hủy, kết thúc phiên, giao diện di động, escape HTML/CSV, không lưu dữ liệu riêng. Cả hai được đưa vào CI. Chỉ cộng điểm khi CI xanh và xác minh đúng commit. Hạn chế: xác nhận hoàn thành tự báo cáo, danh sách lớp động, chưa live Supabase, chưa kiểm thử tải lớn/đồng thời, chưa chấm điểm máy chủ, chưa kiểm thử thiết bị trường.
