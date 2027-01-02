# Kiểm toán an toàn thông tin – đợt 1

**Baseline:** `d86202963a0d23bc992906394ed67b8d9b8a1586` (main).  
**Ngày kiểm toán:** 26/12/2026.  
**Phạm vi:** đọc mã nguồn / migration GitHub; kiểm thử tự động bằng dữ liệu giả và fetch giả ở máy cục bộ. Không kết nối Supabase sản xuất, không đọc hồ sơ thật, không thay mật khẩu thật, không triển khai Edge Function hay migration. Kết quả không phải chứng nhận bảo mật hệ thống đang vận hành.

## Kết quả và các điểm tồn đọng

| ID | Mức độ | Bằng chứng tại baseline | Xử lý / trạng thái |
|---|---|---|---|
| SEC-01 | HIGH | `teacher-dashboard.js:34` gọi `reset_password_bulk`, nhưng `supabase/functions/create-student-account/index.ts:79-122` chỉ xử lý `reset_password`; phần còn lại đi vào tạo học sinh. | Đã triển khai handler tách biệt, kiểm quyền giáo viên và lớp từng học sinh; mỗi lô tối đa 25, từ chối trùng ID trước mutation; 12/12 mock test đạt. Chưa kiểm thử staging/deploy. |
| SEC-02 | HIGH | `app.js:240,302`: số câu/điểm từ lịch sử JSON nhập vào được đưa thẳng vào HTML; mô hình dữ liệu nhập chưa kiểm định đầy đủ. XSS qua tệp sao lưu không tin cậy là nguy cơ có thực từ luồng mã nguồn, chưa thực hiện khai thác. | Nhánh ứng viên gia cố xử lý nhập và thêm regression; chờ CI/staging. Không mở tệp backup từ người lạ. |
| SEC-03 | HIGH | `teacher-dashboard.js:26,36`: CSV chỉ bao dấu nháy; dữ liệu giáo viên/học sinh nhập có thể bắt đầu bằng ký tự công thức. | Nhánh ứng viên chuẩn hóa ô CSV và có regression; chờ CI/staging. CSV chứa mật khẩu tạm vẫn cần quản lý chặt. |
| SEC-04 | HIGH | `supabase-cloud.js:8,29,104` lưu refresh/access token ở localStorage, đăng xuất cục bộ; `app.js:302` nhập tệp không tin cậy; `teacher-dashboard.js:41` đăng ký sự kiện cập nhật UI nhưng biến dữ liệu và DOM cũ phải được xóa khi tài khoản đổi. | Nhánh ứng viên gia cố chuyển tài khoản; cần staging kiểm chứng. localStorage không bảo vệ trước script cùng origin/XSS. |
| SEC-05 | HIGH | Migration LMS 001 dòng 3–4 và 184–208 cho phép ghi kết quả luyện tập của chính người dùng. Trình duyệt có thể tự sửa điểm, câu trả lời; không có bộ chấm điểm chính thức phía máy chủ. | Không dùng làm điểm kiểm tra chính thức; cần ghi rõ trên báo cáo. Kiến trúc chấm server chưa triển khai. |
| SEC-06 | MEDIUM | `create-student-account/index.ts:58-65,224-234`: body sai kiểu/rỗng hoặc row null có thể gây lỗi; chưa giới hạn kích thước body; error upstream có thể được đưa tới trình duyệt; báo “đã hoàn tác” dù DELETE rollback không được xác minh (203–208). | Đã thêm xác thực kiểu/giới hạn byte, loại thao tác lạ; thông báo lỗi an toàn; rollback chỉ xác nhận sau response OK; response no-store; kiểm thử mock. |
| SEC-07 | MEDIUM | Cấp lại mật khẩu chưa có rate limit theo người gọi hay nhật ký quản trị; giới hạn lô chưa phải rate limit. API admin password update không chứng minh các session cũ bị thu hồi. | Cần staging và thiết kế giới hạn bền vững phía server, nhật ký không chứa mật khẩu/token, và chính sách thu hồi session đã được xác minh. |
| SEC-08 | MEDIUM | `exam-graduation.js:5`: history/bài đang làm có khóa thiết bị chung; trang đề thi không đăng nhập. | Nhánh ứng viên có cảnh báo dữ liệu lưu ở trình duyệt dùng chung; vẫn cần phân vùng khách/tài khoản hoặc chức năng xóa có xác nhận. |
| SEC-09 | MEDIUM | `.github/workflows/pages.yml`: quyền pages:write/id-token:write áp toàn workflow; điều kiện deploy loại PR nhưng không ràng buộc main với workflow_dispatch. | Nhánh ứng viên giới hạn branch và quyền theo job, chờ Actions. Không tự triển khai. |
| SEC-10 | PENDING | Chưa có chứng cứ kiểm thử RLS bằng JWT thử nghiệm cho 2 học sinh / 2 giáo viên; chưa chứng minh cấu hình DB đang chạy trùng migrations trong repo. | Bắt buộc có staging độc lập và kiểm thử quyền dưới đây trước nghiệm thu. |

## Kiểm tra RLS trên mã nguồn (không đồng nghĩa kiểm thử runtime)

