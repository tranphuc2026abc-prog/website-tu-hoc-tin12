"""Targeted, evidence-based corrections for known Grade 12 web misconceptions.

These are not a comprehensive review. Applying to legacy merged blocks prevents
the older (incorrect) text reappearing after subsequent builds.
"""
CORRECTIONS={
'ICT12_B12':[
 ('mã hóa ký tự dạng dấu chấm/sao','che ký tự hiển thị bằng dấu chấm/sao; không tự mã hóa dữ liệu'),
],
'ICT12_B14':[
 ('mặc định tương đương `2em`','giá trị ban đầu là `normal`, không cố định 2em'),
 ('Mẫu CSS áp dụng cho phần tử cha (ví dụ `<body>`) sẽ tự động kế thừa xuống các phần tử con, cháu (`<h1>`, `<p>`) trừ các thuộc tính không kế thừa.','Một số thuộc tính có tính kế thừa (ví dụ màu chữ, phông chữ) truyền từ phần tử cha khi phần tử con không có giá trị mới; nhiều thuộc tính khác như margin và border không tự kế thừa.'),
 ('Áp dụng cho mọi phần tử chưa có định dạng riêng, có **mức ưu tiên thấp nhất**.','Khớp mọi phần tử trong phạm vi của bộ chọn; bản thân `*` có trọng số specificity bằng 0.'),
 ('Đặt ngay sau giá trị thuộc tính để gán **mức ưu tiên cao nhất tuyệt đối**, bỏ qua mọi thứ tự viết sau.','Đặt sau giá trị để đánh dấu khai báo quan trọng; ưu tiên hơn khai báo thường cùng nguồn, nhưng vẫn chịu quy tắc cascade (nguồn, tầng, specificity và thứ tự).'),
 ('Kích thước tính tương đối so với cỡ chữ của phần tử cha trực tiếp chứa nó.','Với font-size, tính theo cỡ chữ kế thừa từ cha; với nhiều thuộc tính độ dài khác, tính theo cỡ chữ đã tính của chính phần tử.'),
 ('Thứ tự ưu tiên áp dụng: CSS nội tuyến > CSS trong > CSS ngoài > Mặc định trình duyệt.','CSS trong và CSS ngoài cùng nguồn tác giả, không có thứ bậc cố định; xét cascade, specificity và thứ tự. Khai báo inline thông thường thường thắng khai báo tác giả thông thường khác; !important và các nguồn/tầng có quy tắc riêng.'),
 ('Ưu tiên tuyệt đối màu đỏ','Khai báo quan trọng cho màu đỏ trong ví dụ'),
 ('Từ khóa đánh dấu thuộc tính ưu tiên cao nhất','Từ khóa đánh dấu khai báo quan trọng trong cascade'),
 ('Ký hiệu `*` có mức ưu tiên thấp nhất; từ khóa `!important` có mức ưu tiên cao nhất.','Ký hiệu `*` có specificity bằng 0; `!important` đánh dấu khai báo quan trọng, không phải ưu tiên tuyệt đối trong mọi trường hợp.'),
],
'ICT12_B16':[
 ('Nhúng nằm trên cùng dòng với văn bản, chỉ chiếm độ rộng vừa đủ chứa nội dung (ví dụ `<span>`, `<a>`, `<b>`, `<i>`, `<img>`). Không thiết lập được `width` và `height`.','Nằm trong luồng nội tuyến (ví dụ `<span>`, `<a>`, `<b>`, `<i>`). Với phần tử nội tuyến không thay thế, width/height không xác định kích thước hộp như khối. Phần tử thay thế nội tuyến như `<img>` vẫn có thể đặt width/height.'),
 ('Khối Inline chỉ chiếm vừa đủ chữ.','Phần tử nội tuyến thường đi theo luồng dòng chữ; phần tử thay thế như ảnh vẫn có chiều rộng/cao riêng.'),
],
'ICT12_B17':[
 ('Các mức độ ưu tiên khi áp dụng CSS (Thứ tự giảm dần):','Các mức độ ưu tiên khi áp dụng CSS (xét điều kiện khớp trước; các mục sau không phải mọi bậc ưu tiên độc lập):'),
 ('Từ khóa `!important` (Ưu tiên cao nhất tuyệt đối).','Từ khóa `!important` đánh dấu khai báo quan trọng. Nguồn và cascade layer, animation/transition có quy tắc riêng; không tuyệt đối cao nhất.'),
 ('Inline CSS (Viết trực tiếp trong thuộc tính `style="..."` của thẻ HTML).','Inline CSS (Viết trực tiếp trong thuộc tính `style="..."` của thẻ HTML) thường ưu tiên hơn quy tắc tác giả thông thường khác.'),
 ('Media Query (`@media` phụ thuộc kích thước màn hình thiết bị).','Media Query (`@media`): điều kiện quyết định quy tắc có được xét hay không; quy tắc khớp dùng cascade như bình thường, không tự tăng specificity.'),
 ('Mẫu nào có tổng điểm trọng số lớn hơn sẽ được ưu tiên.','Chỉ so sánh specificity giữa các khai báo cạnh tranh còn lại sau khi xét nguồn, độ quan trọng và tầng cascade.'),
 ('Nếu cùng trọng số, mẫu định dạng viết sau cùng trong mã nguồn sẽ đè lên mẫu viết trước.','Nếu các tiêu chí cascade trước đó (kể cả specificity và độ gần scope nếu có) bằng nhau, khai báo xuất hiện sau thắng.'),
 ('Tính kế thừa từ phần tử cha (Inheritance).','Tính kế thừa từ phần tử cha (Inheritance) áp dụng khi không có giá trị được chọn và thuộc tính có tính kế thừa, hoặc được yêu cầu kế thừa.'),
 ('Mặc định của trình duyệt (Thấp nhất).','Giá trị ban đầu và định dạng mặc định trình duyệt là các khái niệm khác; không phải một bậc điểm specificity.'),
 ('Cách tính điểm Trọng số Bộ chọn (Specificity Calculation):','Cách tính điểm Trọng số Bộ chọn (Specificity Calculation): so sánh bộ ba (ID, lớp/thuộc tính/lớp giả, tên thẻ/phần tử giả) từ trái sang phải. Cách 100–10–1 chỉ là minh họa khi số lượng mỗi cột nhỏ, không cộng điểm thập phân trong mọi trường hợp.'),
 ('Mẫu nào có tổng điểm lớn hơn sẽ chiến thắng và được áp dụng định dạng.','Trong các khai báo cùng nguồn, độ quan trọng và tầng, so sánh bộ ba specificity theo từng cột từ trái sang phải; không dùng tổng điểm thập phân để vượt cột.'),
 ('Trọng số điểm: ID = 100, Class/Pseudo-class = 10, Element = 1.','Minh họa trọng số điểm: ID = 100, Class/Pseudo-class = 10, Element = 1; thực tế dùng bộ ba và so sánh từ trái sang phải.'),
 ('Khi trọng số bằng nhau, quy tắc viết sau trong tệp CSS sẽ đè lên quy tắc viết trước.','Khi các tiêu chí cascade trước đó bằng nhau (gồm specificity), quy tắc xuất hiện sau được chọn.'),
]}
def correct_text(lid,text):
    for before,after in CORRECTIONS.get(lid,[]):
        # Some improved phrases contain the old source as a prefix. Avoid
        # growing an appended explanation on every rebuild.
        if before in after:
            token='\u0000CORRECTION\u0000'
            text=text.replace(after,token).replace(before,after).replace(token,after)
        else:text=text.replace(before,after)
    return text
def correct_tree(lid,obj):
    if isinstance(obj,str):return correct_text(lid,obj)
    if isinstance(obj,list):return [correct_tree(lid,x) for x in obj]
    if isinstance(obj,dict):return {k:correct_tree(lid,v) for k,v in obj.items()}
    return obj
