# Bảng nghiệm thu PKS-DL — điểm sàn có minh chứng

Ngày 26/12/2026. Thang tự kiểm nội bộ 100 điểm theo Master Prompt, **không phải chứng nhận độc lập hoặc điểm của website hiện hành**. Chỉ cộng điểm cho tiêu chí con đã có chứng cứ; phần chưa xác minh để 0. Điểm ứng viên kỹ thuật giai đoạn 1 sau CI là 36/100. Giai đoạn 2 sửa sai phát hiện thiếu sót ở cổng câu hỏi và tái đánh giá; CI của head 8384d3dadd1cd1855bf13faa47fe09f34d9f05aa xanh ở hai workflow, deploy skipped. Điểm GĐ2 sau CI là 46/100. Giai đoạn 3 mở rộng bank nháp, công cụ thẩm định và kiểm thử RLS, không lấy số lượng câu mẫu làm minh chứng.

| Nhóm | Tối đa | Baseline | Ứng viên GĐ3 | Minh chứng và phần còn thiếu |
|---|---:|---:|---:|---|
| 1. Khoa học/chính xác | 15 | 2 | 3 | 93 bài có 7 trường; 4 bài HTML/CSS sửa lỗi có căn cứ và 2 regression; còn 12 thành phần, rà soát toàn bộ ví dụ/nội dung, nhất là khối 10. |
| 2. CT/PPCT/CS-ICT | 10 | 3 | 7 | Catalog 34/31/28; 4 PPCT/6 theo nguồn được đối chiếu; 2 test phủ 70 tiết và chủ đề + Chromium; học/ôn/luyện/tìm kiếm lọc ICT/CS và giữ tiến độ. Chưa có CS 11–12, xác nhận tổ và gắn lớp. |
| 3. Ngân hàng | 12 | 4 | 8 | Kiểm kê cấu trúc, cổng loại 644 câu mẫu (đính chính thiếu sót 560), test 11/11; ma trận exact quota/seed kiểm thử 13 unit + 11 browser. 18 bài Tin12 trống trong bank ứng viên, 560 MCQ nháp đủ 28 bài/4 mức được kiểm tra 4/4 + công cụ thẩm định/biên bản 5 unit + Chromium; thiếu xác nhận chuyên môn và metadata câu cũ. |
| 4. Học và thực hành | 10 | 3 | 6 | Cổng học/ôn, lab HTML/CSS, Python, SQL và 30 test Chromium (runtime thật), 8 mẫu; còn mô phỏng, bài tập gắn bài và nghiệm thu đa thiết bị. |
| 5. Thi thử TN | 8 | 5 | 6 | 96 mã/2.880 lượt trên baseline, guard test; còn đối chiếu chính thức mỗi năm và đáp án. |
| 6. Cá nhân hóa/tiến độ | 8 | 2 | 3 | lưu cục bộ, test mock sync, tiến độ giữ offline; còn staging đa thiết bị và gợi ý phù hợp. |
| 7. Giáo viên/học sinh | 8 | 1 | 2 | dashboard theo catalog, test mock; còn phân quyền/lớp thật, giao bài, báo cáo. |
| 8. Bảo mật | 10 | 1 | 4 | RLS/grant trong mã, Edge mock, giới hạn lab/cache; PostgreSQL WASM cô lập 10/10 với chính sách SQL thật và claim giả lập; chưa staging JWT/RLS/live, rate limit/chấm server, kiểm định bảo mật độc lập. |
| 9. UI/tốc độ | 7 | 2 | 3 | Trang responsive; kiểm tra 390px lab/matrix, chưa WCAG/Lighthouse/thiết bị thật. |
| 10. Kiến trúc/CI | 7 | 4 | 6 | builder, 2 workflow GĐ2 đã xanh, kiểm thử artifact PWA, deploy skipped; GĐ3 chờ CI head mới, còn release/rollback thực tế. |
| 11. Offline/PWA | 3 | 1 | 2 | Bản một tệp; PWA opt-in, hash, ngắt mạng/tải lại thật 8 browser, 6 unit, 5 manifest. Chưa cloud sync offline/reconnect và thiết bị thật. |
| 12. Hồ sơ | 2 | 1 | 1 | báo cáo, README, tài liệu kiểm toán; còn biên bản nghiệm thu/thí điểm. |
| **Tổng điểm sàn** | **100** | **29** | **51** | **+15 điểm so với GĐ1 sau CI; còn 49 điểm cần bằng chứng.** |

