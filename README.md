# Tự học Tin học THPT

Website hỗ trợ học Tin học cho học sinh THPT khối 10, 11 và 12. Nhánh PKS-DL giai đoạn 3 có 93 bài học và 2.186 câu hỏi thuộc bốn dạng trắc nghiệm, đúng/sai, trả lời ngắn và tự luận. Học sinh có thể đọc bài, ôn tập, luyện câu hỏi và theo dõi tiến độ lưu trong trình duyệt. Nội dung học tập chính nằm trong các tệp tĩnh; một số mã đăng nhập/đồng bộ Supabase cũng đang có trong repository nên cần Internet khi dùng chức năng đó.

**Bản demo:** [Tự học Tin học THPT](https://tranphuc2026abc-prog.github.io/website-tu-hoc-tin12/)

## Quy mô học liệu

| Khối | Bài học | Trắc nghiệm | Đúng/sai | Trả lời ngắn | Tự luận | Tổng |
|---|---:|---:|---:|---:|---:|---:|
| 10 | 34 | 720 | 165 | 114 | 118 | 1.117 |
| 11 | 31 | 620 | 155 | 157 | 94 | 1.026 |
| 12 | 28 | 35 | 5 | 0 | 3 | 43 |
| **Tổng** | **93** | **1.375** | **325** | **271** | **215** | **2.186** |

Tổng số trên là câu hỏi luyện tập theo bài ở nhánh giai đoạn 3. Đã cách ly 644 câu mẫu Tin 12 (560 trắc nghiệm bổ sung, 28 nhóm Đ/S, 56 tự luận), giữ nguyên nguồn. Còn 43 câu trong 10 bài Tin 12; 18 bài chưa có câu khả dụng. Đã biên soạn 560 MCQ nháp mới (20/bài, cơ cấu dự kiến 8 NB/6 TH/4 VD/2 VDC) và lưu riêng trong docs/audit, chưa phát hành; có công cụ thẩm định cục bộ trong docs/tools. Đây là thiếu hụt nghiêm trọng cần duyệt chuyên môn và đưa nguồn đã duyệt vào build, không được tính câu mẫu vào quy mô học liệu. Các câu còn lại chưa được coi là đã duyệt chuyên môn chỉ vì trạng thái kỹ thuật ok. Website sản xuất chỉ thay đổi sau CI và phát hành. Kho thi thử tốt nghiệp có 96 mã đề với dữ liệu chấm điểm riêng.

## Tính năng

- Chọn khối học, xem bản đồ và danh sách bài theo chủ đề.
- Tra cứu PPCT 2026–2027 (Tin 10 CS/ICT, Tin 11–12 ICT), lọc học kỳ; bản đối chiếu chờ tổ xác nhận. Khối 10 chọn ICT/CS để lọc bản đồ, học, ôn, luyện tập, tìm kiếm và chi tiết tiến độ; lịch sử và sao lưu vẫn theo khối.
- Phòng thực hành HTML/CSS, Python và SQL bằng runtime tự phục vụ, không nối vào cơ sở dữ liệu thật.
- Tạo đề nháp theo ma trận loại câu/mức độ; chỉ chọn đủ đúng nhóm, báo thiếu thay vì tự bịa mức độ.
- Lưu học liệu công khai theo khối để học ngoại tuyến khi đồng ý tải; không lưu dữ liệu cloud, đề tốt nghiệp hay lab trong gói ngoại tuyến.
- Đọc nội dung bài học, tìm kiếm bài và thuật ngữ.
- Ôn bằng thẻ ghi nhớ hoặc câu hỏi theo bài, chủ đề, nhiều bài, toàn bộ phạm vi, thuật ngữ, câu từng làm sai, nội dung đã đánh dấu, lượt ngẫu nhiên hoặc học kỳ.
- Luyện tập theo bài và dạng câu hỏi; lượt luyện chọn tối đa 10 câu, có chấm điểm, xem đáp án/giải thích và làm lại câu sai.
- Theo dõi trạng thái bài học, câu trả lời, lịch sử và các lượt câu hỏi đã xuất hiện.
- Sao lưu và khôi phục tiến độ bằng tệp JSON; có giao diện sáng/tối.
- Mã ứng dụng có tích hợp đăng nhập và đồng bộ qua Supabase. Chức năng này dùng Internet và dịch vụ ngoài; không nên mô tả toàn bộ sản phẩm là “không tài khoản, không server” khi cấu hình hiện còn bật.
- Xem PDF đề gốc và thi thử có chấm điểm theo 96 mã đề tốt nghiệp Tin học 2025–2026.

## Cách sử dụng

### Trên web

Mở [bản demo GitHub Pages](https://tranphuc2026abc-prog.github.io/website-tu-hoc-tin12/), chọn khối rồi chọn chức năng. Truy cập Pages cần Internet để tải trang và dữ liệu. Dùng mục **Học ngoại tuyến** trên Pages để lưu từng khối khi có mạng; đăng nhập/đồng bộ Supabase luôn cần Internet. Gói ngoại tuyến chỉ gồm học liệu công khai, không gồm chức năng trực tuyến. Có thể dùng bản HTML gộp riêng cho Tin 12.

### Trên máy tính

Tải ZIP của repository, giải nén toàn bộ thư mục rồi mở `index.html` bằng Chrome hoặc Edge. Giữ nguyên cấu trúc thư mục để các tệp dữ liệu và giao diện được tải đầy đủ. Một số tính năng xác thực/đồng bộ cần Internet.

### Trên điện thoại

Dùng bản web GitHub Pages. `Tin12_MotFile.html` là bản gộp riêng của khối 12, không chứa khối 10 và 11; không có bản một tệp gộp cả ba khối. Tệp HTML gộp được lưu trong Git có thể cũ hơn mã nguồn; phải chạy lại lệnh build bên dưới trước khi sử dụng hoặc tải bản do Pages dựng sau nghiệm thu.

## Tiến độ và dữ liệu trên thiết bị

Tiến độ cục bộ lưu trong `localStorage` của từng trình duyệt/thiết bị, theo khối và tài khoản (khách dùng `tin10.v1`, `tin11.v1`, `tin12.v1`). Khi đăng nhập, nhánh này đề xuất đồng bộ tiến độ và lịch sử luyện tập theo khối; đồng bộ thật nhiều thiết bị vẫn cần nghiệm thu staging. Dữ liệu khách, thẻ, chi tiết câu trả lời và lịch sử thi tốt nghiệp vẫn cục bộ. Điểm trên trình duyệt là điểm luyện tập, không phải điểm kiểm tra chính thức. Vào **Tiến độ → Sao lưu tiến độ (JSON)** để lưu bản sao; dùng **Khôi phục từ tệp** để nạp lại. Xóa dữ liệu trình duyệt hoặc đổi thiết bị có thể làm mất tiến độ chưa sao lưu. Mã Supabase có cơ chế riêng cho phiên đăng nhập và đồng bộ trực tuyến.

## Cấu trúc repository

- `index.html`, `course.html`: màn hình chọn khối và trang học dùng chung.
- `assets/css/`, `assets/js/`, `assets/images/`: giao diện, logic, hình ảnh.
- `data/catalog.js`, `data/catalog-10.js`, `data/catalog-11.js`: catalog của ba khối; `data/lessons/`, `data/questions/`: dữ liệu website tải.
- `data/lesons/`: thư mục cũ viết sai chính tả, hiện vẫn có trong repository; ứng dụng nạp dữ liệu từ `data/lessons/`.
- `nguon/khoi-10/`, `nguon/khoi-11/`: KHBD đã chuyển đổi và ngân hàng JSON theo từng bài.
- `nguon/kien-thuc-chuan-hoa/`, `nguon/ngan-hang-cau-hoi/`: học liệu và ngân hàng khối 12.
- `scripts/`: dựng dữ liệu ba khối và đóng gói bản một tệp khối 12.
- `tests/e2e.js`, `.github/workflows/`: kiểm thử trình duyệt và quy trình kiểm tra/xuất bản.
- `docs/`: tài liệu kiểm kê, tích hợp ngân hàng và cấu hình thử nghiệm Supabase.
- `supabase/`: migration và mã chức năng máy chủ cho phần tài khoản.
- `Tin12_MotFile.html`: bản gộp của khối 12.

## Cập nhật nội dung và dựng dữ liệu

Sửa học liệu trong `nguon/`, giữ nguyên cấu trúc JSON/Markdown mà bộ dựng đang sử dụng. Với Python 3, chạy từ thư mục gốc:

```sh
python scripts/build_all_grades.py nguon
python scripts/build_single.py
npm install --no-save playwright pyodide@0.26.4 sql.js@1.11.0 @electric-sql/pglite@0.3.14
node scripts/build_lab_runtime.cjs
bash scripts/package_pages.sh _site
```

Lệnh thứ nhất dựng dữ liệu ba khối; lệnh thứ hai tạo lại `Tin12_MotFile.html`. Quy trình GitHub Actions trên commit `8da565d63e90e23f9e75019ac3b5f8c66fcf806d` đã chạy hai lệnh này thành công.

## Kiểm thử

Trong môi trường có Node.js, Playwright và Chromium, quy trình CI kiểm tra catalog 34/31/28 bài, dựng ba khối và bản một tệp, sau đó chạy:

```sh
node tests/e2e.js http
node tests/e2e.js file Tin12_MotFile.html
```

Kiểm thử HTTP bao gồm chọn khối, mở bài, số câu, luyện tập, chấm điểm, tiến độ, sao lưu/khôi phục, giao diện responsive, lỗi JavaScript và hoạt động khi ngắt mạng. Bản một tệp hiện chỉ kiểm thử khối 12. Trong môi trường biên soạn tài liệu lần này, không chạy được lệnh build cục bộ vì thiếu Python; thư mục làm việc cũng thiếu `tests/e2e.js`. Kết quả CI gần nhất được ghi trong [báo cáo nghiệm thu](BAO_CAO_NGHIEM_THU.md).

## Giao diện

Nhánh đề xuất thống nhất tên thương hiệu, thêm lối tiếp tục bài gần nhất từ tiến độ cũ, thay glyph điều hướng bằng SVG, cải thiện tương phản, vùng thao tác và trạng thái tải/lỗi. Chi tiết thẩm định và giới hạn bằng chứng xem [phân tích giao diện](docs/ui/PHAN_TICH_GIAO_DIEN.md), [thiết kế](docs/ui/THIET_KE_GIAO_DIEN.md) và [báo cáo triển khai](docs/ui/BAO_CAO_THIET_KE_LAI.md). Chưa đính kèm ảnh trước/sau do không có khả năng xuất ảnh trình duyệt vào repository trong môi trường làm việc.

## Tình trạng và hạn chế đã xác minh

- Có đủ catalog 34 bài khối 10, 31 bài khối 11 và 28 bài khối 12; ngân hàng nhánh giai đoạn 1 có 2.746 câu luyện tập.
- 14/34 bài khối 10 đang được catalog xếp vào “Chủ đề chưa phân loại”.
- Trên nhánh giao diện này, nhãn chế độ ôn theo học kỳ lấy khoảng bài từ catalog của khối hiện chọn: khối 10 (1–17/18–34), khối 11 (1–16/17–31), khối 12 (1–14/15–28).
- Repository có cấu hình Supabase và mã xác thực/đồng bộ. Cần quyết định rõ phạm vi vận hành ngoại tuyến và trực tuyến trước khi giới thiệu tính năng “không tài khoản, không server”.
- Thư mục `data/lesons/` cũ vẫn còn bên cạnh `data/lessons/`; chưa xóa vì cần rà soát tham chiếu trước.
- Chưa có `LICENSE`; nguồn sử dụng lại và quyền phân phối của hình ảnh (`assets/images/`) chưa có ghi chú rõ trong repository. Cần chủ sản phẩm xác nhận trước khi phát hành rộng rãi.
- Chưa thẩm định chuyên môn thủ công toàn bộ 93 bài trong đợt cập nhật tài liệu này.

## Nguồn nội dung và bản quyền

Kho khối 10 và 11 ghi nhận học liệu được chuyển đổi từ KHBD Word do giáo viên cung cấp; báo cáo ngân hàng cho biết câu hỏi được biên soạn từ mục tiêu/chủ đề KHBD, không chép nguyên văn. Tài liệu khối 12 xác định đối chiếu SGK Tin học 12 định hướng ICT, bộ Kết nối tri thức với cuộc sống. Repository chưa có tuyên bố giấy phép, giấy phép phân phối cho hình ảnh hoặc hướng dẫn trích dẫn thống nhất; thông tin này cần được chủ sản phẩm và đơn vị sở hữu quyền xác nhận. Chưa thêm `LICENSE`.

## Tác giả và đơn vị

Tổ Toán–Tin, trường THCS & THPT Phạm Kiệt.

**Cập nhật ngày 08/11/2026.**


### Giao bài theo lớp (giai đoạn 4 – chưa triển khai)

Sau khi staging áp dụng migration `202612270001_class_assignments.sql` và quản trị viên cấu hình lớp theo PPCT, giáo viên có nút **Giao bài**, học sinh có nút **Bài được giao** trên trang học. Xác nhận hoàn thành là tự báo cáo, không phải điểm kiểm tra. Tất cả bài giao và báo cáo chỉ tải khi trực tuyến. Xem [luồng nghiệp vụ và checklist staging](docs/audit/PHASE4_ASSIGNMENTS.md). Không chạy migration trên production trước khi nghiệm thu.

Công cụ nội bộ [thẩm định đúng/sai và tự luận](docs/tools/review-non-mcq.html) hỗ trợ 84 câu nháp, yêu cầu ghi rõ yêu cầu cần đạt, mức độ từng ý và rubric tự luận. Không phát hành tự động; xem [quy trình](docs/audit/MCQ_REVIEW_WORKFLOW.md).

Kiểm thử [Supabase cô lập](docs/audit/SUPABASE_ISOLATED_INTEGRATION.md) chạy 7 kịch bản trên Auth/PostgREST/Postgres local của GitHub Actions, không sử dụng project hoặc khóa production. Kết quả chỉ được công nhận sau khi workflow tương ứng hoàn tất.
