# G11 — Chốt minh chứng G9/G10 và đưa kiểm thử hosted staging vào PR (01/01/2027)

Phạm vi: PR #88, nhánh `pks-dl/master-001-phase1-20261226`. Không merge, không deploy, không chạm Supabase production (`ggtguqqfbkneawwnbqhh`). Không có secrets trong tệp này.

## 1. Minh chứng CI đúng SHA `50a22e1eee5e980ec348938cfddacaf2a302831d`

Đối chiếu qua GitHub API lúc 19:30 ngày 01/01/2027 (giờ Việt Nam); head PR trùng SHA bàn giao.

| Workflow | Run | Job | Kết quả |
|---|---|---|---|
| Validate and deploy Tin hoc 12 (Pages) | [53136492620](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/53136492620) | `validate` 164544416443: 21/21 bước SUCCESS; `deploy` 164546658403 SKIPPED | SUCCESS |
| Supabase isolated integration | [53136492639](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/53136492639) | `local-integration` 164544416337: 8/8 bước SUCCESS | SUCCESS |
| Question bank E2E | [53136492621](https://github.com/tranphuc2026abc-prog/website-tu-hoc-tin12/actions/runs/53136492621) | `e2e` 164544415779: 8/8 bước SUCCESS | SUCCESS |

Artifact của run Pages: `github-pages` 18401145692 (digest `sha256:62084085c7120f48a351962de5b4743f44c9dc82b419102556c1431bb7d6fae8`), `g6-quality` 18399724070 (digest `sha256:7fbcea164e716c9251a3697329990312ac028ac67bf8f6e61bd6604199e4abd8`). Tải zip artifact bị chặn bởi mạng của phiên kiểm tra; số liệu dưới đây lấy từ log job `validate` (bước 19, `node tests/g9_lighthouse.cjs _site g6-quality/lighthouse`, Lighthouse 13.8.0).

| Cấu hình | Tuyến | Performance | Accessibility | Best Practices | LCP (ms) | TBT | CLS |
|---|---|---:|---:|---:|---:|---:|---:|
| mobile | portal | 96 | 100 | 96 | 2631 | 0 | 0.071 |
| mobile | course10 | 93 | 100 | 96 | 3226 | 0 | 0.032 |
| mobile | course11 | 94 | 100 | 96 | 3153 | 0 | 0.000 |
| mobile | lesson12 | 93 | 100 | 96 | 3077 | 0 | 0.065 |
| desktop | portal | 100 | 100 | 96 | 542 | 0 | 0.039 |
| desktop | course10 | 100 | 100 | 96 | 642 | 0 | 0.006 |
| desktop | course11 | 100 | 100 | 96 | 602 | 0 | 0.000 |
| desktop | lesson12 | 100 | 100 | 96 | 663 | 0 | 0.000 |

Ngưỡng giữ nguyên (mobile P ≥ 80, desktop P ≥ 90, A ≥ 90, BP ≥ 85): **8/8 PASS**; bước kiểm thử bộ chấm Lighthouse (bước 18) PASS. Giới hạn: đây là đo lab trên runner, không phải dữ liệu người dùng thật, không phải chứng nhận WCAG 2.2 AA, không phải thiết bị vật lý.

G10: bước regression của Pages gồm ca `explicit service grants work with automatic grants absent` và workflow isolated chạy đủ 5 migration (gồm `202701010001_service_role_explicit_grants.sql`) trên Auth/PostgreSQL/PostgREST thật ở runner đều PASS. Phần SQL trên hosted staging trong `G10_HOSTED_STAGING_2027-01-01.md` là báo cáo bàn giao, phiên này **chưa kiểm chứng lại độc lập** (không có khóa staging), nên không cộng điểm cho nó.

## 2. Kiểm thử hosted staging đưa vào PR (gói nháp đã rà soát)

Gói nháp 4 tệp được giải nén vào thư mục tạm riêng (không symlink, không đường dẫn tuyệt đối/leo thư mục, không `.git`), đọc toàn bộ trước khi nhập. Đã sửa so với nháp:

- Guard origin/đường dẫn: chỉ `https://jqfutmmnajwhketdbkzo.supabase.co` với `/auth/v1/`, `/rest/v1/`, `/functions/v1/`; từ chối mọi chuỗi chứa ref production, origin có user/pass/path/query, `..`, `\\`, `//`. Loopback `127.0.0.1:54321`/`localhost:54321` chỉ cho chế độ diễn tập.
- Khóa: bắt buộc có cả hai, khác nhau, không đảo publishable/secret.
- Thứ tự: thu hồi lớp với JWT còn hạn chạy **trước** Edge, để bằng chứng Auth/REST không phụ thuộc việc Edge đã deploy; Edge trả 404 được báo rõ "chưa deploy".
- Bổ sung ca: roster của GV lớp B, kiểm tra hồ sơ sau khi thử nâng quyền vẫn nguyên, GV tự tạo `class_course_settings`/tự gán lớp bị từ chối, HS ghi tiến độ hộ HS khác bị từ chối, `quiz_attempts` cách ly, logout thu hồi refresh token, Edge ẩn danh bị từ chối, phản hồi Edge không lặp lại mật khẩu mới.
- Cleanup luôn chạy, gom lỗi kịch bản + lỗi cleanup (không để lỗi này che lỗi kia), chỉ xóa đúng email/lớp của lượt chạy, xác minh hồ sơ, roster, lớp đã sạch và Auth trở về 0.
- Log chỉ nhãn + HTTP status; không in body, token, khóa hay mật khẩu.
- Workflow `hosted-staging.yml`: chỉ PR #88 cùng repo và đúng nhánh; environment `pks-hosted-staging`; `persist-credentials: false`; thiếu secrets thì **FAIL "NOT RUN"**, không bao giờ xanh giả. `workflow_dispatch` chỉ dùng được khi workflow có trên nhánh mặc định.
- Diễn tập: workflow isolated chạy cùng bộ kịch bản trên Supabase loopback dùng một lần (`--rehearsal`) trước test tích hợp cũ; Edge ghi NOT RUN. Diễn tập **không** được tính là hosted acceptance.

Kiểm thử tại workspace: `node --test tests/test_supabase_hosted_guard.mjs` → 7/7 PASS (Node 22.24.0), gồm ca Auth không rỗng thì dừng trước mọi lệnh ghi và ca kịch bản lỗi vẫn dọn đúng tài khoản giả.

## 3. Cổng còn mở (không cộng điểm)

- R3 hosted: cần secrets staging trong environment `pks-hosted-staging` và Edge `create-student-account` deploy trên staging; chưa có lượt chạy hosted nào PASS.
- WCAG thao tác tay, thiết bị thật, sync đa thiết bị, rate limit, thẩm định 644 câu và nghiệm thu tổ chuyên môn như NEXT_ACTIONS.

## 4. Điểm

Nhóm 9 UI/tốc độ 5 → **6/7** nhờ 8/8 Lighthouse thật trên artifact đúng SHA với ngưỡng cố định; điểm còn lại cần WCAG thủ công và thiết bị thật. Các nhóm khác giữ nguyên. **Sàn 67 → 68/100**, giữ điều kiện head mới vẫn xanh ở 3 workflow gốc.

Rollback: revert commit G11 (chỉ thêm test/workflow/tài liệu; không đổi schema, không đổi website).
