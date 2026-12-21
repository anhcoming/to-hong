# Kế hoạch SEO tháng 12/2026 — Cưới Nha

Lập ngày 02/12/2026. Tệp này vừa là kế hoạch, vừa là **đề bài cho phiên làm việc tiếp theo**: mở phiên mới trên máy không bị chặn mạng, bảo Claude "đọc `docs/ke-hoach-seo.md` và làm phần *Việc cần làm*".

Đã gộp về nhánh `claude/great-einstein-5ihy9d` (bản v1.87) ngày 02/12/2026. Cả 14 bài đã viết xong, có ảnh; chưa push, chưa lên Vercel.

---

## 1. Đã xong

| Việc | Ở đâu |
|---|---|
| 6 trang phong cách mẫu `/mau-thiep/<phong-cach>` (tiêu đề, mô tả, đoạn giới thiệu riêng) | `lib/seo.js`, `public/templates.html` |
| Thêm 6 trang đó vào sitemap | `public/sitemap.xml` |
| Blog `/blog`: bài Markdown, hẹn ngày đăng tự lên, có ảnh, `sitemap-blog.xml` | `lib/blog.js`, `content/blog/*.md` — thêm / sửa bài xong phải chạy `node tools/blog-index.js` (gói bài vào `lib/blog-data.js`, Vercel chỉ đọc file này) |
| Công cụ chụp ảnh minh hoạ từ thiệp mẫu | `tools/blog-images.js` → `public/blog/` |
| Kiểm thử | `test/seo.js`, `test/blog.js` (đã nằm trong `npm test`) |
| 3 bài đầu | xem bảng dưới |

Cách viết bài, chèn ảnh, hẹn ngày: xem mục **Blog** trong `README.md`.

## 2. Lịch đăng: 3 bài mỗi tuần (thứ Hai, Tư, Sáu)

| Ngày | Tên tệp (`content/blog/…​.md`) | Bài | Nút cuối bài dẫn về | Trạng thái |
|---|---|---|---|---|
| 02/12 | `cach-gui-thiep-cuoi-qua-zalo` | Cách gửi thiệp cưới qua Zalo | `/mau-thiep` | ✅ đã viết |
| 05/12 | `loi-moi-dam-cuoi-hay` | 25 mẫu lời mời đám cưới | `/mau-thiep` | ✅ đã viết |
| 02/12 (dời từ 07/12) | `ngay-cuoi-dep-thang-1-2027` | Ngày cưới đẹp tháng 1/2027 | `/mau-thiep` | ✅ đã viết |
| 09/12 | `man-hinh-led-dam-cuoi` | Màn hình LED đám cưới | `/man-hinh-led-dam-cuoi` | ✅ đã viết |
| 11/12 | `trap-an-hoi-gom-nhung-gi` | Tráp ăn hỏi gồm những gì? Số tráp Bắc, Trung, Nam | `/so-tay-cuoi` | ✅ đã viết |
| 14/12 | `le-den-la-gi-bao-nhieu-tien` | Lễ đen là gì, bao nhiêu tiền, chia mấy phong bì | `/so-tay-cuoi` | ✅ đã viết |
| 16/12 | `ngay-cuoi-dep-thang-2-2027` | Ngày cưới đẹp tháng 2/2027 (quanh Tết Đinh Mùi) | `/mau-thiep` | ✅ đã viết |
| 18/12 | `le-dam-ngo-chuan-bi-gi` | Lễ dạm ngõ: chuẩn bị gì, nói gì | `/video-dam-ngo` | ✅ đã viết |
| 21/12 | `di-dam-cuoi-bao-nhieu-tien` | Đi đám cưới mừng bao nhiêu tiền là hợp lý | `/mau-thiep` | ✅ đã viết |
| 23/12 | `checklist-chuan-bi-dam-cuoi` | Checklist chuẩn bị đám cưới 6 tháng, 3 tháng, 1 tháng | `/so-tay-cuoi` | ✅ đã viết |
| 25/12 | `ngay-cuoi-dep-thang-3-2027` | Ngày cưới đẹp tháng 3/2027 | `/mau-thiep` | ✅ đã viết |
| 28/12 | `thu-tuc-cuoi-hoi-tu-a-den-z` | Thủ tục cưới hỏi đầy đủ từ A–Z | `/so-tay-cuoi` | ✅ đã viết |
| 30/12 | `du-tru-chi-phi-dam-cuoi` | Dự trù chi phí đám cưới: các khoản cần tính | `/so-tay-cuoi` | ✅ đã viết |
| 01/01 | `slide-anh-cuoi-chieu-tiec` | Slide ảnh cưới chiếu tiệc: chọn ảnh, độ dài, nhạc | `/slide-cuoi` | ✅ đã viết |

Sau tháng đầu: giảm về 1–2 bài mỗi tuần, chọn chủ đề theo số liệu Search Console.

## 3. Việc cần làm (phiên tiếp theo)

### 3.1 Viết 11 bài còn lại — đã xong 02/12/2026 (giữ lại làm quy ước cho bài sau)

