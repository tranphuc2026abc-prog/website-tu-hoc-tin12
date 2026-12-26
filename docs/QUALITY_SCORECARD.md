# Bảng nghiệm thu PKS-DL — điểm sàn có minh chứng

Ngày 26/12/2026. Thang tự kiểm nội bộ 100 điểm theo Master Prompt, **không phải chứng nhận độc lập hoặc điểm của website hiện hành**. Chỉ ghi điểm cho phần đã có bằng chứng; phần chưa kiểm định để 0; candidate là mã nhánh đề xuất, chưa phát hành. Cột điểm sàn có thể điều chỉnh sau kiểm thử/phê duyệt.

| Nhóm | Tối đa | Baseline | Candidate | Tiêu chí con có minh chứng và phần còn thiếu |
|---|---:|---:|---:|---|
| 1. Khoa học/chính xác | 15 | 2 | 2 | 2: 93 bài có 7 trường không rỗng (đọc dữ liệu). 13: đủ 12 thành phần, kiểm chứng kiến thức/ví dụ/giải thích bởi GV. |
| 2. CT/PPCT/CS-ICT | 10 | 3 | 3 | 3: đủ catalog 34/31/28, đối chiếu tree. 7: phân loại 14 bài, lập mapping PPCT/6 chương trình và xác nhận chuyên môn. |
| 3. Ngân hàng | 12 | 4 | 6 | 4: thống kê, 4 dạng, ID và cấu trúc đáp án. 2: cách ly mẫu, tái dựng, regression 9/9 (candidate). 6: thẩm định nội dung, metadata, duyệt, ma trận đề. |
| 4. Học và thực hành | 10 | 3 | 3 | 3: cổng học, luyện theo chương trình, flashcards/ôn trong mã và CI baseline. 7: sandbox Python, HTML/CSS, SQL và mô phỏng, nghiệm thu tương tác. |
| 5. Thi thử TN | 8 | 5 | 6 | 5: manifest 96 mã, 384 trang theo audit, trực tuyến 2.880 lượt + CI baseline. 1: test guard 3/3 trên dữ liệu giả. 2: đối chiếu chính thức từng năm, nội dung/đáp án và báo cáo. |
| 6. Cá nhân hóa/tiến độ | 8 | 2 | 3 | 2: lưu cục bộ và tiến độ, chức năng trong mã. 1: kiểm thử tách khối/tài khoản và đồng bộ giả lập. 5: đồng bộ tích hợp, xung đột đa thiết bị, gợi ý có giải thích. |
| 7. Giáo viên/học sinh | 8 | 1 | 2 | 1: giao diện/logic quản lý lớp trong mã nguồn. 1: dashboard theo catalog và test 34/31/28. 6: phân quyền/lớp thật, assignment, báo cáo, kiểm định nghiệp vụ. |
| 8. Bảo mật | 10 | 1 | 2 | 1: RLS/grant trong migration (đọc mã, không xác nhận runtime). 1: handler Edge và 12/12 mock tests. 8: staging JWT, session/rate limit, bảo vệ dữ liệu, chấm điểm server, xác minh triển khai. |
| 9. UI/tốc độ | 7 | 2 | 2 | 2: trang portal/exam thực tế tải được, CSS responsive. 5: kiểm tra các kích thước, trình duyệt, accessibility/Lighthouse, cải tiến. |
| 10. Kiến trúc/CI | 7 | 4 | 4 | 4: phân tệp, builder, baseline Actions validate/deploy success, commit cụ thể. 3: full CI/E2E candidate, release/rollback, kiểm tra artifact. |
| 11. Offline/PWA | 3 | 1 | 1 | 1: bản một tệp Tin12 và build script tồn tại. 2: PWA, mạng yếu, offline/sync dữ liệu, kiểm chứng trên thiết bị. |
| 12. Hồ sơ | 2 | 1 | 1 | 1: README, báo cáo, hồ sơ kiểm toán. 1: bàn giao đầy đủ, nghiệm thu và minh chứng ứng dụng thực tế. |
| **Tổng điểm sàn** | **100** | **29** | **35** | **+6 điểm sàn kỹ thuật ứng viên; còn 65 điểm yêu cầu minh chứng.** |

Trạng thái: baseline VERIFIED trong phạm vi cây mã/dữ liệu và CI cũ; candidate IN_PROGRESS, NEEDS_HUMAN_REVIEW và BLOCKED đối với kiểm thử staging. Điểm candidate không cộng bất kỳ điểm nào cho kết quả CI mới chưa xuất hiện. Không công nhận 100/100 khi thiếu chứng cứ. Nguồn: hồ sơ kiểm toán tại docs/audit và test code trong nhánh.