* `202610300001_initial_lms.sql:90-112`: người dùng Auth mới mặc định student; không lấy role từ metadata. Dòng 114–139: helper security definer đặt schema riêng, khóa search_path và giới hạn execute cho authenticated.
* Dòng 141–208: RLS được bật cho profiles, teacher_classes, lesson_progress, quiz_attempts, quiz_answers. SELECT của học sinh dùng ID người đăng nhập; SELECT của giáo viên dùng helper kiểm cả role và lớp phân công.
* Dòng 210–223: grant update profile chỉ ở cột display_name; không grant update role/class, không cấp quyền ghi roster, không grant update/delete lịch sử quiz cho client.
* `202610300002_optimize_rls_auth_uid.sql`: giữ điều kiện owner/teacher với `(select auth.uid())`. Không thấy mở rộng quyền khi đọc migration.
* `20261101025918_add_student_code_and_birth_date.sql`: index duy nhất trên mã học sinh không phân biệt hoa thường và bỏ khoảng trắng. Ngày sinh được lưu; cần xác nhận thật sự cần thu thập, thời hạn lưu, phân quyền và thông báo xử lý dữ liệu tại trường.
* `assets/js/supabase-config.js`: khóa khai báo trong file thuộc dạng publishable, không phải service-role (chỉ xác minh tiền tố; không in giá trị). Chưa quét toàn bộ lịch sử Git, release, artifact hoặc các khóa đã thu hồi.

## Thử nghiệm cục bộ đã chạy

```sh
node --check supabase/functions/create-student-account/handler.mjs
node --test tests/create-student-account.test.mjs
```

12/12 test mock đạt: không token/token lỗi; người dùng không phải giáo viên; tạo/reset lớp ngoài phân công; trường hợp tạo hợp lệ; no-store; reset không trả mật khẩu; tra cứu login legacy trước khi ghi; không reset khi lookup legacy lỗi; batch hỗn hợp và học sinh ngoài lớp; trùng ID; body sai kiểu/kích thước/số dòng; UUID/mật khẩu; báo rollback trung thực. Các test chỉ gửi yêu cầu tới fetch giả; không kiểm tra Edge gateway, Deno deploy, DB live hoặc JWT thật.

## Kịch bản nghiệm thu staging (chưa thực hiện)

Tạo 2 lớp giả, 2 giáo viên giả được gán riêng mỗi lớp, 2 học sinh giả; kiểm tra lần lượt dưới JWT thật của các tài khoản thử trên môi trường tách biệt. Không sử dụng tài khoản/trường dữ liệu thật.

| Kịch bản | Kết quả yêu cầu |
|---|---|
| Anonymous SELECT/INSERT từ các bảng riêng | Bị từ chối hoặc không trả bản ghi; không có dữ liệu người khác. |
| Học sinh A đọc/sửa progress hoặc quiz của B | RLS từ chối ghi; SELECT trả 0 dòng. |
| Học sinh A tự đổi role/class, chèn teacher_classes | Bị từ chối bởi grant/RLS. |
| Giáo viên A đọc lớp B, cấp/reset tài khoản lớp B | Không có bản ghi riêng của lớp B; Edge từ chối mutation. |
| Giáo viên A đổi mật khẩu giáo viên khác | Bị từ chối. |
| Bulk reset có một hàng hợp lệ và một hàng ngoài lớp | Chỉ hàng hợp lệ được đổi; kết quả từng hàng chính xác; không ghi password/token vào log. |
| Hai tab chung thiết bị rồi đăng xuất/đổi tài khoản | Không còn DOM/hồ sơ/mật khẩu tạm của tài khoản trước; không đồng bộ nhầm. |
| CSV có ký tự bắt đầu công thức | Mở trong bảng tính chỉ hiển thị chuỗi, không thực thi công thức. |
| Tệp backup JSON chứa HTML và trường sai kiểu | Không thực thi HTML; không ghi dữ liệu sai định dạng; không lộ phiên. |
| Ghi điểm qua REST bằng client của chính người học | Chỉ được hiểu là kết quả tự luyện; tuyệt đối không được tính thành điểm chính thức. |
| Mất mạng sau cấp mật khẩu, đợt ghi thất bại/timeout | Không hiển thị thành công giả; giáo viên có quy trình xác minh đã đổi hay chưa. |
| Rate limit/audit/session revocation | Kiểm chứng giới hạn theo người gọi và phạm vi, log tối thiểu, thu hồi session theo chính sách đã duyệt. |

## Điều kiện triển khai

Edge Function trong PR **chưa triển khai vào sản xuất**. Kiểm tra Node mock không thay thế kiểm thử tích hợp Deno/Supabase. Trước môi trường thật cần review chính sách quyền reset hàng loạt, xác nhận bảo mật, sao lưu bằng quy trình quản trị đã có, triển khai staging, kiểm thử các kịch bản nêu trên, rồi người có quyền phê duyệt. Rollback ứng dụng bằng phiên bản Edge Function trước; lưu ý rollback mã không phục hồi các mật khẩu đã đổi. Không ghi bất kỳ khóa bí mật, JWT, tên, ngày sinh, mật khẩu thật hoặc dữ liệu học sinh thật vào repository.