Yêu cầu mỗi bài:
- 800–1.500 chữ, trả lời trọn vẹn câu hỏi người đọc đang tìm, giọng thân thiện như 3 bài đã có.
- `title` ≤ 70 ký tự, `description` 60–170 ký tự, `date` đúng bảng trên, `cta` đúng cột "dẫn về".
- Có tiêu đề `##`, danh sách, và **ít nhất 2 ảnh** có mô tả (alt) + chú thích.
- Trong bài có 1–2 link sang bài blog khác hoặc trang sản phẩm liên quan (chỉ link tới bài có ngày đăng sớm hơn hoặc bằng).
- Số liệu phong tục, tiền bạc: ghi là "thường gặp", "tham khảo", nêu khác biệt vùng miền; không khẳng định tuyệt đối.
- Xong thì chạy `node test/blog.js` (kiểm tra độ dài tiêu đề, ảnh, link hỏng) rồi `npm test`.

Ghi chú nội dung từng nhóm:

**Tráp ăn hỏi** — số tráp miền Bắc lẻ (3, 5, 7, 9, 11), lễ vật trong tráp số chẵn; miền Nam số chẵn (6, 8, 10); miền Trung thường gọn hơn. Tráp thường gặp: trầu cau, chè (trà), rượu thuốc, bánh cốm, bánh phu thê, mứt hạt sen, hoa quả, xôi gà, lợn sữa quay. Nói thêm: đội bê tráp, trả lễ / lại quả.

**Lễ đen** — là tiền nạp tài (tiền dẫn cưới) nhà trai đặt trong phong bì trao nhà gái ở lễ ăn hỏi. Nội dung: ý nghĩa, số phong bì và cách chia (miền Bắc thường 3 phong bì: nội, ngoại, bàn thờ gia tiên nhà gái), mức tiền thường gặp và việc hai nhà thống nhất trước, khác biệt Bắc / Trung / Nam, ai trao, trao lúc nào. Đây là chủ đề người dùng nhắc trực tiếp ("đi lễ đen bao nhiêu").

**Ngày cưới đẹp tháng 1, 2, 3/2027** — tính bằng `lib/lunar.js` (`solarToLunar`, `canChiDay`), không tự bịa:
- Ngày hoàng đạo theo tháng âm và địa chi của ngày. Thanh Long khởi tại: tháng 1 & 7 → Tý; 2 & 8 → Dần; 3 & 9 → Thìn; 4 & 10 → Ngọ; 5 & 11 → Thân; 6 & 12 → Tuất. Từ chi khởi đếm thuận 12 thần: Thanh Long, Minh Đường, Thiên Hình, Chu Tước, Kim Quỹ, Kim Đường, Bạch Hổ, Ngọc Đường, Thiên Lao, Huyền Vũ, Tư Mệnh, Câu Trần. Hoàng đạo là Thanh Long, Minh Đường, Kim Quỹ, Kim Đường, Ngọc Đường, Tư Mệnh.
- Loại ngày Tam nương (mùng 3, 7, 13, 18, 22, 27 âm) và Nguyệt kỵ (mùng 5, 14, 23 âm).
- Nên viết một công cụ nhỏ `tools/ngay-cuoi.js <năm> <tháng>` in ra danh sách (ngày dương, thứ, ngày âm, can chi, tên thần) để dùng lại cho các tháng sau; đánh dấu ngày rơi vào thứ Bảy, Chủ nhật.
- Trong bài **ghi rõ cách tính** và câu: đây là tham khảo theo lịch vạn niên, chưa xét tuổi cô dâu chú rể; nên hỏi thêm người lớn hoặc thầy xem.
- Tết Đinh Mùi là 06/02/2027: bài tháng 2 nói rõ ngày nào trước Tết, ngày nào sau Tết.
- Ảnh: `public/blog/thiep-lich-am.jpg` (lịch tháng có khoanh ngày cưới, đã chụp sẵn).

**Đi đám cưới bao nhiêu tiền** — người đọc là khách mời. Chia theo quan hệ (đồng nghiệp, bạn thân, họ hàng), nơi tổ chức (quê, thành phố, khách sạn), đi một mình hay đi cả nhà; không đi được thì gửi thế nào. Nhắc mừng cưới qua mã QR trên thiệp.

**Checklist, thủ tục A–Z, chi phí** — dẫn về Sổ tay cưới (`/so-tay-cuoi`). Chụp thêm ảnh trang sổ tay bằng `tools/blog-images.js`.

**Lễ dạm ngõ, slide ảnh cưới** — ảnh có sẵn: `public/demo/vposter-*.jpg`.

### 3.2 Ảnh cho bài

Thứ tự ưu tiên:
1. **Ảnh chụp từ sản phẩm**: thêm dòng vào `SHOTS` trong `tools/blog-images.js`, chạy `node server.js` rồi `node tools/blog-images.js` → `public/blog/`.
2. **Ảnh có sẵn**: `public/demo/lposter-*.jpg` (màn LED), `vposter-*.jpg` (slide, dạm ngõ), `cover-*.jpg` (bìa thiệp).
3. **Ảnh cưới đẹp từ kho ảnh miễn phí bản quyền** (Unsplash, Pexels; lọc "Free"): áo dài đỏ, bê tráp, rót trà, phong bao, sảnh tiệc.

