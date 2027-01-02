# BÀI 17: CÁC MỨC ƯU TIÊN CỦA BỘ CHỌN

## I. MỤC TIÊU BÀI HỌC
- **Về kiến thức:** Nắm vững bộ chọn Lớp giả (Pseudo-class), Phần tử giả (Pseudo-element), thứ tự ưu tiên khi áp dụng CSS và quy tắc tính trọng số điểm số (Specificity).
- **Về kỹ năng:** Sử dụng thành thạo các lớp giả `:hover`, `:active`, `:focus`, `:first-child`, các phần tử giả `::before`, `::after`, `::first-letter` và tính toán chính xác trọng số bộ chọn để giải quyết xung đột CSS.
- **Về thái độ:** Cẩn thận trong việc đặt tên và tổ chức bộ chọn, hạn chế lạm dụng `!important`.

---

## II. KIẾN THỨC TRỌNG TÂM
1. **Lớp giả (Pseudo-class) và Phần tử giả (Pseudo-element):**
   - *Pseudo-class (Lớp giả):* Chỉ các trạng thái đặc biệt của phần tử HTML. Cú pháp dùng **một dấu hai chấm `:`**.
     + Một số lớp giả thông dụng: `:hover` (khi di chuột qua), `:active` (khi nhấp chuột), `:focus` (khi ô nhập được chọn), `:link` (liên kết chưa truy cập), `:visited` (liên kết đã truy cập), `:first-child` (phần tử con đầu tiên), `:last-child` (phần tử con cuối cùng).
   - *Pseudo-element (Phần tử giả):* Chỉ một thành phần ảo bên trong phần tử. Cú pháp chuẩn CSS3 dùng **hai dấu hai chấm `::`**.
     + Một số phần tử giả: `::before` (chèn nội dung ảo vào trước), `::after` (chèn nội dung ảo vào sau), `::first-letter` (ký tự đầu tiên), `::first-line` (dòng đầu tiên).
2. **Các mức độ ưu tiên khi áp dụng CSS (xét điều kiện khớp trước; các mục sau không phải mọi bậc ưu tiên độc lập):**
   1. Từ khóa `!important` đánh dấu khai báo quan trọng. Nguồn và cascade layer, animation/transition có quy tắc riêng; không tuyệt đối cao nhất.
   2. Inline CSS (Viết trực tiếp trong thuộc tính `style="..."` của thẻ HTML) thường ưu tiên hơn quy tắc tác giả thông thường khác.
   3. Media Query (`@media`): điều kiện quyết định quy tắc có được xét hay không; quy tắc khớp dùng cascade như bình thường, không tự tăng specificity.
   4. **Trọng số bộ chọn (Specificity Weight):** Chỉ so sánh specificity giữa các khai báo cạnh tranh còn lại sau khi xét nguồn, độ quan trọng và tầng cascade.
   5. **Nguyên tắc thứ tự viết sau (Rule Order):** Nếu các tiêu chí cascade trước đó (kể cả specificity và độ gần scope nếu có) bằng nhau, khai báo xuất hiện sau thắng.
   6. Tính kế thừa từ phần tử cha (Inheritance) áp dụng khi không có giá trị được chọn và thuộc tính có tính kế thừa, hoặc được yêu cầu kế thừa.
   7. Giá trị ban đầu và định dạng mặc định trình duyệt là các khái niệm khác; không phải một bậc điểm specificity.
3. **Cách tính điểm Trọng số Bộ chọn (Specificity Calculation): so sánh bộ ba (ID, lớp/thuộc tính/lớp giả, tên thẻ/phần tử giả) từ trái sang phải. Cách 100–10–1 chỉ là minh họa khi số lượng mỗi cột nhỏ, không cộng điểm thập phân trong mọi trường hợp.**
   - Mỗi bộ chọn ID (`#id`): **100 điểm**.
   - Mỗi bộ chọn Class (`.class`), Pseudo-class (`:hover`), Bộ chọn thuộc tính (`[type="text"]`): **10 điểm**.
   - Mỗi bộ chọn Tên thẻ/Element (`p`, `h1`), Pseudo-element (`::before`): **1 điểm**.
   - Bộ chọn đại diện `*`: **0 điểm**.

---

## III. GIẢI THÍCH KHÁI NIỆM CHI TIẾT
- **Ví dụ tính Trọng số (Specificity):**
  - Bộ chọn `p` $
ightarrow 1$ Element = **1 điểm**.
  - Bộ chọn `p.noibat` $
ightarrow 1$ Element + 1 Class = $1 + 10 = \mathbf{11	ext{ điểm}}$.
  - Bộ chọn `#main_menu li.active a:hover` $
ightarrow 1$ ID + 1 Class + 1 Pseudo-class + 2 Elements = $100 + 10 + 10 + 1 + 1 = \mathbf{122	ext{ điểm}}$.
  - Trong các khai báo cùng nguồn, độ quan trọng và tầng, so sánh bộ ba specificity theo từng cột từ trái sang phải; không dùng tổng điểm thập phân để vượt cột.

---

## IV. VÍ DỤ MINH HỌA THỰC TẾ
```css
/* Pseudo-class: Đổi màu liên kết khi rê chuột */
a:hover {
  color: yellow;
  text-decoration: underline;
}

/* Pseudo-element: Thêm biểu tượng trước mỗi đoạn văn */
p::before {
  content: "• ";
  color: red;
  font-weight: bold;
}

/* Trọng số: #header p (101 điểm) sẽ đè p.text (11 điểm) */
#header p { color: red; }
p.text { color: blue; }
```

---

## V. QUY TRÌNH THỰC HÀNH / THAO TÁC KỸ THUẬT
*Tạo hiệu ứng chữ Drop-Cap (chữ cái đầu tiên phóng to) bằng Pseudo-element:*
1. **Bước 1:** Trong tệp HTML, tạo đoạn văn `<p class="doan_van">Ngày xưa có một...</p>`.
2. **Bước 2:** Trong tệp CSS, dùng phần tử giả chọn ký tự đầu:
   ```css
   p.doan_van::first-letter {
     font-size: 200%;
     font-weight: bold;
     color: #008CBA;
     float: left;
     margin-right: 5px;
   }
   ```
3. **Bước 3:** Quan sát chữ cái đầu tiên "N" tự động phóng to đẹp mắt trên trình duyệt.

---

## VI. THUẬT NGỮ CHUYÊN NGÀNH (GLOSSARY)
| Thuật ngữ | Tiếng Anh | Ý nghĩa |
| :--- | :--- | :--- |
| Pseudo-class | Pseudo-class (`:hover`) | Lớp giả chỉ trạng thái đặc biệt của phần tử |
| Pseudo-element | Pseudo-element (`::before`) | Phần tử giả định dạng thành phần nhỏ bên trong |
| Specificity | Specificity Weight | Trọng số ưu tiên của bộ chọn CSS |
| Rule Order | Rule Order | Nguyên tắc ưu tiên mẫu định dạng viết sau cùng |

---

## VII. NỘI DUNG CỐT LÕI CẦN GHI NHỚ
1. Pseudo-class dùng `:` (trạng thái động); Pseudo-element dùng `::` (thành phần ảo).
2. Minh họa trọng số điểm: ID = 100, Class/Pseudo-class = 10, Element = 1; thực tế dùng bộ ba và so sánh từ trái sang phải.
3. Khi các tiêu chí cascade trước đó bằng nhau (gồm specificity), quy tắc xuất hiện sau được chọn.