Điểm GĐ3 là đánh giá nội bộ phần mã và kiểm thử workspace, chưa phát hành. Nếu CI mới thất bại, không nghiệm thu tính năng liên quan; cập nhật điểm sau khi đủ bằng chứng. Không tự chấm 100. Chi tiết: docs/audit, CHANGELOG, PR #88.

## Giai đoạn 4 — 27/12/2026

Đã xác nhận CI GĐ3 ở `55bea5a0f4c7a8693240942e1e50082b63bc7786` (2 workflow SUCCESS, deploy skipped). Điểm sàn 51/100. GĐ4 bổ sung giao bài có kiểm soát theo lớp/khối/định hướng, xác nhận hoàn thành có thời điểm máy chủ, báo cáo và hủy có lưu lịch sử. **Ứng viên 54/100 nếu CI GĐ4 xanh**: nhóm 7 tăng 2/8 → 4/8 (luồng giao bài/báo cáo có test), nhóm 8 tăng 4/10 → 5/10 (RLS/FK/giới hạn quyền ghi bổ sung). Chưa nghiệm thu Supabase thật, chưa chấm điểm chính thức, không cộng các phần đó. Tham khảo `docs/audit/PHASE4_ASSIGNMENTS.md`. Ngân hàng 560 MCQ và 84 TF/tự luận vẫn ở trạng thái nháp; không tăng điểm học liệu khi chưa hoàn thành thẩm định.

GĐ4 mở rộng: công cụ thẩm định riêng 84 câu đúng/sai/tự luận, bắt buộc metadata từng ý, rubric tự luận định lượng; kiểm tra biên bản schema 2, digest và chặn staging vào nguồn website. Dashboard tiến độ được tính theo cấu hình lớp/định hướng; trường hợp thiếu cấu hình ghi rõ. Ứng viên **55/100 khi toàn bộ CI xanh** (nhóm 3: 8 → 9/12 nhờ đầy đủ hai luồng thẩm định, chưa công nhận câu nào đã duyệt; giữ nguyên các hạng mục khác).

G4 — kiểm thử tích hợp Supabase cô lập: workflow bổ sung chạy Auth/PostgreSQL/PostgREST thật trên runner với tài khoản giả, xác thực JWT, reset mật khẩu qua handler và RLS lớp/bài giao. Ứng viên **57/100 nếu cả ba workflow thành công** (nhóm 7: 4 → 5/8, nhóm 8: 5 → 6/10). Không cộng nếu thiếu bằng chứng; chưa hosted staging, chưa Edge runtime chính thức, chưa thí điểm. Chi tiết `docs/audit/SUPABASE_ISOLATED_INTEGRATION.md`.

Điều chỉnh hồi quy G4: tại head `440831c365c1dd88c7858e65514eed0e983882cc`, workflow Supabase local **7/7 PASS**; Question Bank E2E có một lỗi so sánh text hiển thị với Markdown thô (câu có `**...**`). Không bỏ/giảm assertion: sửa kiểm tra theo ngữ nghĩa inline, bao phủ tất cả MCQ B01 trong hai lượt, so sánh chính xác nội dung và mã cả bốn phương án, chọn đáp án theo mã gốc. Chờ xác nhận lại CI head sửa. Điểm 57 chỉ công nhận khi hết lỗi hồi quy.

## Giai đoạn 5 — 27/12/2026