**Không lấy ảnh trực tiếp từ kết quả Google Hình ảnh**: phần lớn thuộc bản quyền studio, báo, cửa hàng tráp; đăng lên web bán hàng có thể bị khiếu nại.

Ngày 02/12/2026 đã đổi toàn bộ ảnh minh hoạ sang ảnh Unsplash (17 ảnh trong `public/blog/`; ảnh Wikimedia Commons thử trước đó bị chê xấu nên đã bỏ). Tên tệp, link gốc, tài khoản tác giả ghi ở `public/blog/NGUON-ANH.md`.

Quy tắc khi dùng ảnh ngoài:
- Lưu vào `public/blog/`, nén JPEG, rộng 1200px.
- Cuối chú thích ghi `Ảnh: <tài khoản> / Unsplash` và thêm một dòng vào `NGUON-ANH.md`.
- Ảnh chụp người thật: chỉ dùng ảnh toàn cảnh hoặc cận chi tiết (tay, lễ vật); không dùng ảnh cận mặt, không để lộ tên cô dâu chú rể trên phông.
- Ảnh tự chụp hoặc được chủ ảnh cho phép thì đặt vào `public/blog/` là dùng được.

### 3.3 Sau khi viết xong

1. `npm test` qua hết → commit, push lên nhánh.
2. Gộp nhánh vào `main` để Vercel cập nhật (tạo pull request nếu cần).
3. Cập nhật cột "Trạng thái" trong bảng ở mục 2.

## 4. Việc của chủ web (không cần code)

**Tuần 1 (02–08/12)**
- Đưa bản mới lên Vercel; mở thử `https://cuoinha.com/blog` và `https://cuoinha.com/sitemap-blog.xml`.
- Search Console → **Sơ đồ trang web**: gửi lại `sitemap.xml`, gửi thêm `sitemap-blog.xml`.
- Search Console → **Kiểm tra URL** → *Yêu cầu lập chỉ mục* cho: `/blog`, 6 trang `/mau-thiep/<phong-cach>`, `/man-hinh-led-dam-cuoi`, `/slide-cuoi`.
- Search Console → **Lập chỉ mục → Trang**: xem "Lý do trang không được lập chỉ mục" của 14 trang chưa lập chỉ mục. Thiệp riêng `/t/…`, trang `/demo/…`, trang đăng nhập bị loại là đúng chủ đích; trang sản phẩm công khai bị loại thì cần sửa.

**Tuần 2–3 (09–22/12)**
- Mỗi bài lên: đăng lại trên fanpage và TikTok của Cưới Nha kèm link bài.
- Chia sẻ bài tráp ăn hỏi, lễ đen, tiền mừng vào 2–3 hội nhóm cưới trên Facebook (nhóm cho phép; viết như chia sẻ kinh nghiệm).
- Xin liên kết: đối tác studio, tiệm in thiệp gắn link `cuoinha.com` trên fanpage / web của họ.

**Tuần 4 (23/12–02/01)**
- Chụp Search Console (Hiệu suất + Lập chỉ mục), xem từ khoá và bài nào có lượt hiển thị → lập kế hoạch tháng 1.

## 5. Mốc đánh giá sau 1 tháng

| Chỉ số (Search Console) | 02/12/2026 | Kỳ vọng 02/01/2027 |
|---|---|---|
| Trang được lập chỉ mục | 10 | 25–30 |
| Lượt hiển thị | rất thấp | tăng rõ, nhất là bài ngày cưới, tráp, lễ đen |
| Lượt nhấp | 4 lượt / 3 tuần | tăng nhẹ |

SEO cần 3–6 tháng mới thấy rõ; tháng đầu chủ yếu để Google đọc hết các trang. Nếu sau 2–3 tháng lượt hiển thị không tăng thì xem lại chủ đề bài, không phải viết thêm cho nhiều. Liên kết từ web khác trỏ về cuoinha.com là thứ web đang thiếu nhất.

## 6. Từ khoá ưu tiên

| Ưu tiên | Từ khoá | Trang |
|---|---|---|
| Cao | màn hình led đám cưới, slide ảnh cưới, màn hình dạm ngõ | trang LED, slide, dạm ngõ + bài blog |
| Cao | thiệp cưới gửi zalo, thiệp cưới có tên khách mời | trang chủ + bài blog |
| Cao | tráp ăn hỏi, lễ đen, lễ dạm ngõ, ngày cưới đẹp tháng … | bài blog |
| Vừa | mẫu thiệp cưới truyền thống / tối giản / hoa lá / sang trọng | 6 trang phong cách |
| Vừa | lời mời đám cưới, đi đám cưới bao nhiêu tiền, checklist đám cưới | bài blog |
| Sau 6 tháng | thiệp cưới online, tạo thiệp cưới online | trang chủ |

Lượng tìm kiếm thật chưa kiểm tra được: đối chiếu bằng Google Keyword Planner hoặc số liệu Search Console.
