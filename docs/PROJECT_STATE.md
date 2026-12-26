# PROJECT STATE — PKS-DL-MASTER-001

- Ngày 26/12/2026; baseline d86202963a0d23bc992906394ed67b8d9b8a1586.
- Branch pks-dl/master-001-phase1-20261226. Nhánh riêng; main và Supabase thật được giữ nguyên.
- Điểm sàn baseline 29/100; candidate 35/100 (chưa phát hành; không phải điểm nghiệm thu cuối).
- VERIFIED: Git tree, 93 bài, ngân hàng baseline 2.830, live 96 mã đề và 2.880 lượt, CI baseline #315; 84 bản ghi mẫu đã xác minh.
- IN_PROGRESS: cách ly 84 bản ghi, giữ 2.746; 84 câu thay thế đã soạn nháp riêng needs-review; đồng bộ và dashboard theo khối/tài khoản; kiểm tra đề; Edge sửa chức năng; cổng CI. Test cục bộ: 9 content + 8 progress + 12 Edge mock + 3 guard = 32 ca, không thay thế full E2E.
- PENDING: CI của commit ứng viên, xử lý lỗi nếu đỏ; verify deployment sau được phép merge; xây dựng các hạng mục giai đoạn 2–11.
- BLOCKED: staging Supabase, PPCT chính thức, xác nhận chuyên môn và quy định dùng dữ liệu thật.
- NEEDS_HUMAN_REVIEW: không tự duyệt học liệu, đổi migration hoặc deploy Edge.
- Không báo cáo thi thử là điểm chính thức, hoặc 2.880 lượt là số câu độc lập.
- Xem QUALITY_SCORECARD.md, ISSUE_REGISTER.md, CHANGELOG.md, NEXT_ACTIONS.md, audit/PKS_DL_BASELINE_AUDIT.md.