G4 xác nhận đủ ba workflow xanh ở head `4bf9da72f67b82b0aa7f346d532a1ec7456aa248` (run 52025410980, 52025410981, 52025410997; deploy skipped), điểm sàn 57/100. G5 biên tập có dấu vết 59 ứng viên cũ (không tự duyệt), 20/20 ý Đ/S Tin 12 có lý giải, 38 câu tự luận/ngắn có checklist riêng, 6 bài Tin 10 có 38 thuật ngữ và ví dụ/tiêu chí thực hành; 5 bài Tin 12 đồng nhất giải thích với bài giảng và thẻ ghi nhớ; overlay có 7 kiểm thử mới, giữ 93 file/2.186 câu. **Ứng viên 60/100 nếu cả ba workflow của head G5 xanh**: nhóm 1 tăng 3→5/15 (lý giải có nguồn chọn lọc và sửa khái niệm cụ thể; chưa thẩm định toàn bộ), nhóm 4 tăng 6→7/10 (6 bài có thực hành, thẻ ôn, checklist và browser test). Không cộng điểm nhóm ngân hàng cho số câu được biên tập khi giáo viên chưa duyệt, chưa có điểm số rubric hoặc mức độ nhận thức. Không công nhận điểm G5 trước khi CI hoàn tất. Xem `docs/audit/G5_CONTENT_QUALITY.md`.

## Giai đoạn 6 — 27/12/2026

G5 đã xanh cả ba workflow ở head 61776cbacf72ce8485a077e87ca39bc67628ff35: điểm sàn kỹ thuật **60/100**. G6 đầu tiên hoàn tất 197 tiêu chí, 28 bài, phục hồi/đề xuất 1.375 nhãn; Question bank E2E và Supabase isolated integration đạt, Pages phát hiện cổng idempotence test chưa tính bước PPCT. Đã sửa để kiểm tra cả chu trình.

G6 ứng viên **66/100 nếu toàn bộ cổng CI mới đạt**: nhóm 1 tăng 5→7/15 (28 bài có kiến thức, ví dụ/quy trình/lỗi/nhớ; 197 checklist, sửa câu cụ thể); nhóm 3 tăng 9→10/12 (1.375 nhãn có provenance, hồ sơ từng câu trong 644 bản nháp); nhóm 4 tăng 7→8/10 (tự đối chiếu đầy đủ và giữ trạng thái trong lượt luyện); nhóm 8 tăng 6→7/10 (giới hạn SPA, CSP iframe, quét artifact); nhóm 9 tăng 3→4/7 (đo Chromium/axe và gia cố truy cập bàn phím). Không tăng điểm cho phê duyệt giáo viên, WCAG đầy đủ, Lighthouse, hosted staging, hoặc triển khai thật chưa có minh chứng. Xem [G6_CONTENT_QUALITY](audit/G6_CONTENT_QUALITY.md), [G6_RELEASE_QUALITY](audit/G6_RELEASE_QUALITY.md).

## G7 — 31/12/2026: an toàn artifact và gói ngoại tuyến

Xác minh điểm sàn G6 **66/100** trên head 004476e7d26ad051fac363d95678ea65f24a4fff (3/3 workflow SUCCESS, deploy skipped); đây là điểm ứng viên nội bộ, không phải chứng nhận website sản xuất. G7 có 2 nhóm khắc phục và ca tái hiện đỏ/xanh: scanner 13/13, offline core 8/8 tại workspace; E2E Service Worker mới chờ CI. Xem [G7_ARTIFACT_OFFLINE_INTEGRITY_2026-12-31](audit/G7_ARTIFACT_OFFLINE_INTEGRITY_2026-12-31.md). Không tăng điểm nhóm bảo mật/offline chỉ vì gia cố mã; phần hosted staging/thiết bị thật và nghiệm thu khác vẫn thiếu. Không hạ tiêu chí hoặc phê duyệt 644 câu nháp.

G7 đã xác nhận CI thành công ở `1253fc716be9e6ce22f10c97d374eae0dec42a66`: runs 52882366669, 52882366683, 52882366688. Artifact security, offline E2E thật và các kiểm thử cũ đều PASS; giữ 66 điểm sàn.

## G8 — 31/12/2026

Bổ sung ca hồi quy API khi tài khoản đổi giữa header/body (mã cũ fail, mã sửa 11/11 unit progress PASS). Mở rộng cổng Pages thêm Firefox/WebKit × viewport 390/1280 × 10 route = 40 ca. **67/100 chỉ khi 40/40 ca và cả 3 workflow head G8 thành công**: nhóm 9 UI/tốc độ 4→5/7 nhờ đa engine/viewport; chưa công nhận Lighthouse, WCAG độc lập, thiết bị thật. Chưa phê duyệt nội dung, hosted staging, quyền, triển khai. Xem [G8_CROSS_BROWSER_AND_AUTH_2026-12-31](audit/G8_CROSS_BROWSER_AND_AUTH_2026-12-31.md).


G8 đã xác minh 40/40 headless Firefox/WebKit và 3/3 CI ở `17f4a8b6f85c1190f37e893fef2385a07c40c9e4` (runs 52883131215, 52883131291, 52883131267; deploy skipped). **67/100 điểm sàn ứng viên kỹ thuật**, nhóm 9 là 5/7. [Minh chứng PR](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/pull/88#issuecomment-8241434653).

## G9 — 01/01/2027
Đo Lighthouse phiên bản khóa trên artifact Pages: 4 tuyến × 2 cấu hình mobile/desktop, lưu từng LHR và summary; 5/5 kiểm thử unit xác minh không cộng kết quả nếu thiếu chỉ số, sai tuyến, có requests bên ngoài hoặc score dưới ngưỡng. Chờ CI chạy 8 phép đo thật, không công nhận điểm mới khi thiếu kết quả. Không coi Lighthouse lab là WCAG độc lập hay Core Web Vitals thực tế. Xem [G9_LIGHTHOUSE](audit/G9_LIGHTHOUSE_2027-01-01.md).


G10 hosted staging đã khởi tạo riêng (9/9 bảng RLS, 119 mục curriculum, 16 policy); phát hiện thiếu quyền service_role khi auto grant tắt, sửa migration và kiểm thử SQL trên staging với dữ liệu giả lập rồi ROLLBACK, Auth users=0. Kiểm thử quyền dịch vụ trên Pages và Supabase cô lập đã PASS ở `93d01b9a91cb4d4e8f979e4ba5b9cc957120684c`. Chưa phải JWT/PostgREST/Edge hosted live; không cộng điểm chưa đủ cổng. G9 Actions thất bại mobile 3/4; phân tích report thực, sửa tải dữ liệu theo route và layout, thêm cổng regression. Xem [G9 remediation](audit/G9_LIGHTHOUSE_REMEDIATION_2027-01-01.md) và [G10 staging](audit/G10_HOSTED_STAGING_2027-01-01.md). **Sàn vẫn 67/100**, chờ CI xác nhận toàn bộ head mới và các cổng nghiệm thu còn thiếu.

## G11 — 01/01/2027: chốt G9/G10 và đưa kiểm thử hosted vào PR

Head `50a22e1eee5e980ec348938cfddacaf2a302831d` đã xác minh qua API: 3/3 workflow SUCCESS (runs 53136492620, 53136492639, 53136492621), deploy SKIPPED; log job `validate` cho 8/8 Lighthouse PASS với ngưỡng giữ nguyên (mobile 93–96, desktop 100, Accessibility 100, Best Practices 96). **Nhóm 9 UI/tốc độ 5 → 6/7**; điểm cuối cần WCAG thao tác tay và thiết bị thật. SQL hosted G10 là báo cáo bàn giao chưa kiểm chứng lại nên không cộng. **Sàn 68/100.**

| Nhóm | Tối đa | Sàn G11 |
|---|---:|---:|
| 1. Khoa học/chính xác | 15 | 7 |
| 2. CT/PPCT/CS-ICT | 10 | 7 |
| 3. Ngân hàng | 12 | 10 |
| 4. Học và thực hành | 10 | 8 |
| 5. Thi thử TN | 8 | 6 |
| 6. Cá nhân hóa/tiến độ | 8 | 3 |
| 7. Giáo viên/học sinh | 8 | 5 |
| 8. Bảo mật | 10 | 7 |
| 9. UI/tốc độ | 7 | 6 |
| 10. Kiến trúc/CI | 7 | 6 |
| 11. Offline/PWA | 3 | 2 |
| 12. Hồ sơ | 2 | 1 |
| **Tổng** | **100** | **68** |

Kiểm thử hosted staging (Auth/JWT/RLS/thu hồi/Edge, dữ liệu giả, dọn chính xác) đã vào PR cùng workflow `hosted-staging.yml`; chưa có lượt hosted PASS nên nhóm 6, 7, 8 chưa tăng. Xem [G11](audit/G11_CI_EVIDENCE_AND_HOSTED_PROBE_2027-01-01.md).
