# Kế hoạch rà lỗi toàn diện — Cưới Nha

Lập ngày 01/12/2026, dựa trên kiểm kê toàn bộ mã nguồn (64 đường dẫn API, 22 trang, 49 mẫu thiệp, trình sửa, LED, slide, video, sổ tay, quản trị).
Mục tiêu: mọi chức năng đều có phép thử tự động hoặc danh sách thử tay; mọi lỗi tìm ra đều được sửa và khoá lại bằng phép thử.

Ký hiệu: **[TĐ]** = thử tự động (máy chạy), **[TT]** = thử tay trên máy thật (anh làm theo danh sách em soạn), **[ĐM]** = đọc mã / rà soát.

---

## Phần 1 — Nguyên tắc làm việc

1. Mọi phép thử chạy trên **máy chủ thử riêng + bản sao dữ liệu riêng** (DATA_DIR riêng), không đụng `data/db.json` thật, không chạy chung với máy chủ của phiên khác.
2. Thanh toán thử bằng **webhook SePay giả** gửi vào máy chủ thử (khoá API thử), không chuyển tiền thật.
3. Mỗi lỗi: (a) viết phép thử tái hiện → (b) sửa → (c) phép thử qua → (d) chạy lại toàn bộ bộ quét. Không push khi còn lỗi đỏ.
4. Commit theo từng nhóm lỗi, báo cáo sau mỗi giai đoạn.
5. Lỗi trong danh sách Phần 3 hiện là **nghi ngờ từ đọc mã**, chưa xác minh. Mỗi lỗi phải được tái hiện trước khi sửa; lỗi không tái hiện được thì ghi "không phải lỗi" kèm lý do.

---

## Phần 2 — Bảng chức năng × trường hợp cần thử

### 2.1 Tài khoản & đăng nhập
| Chức năng | Trường hợp | Cách |
|---|---|---|
| Đăng nhập Google / Facebook | thành công; huỷ giữa chừng; state sai; tài khoản bị khoá; email trùng tài khoản email cũ (gộp); FB không có email | [TĐ] giả lập callback + [TT] thật |
| Đăng ký / đăng nhập email | bật/tắt theo cấu hình; mật khẩu < 6; email trùng; sai mật khẩu; tài khoản chỉ có Google | [TĐ] |
| Popup đăng nhập (login.js) | mở từ mọi link /dang-nhap; trình duyệt trong Zalo/FB hiện cảnh báo; `next` quay đúng trang | [TĐ] + [TT] Zalo/FB |
| Đăng xuất | trên máy tính, trên thanh dưới điện thoại; lỗi mạng khi đăng xuất | [TĐ] |
| Gộp thiệp nháp khách vào tài khoản | tài khoản chưa có thiệp; có thiệp chưa phát hành; đã phát hành; đã thanh toán; nháp từ /tao-led; `next` trỏ /sua, /sua-led, /sua-video, /thiep-cua-toi?thiep= | [TĐ] — đặc biệt các nhánh **làm mất nháp không báo** |
| Giới hạn số lần | đăng nhập 20/15 phút, đăng ký 10/giờ, đúng thông báo | [TĐ] |

### 2.2 Trang công khai
| Trang | Trường hợp | Cách |
|---|---|---|
| Trang chủ | thanh giá; menu; nền tối; slider mẫu; thẻ video báo hỷ / slide / LED mở đúng xem thử; câu hỏi thường gặp; kéo thả ảnh vào hero (0 ảnh, 12 ảnh, HEIC, ảnh hỏng) → /goi-y | [TĐ] |
| Mẫu thiệp /mau-thiep | lọc phong cách; xoá từng bộ lọc; URL `?phong-cach=`, `?q=`, `?chon=1`; xem thử; đổi bảng màu; "Thử ngay" mở tab mới; meta lỗi → hiện lỗi thay vì khung xám mãi | [TĐ] |
| Xem thử (tplView) | điện thoại toàn màn, máy tính khung; Back đóng; Esc; LED gửi `led-close` | [TĐ] |
| Gợi ý từ ảnh /goi-y | ảnh từ hero, từ /video, chọn mới; 3 gợi ý; xoá ảnh; "Dùng thiệp này" khi chưa đăng nhập / đã có thiệp / thiệp đã thanh toán; chặn popup | [TĐ] |
| Landing LED / slide / dạm ngõ / sổ tay | mỗi thẻ mở đúng mẫu; nút dùng mẫu đúng đường dẫn; giá lấy từ meta | [TĐ] |
| Trang pháp lý | liên kết chéo; liên hệ thật/giả; link chết | [TĐ] |
| Thanh dưới điện thoại + "Sửa tiếp" | mỗi mục sáng đúng trang; cn-last: thiệp / LED / slide / video; thiệp đã xoá; tài khoản khác; /api/cards lỗi | [TĐ] |

### 2.3 Trình sửa thiệp (/sua/:id) — điện thoại và máy tính
| Nhóm | Trường hợp | Cách |
|---|---|---|
| Lưu | tự lưu 1,5s; Ctrl+S; lưu khi đang lưu; lưu lỗi mạng (thông báo, thử lại); rời trang khi chưa lưu / đang tải ảnh; xem trước theo bản nháp | [TĐ] |
| Mẫu & bảng màu | đổi mẫu giữ nguyên chữ / ảnh / nhạc; đổi bảng màu; hiệu ứng rơi (máy tính; **điện thoại chưa có lối vào**) | [TĐ] |
| Thông tin hai nhà | tên ≤40, tên đầy đủ, thứ bậc, bố mẹ + Ông/Bà/Cụ, địa chỉ; tên bị khoá sau thanh toán (mọi lối vào kể cả "Bắt đầu nhanh") | [TĐ] |
| Lễ & lịch trình | thêm/xoá/sắp xếp tối đa 6 lễ; lễ chính ★; giờ đón khách; ngày khác nhau; dán link Google Maps (ngắn, dài, toạ độ, link hỏng); đổi ngày cưới kéo theo ngày lễ (máy tính và điện thoại phải giống nhau) | [TĐ] |
| Lời mời, lời nhắn, câu chuyện | giới hạn ký tự; để trống; xuống dòng | [TĐ] |
| Ảnh bìa / ảnh lẻ | tải (dọc, ngang, xoay EXIF, HEIC, >6MB, ảnh hỏng); căn, phóng to; đổi ảnh; xoá + Hoàn tác; **đóng trang khi ảnh lẻ đang tải** | [TĐ] |
| Album | thêm nhiều ảnh; đủ 24; kéo đổi chỗ (chuột, giữ ngón tay); ‹ ›; xoá + Hoàn tác; tải dở rồi đổi chỗ | [TĐ] |
| Mừng cưới | ngân hàng, số TK, chủ TK (viết hoa); mã QR tự tải; tắt khối; QR khi chưa đăng nhập giữ lại sau đăng nhập | [TĐ] |
| Nhạc | chọn bài, nghe thử, điệp khúc tự tìm, đoạn đầu–cuối, tải MP3, tắt nhạc, mặc định; nghe thử không chồng tiếng thiệp | [TĐ] |
| Khối thêm | trang phục (≤5 màu), hỏi đáp (≤6), liên hệ (≥8 số); bật/tắt lịch, đếm ngược, album, xác nhận, lời chúc, mừng cưới — **trên điện thoại phải có lối vào** | [TĐ] |
| Ảnh chia sẻ & tiêu đề | ảnh tự tạo 1200×630; chọn ảnh riêng; tiêu đề/mô tả; không ghi đè bản lưu mới hơn | [TĐ] |
| Link thiệp | đổi slug (trùng, quá ngắn, chữ có dấu, từ cấm); link cũ chuyển hướng; tạm ẩn thiệp | [TĐ] |
| Sửa trực tiếp trên thiệp (nhãn ✎) | **mỗi ô dữ liệu trên mỗi mẫu**: bấm mở đúng trường; sửa xong thiệp đổi đúng chỗ; hai lễ trùng giờ/địa chỉ; tên ngắn ("An") không khớp nhầm; chữ mẫu viết cứng không gắn vào trường; nhãn không bị cắt / chồng nhau | [TĐ] |
| Chế độ khách chưa đăng nhập | sửa chữ, chọn ảnh (lưu tạm), tải lại trang giữ nháp; tải ảnh lên sau đăng nhập; lỗi giữa chừng không tải trùng | [TĐ] |
| Bắt đầu nhanh / sửa lễ / sửa nhiều lễ | bắt buộc tên + ngày; giờ tiệc đồng bộ giờ cưới; sắp xếp lại lễ không làm lệch ô đang mở | [TĐ] |

### 2.4 Phát hành, khách mời, gửi thiệp
| Chức năng | Trường hợp | Cách |
|---|---|---|
| Phát hành | thiếu tên/ngày; danh sách còn chữ mẫu/ảnh mẫu; thiệp bị chặn; tạm ẩn thiệp đã thanh toán | [TĐ] |
| Khách mời | thêm 1 / dán 3000 dòng / quá 3000; xoá; trạng thái đã mở / sẽ đến / không đến; link riêng chỉ chạy khi đã thanh toán; chép lời mời; chia sẻ | [TĐ] |
| Phản hồi | danh sách xác nhận; tải CSV (tên có dấu = - @ không bị chạy công thức); ẩn/hiện lời chúc | [TĐ] |
| Đồng sở hữu (sổ tay) | thành viên được sửa/xoá/đặt hàng thiệp nào — đúng quyền mong muốn | [TĐ] + quyết định của anh |

### 2.5 Thiệp khách xem (/t/:slug, /t/:slug/:mã)
Chạy cho **cả 49 mẫu** × bộ dữ liệu khó × cỡ màn hình.
| Nhóm | Trường hợp | Cách |
|---|---|---|
| Hiển thị | đúng & đủ dữ liệu, **không lọt chữ mẫu**; khối tắt biến mất; 1 lễ / 6 lễ; chữ dài; không ảnh / 24 ảnh; ảnh lệch tỉ lệ | [TĐ] |
| Màn mở thiệp | tên khách dài; cuộn được khi chữ tràn; giảm chuyển động | [TĐ] |
| Nhạc | không tự phát; bật khi mở thiệp; lặp đúng đoạn; nút tắt/bật | [TĐ] + [TT] iPhone (âm thanh) |
| Xác nhận tham dự | thiếu tên; có / không đến; số người; trả lời lại; link riêng ghi đúng khách; thiệp chưa phát hành / bị chặn; giới hạn 30/10 phút | [TĐ] |
| Lời chúc | gửi; gợi ý lời chúc (mẫu nhập); giới hạn; lời chúc bị ẩn không hiện | [TĐ] |
| Mừng cưới | QR đúng tài khoản; lưu mã QR; chép số TK; mở app ngân hàng (điện thoại); tắt khối mừng cưới **cả ở mẫu nhập** | [TĐ] + [TT] |
| Album / phóng to ảnh | mở, đóng; (cân nhắc thêm vuốt trước/sau, Esc) | [TĐ] |
| Bản đồ & lịch | chỉ đường đúng địa chỉ từng nhà/từng lễ; ghim toạ độ; "Lưu vào lịch" đúng giờ | [TĐ] |
| Đếm ngược & lịch tháng | trước ngày, trong ngày, sau ngày; không có giờ | [TĐ] |
| Bản xem thử | thiệp chưa thanh toán có dải "Bản xem thử", không có lời chào riêng | [TĐ] |
| Link cũ / mã khách sai / slug không có | chuyển hướng / 404 đúng | [TĐ] |
| Lượt xem | chủ thiệp không tính; khách tính 1 | [TĐ] |
| Mẫu nhập (20 mẫu) | nút chuyển nhà trai/gái; popup; menu nhanh; timeline nối lễ thật; ảnh bìa ở màn mở thiệp **sửa được trong trình sửa** | [TĐ] |

### 2.6 Thanh toán
| Trường hợp | Cách |
|---|---|
| Kích hoạt thiệp / LED / slide riêng lẻ; mua kèm nhiều món (không có ô mã giảm giá) | [TĐ] |
| Ưu đãi khách mới 10% chỉ đơn đầu; hai đơn mở cùng lúc | [TĐ] |
| Mã giảm giá: số tiền, %, theo sản phẩm, hết hạn, hết lượt, sai mã, 100% → "Xác nhận kích hoạt", **0đ chỉ do ưu đãi** | [TĐ] |
| QR 5 phút → "Tạo mã mới" (lỗi mạng khi tạo lại) | [TĐ] |
| "Tôi đã chuyển khoản" → màn chờ → quá 120s | [TĐ] |
| Webhook: đủ tiền; thiếu (chuyển bù lần 2); thừa; trùng giao dịch; nội dung lẫn mã; **chuyển vào đơn đã huỷ**; đơn đã thanh toán (ghi hoàn tiền) | [TĐ] |
| Sau thanh toán: khoá tên+ngày (thiệp), khoá mẫu (LED/slide), chốt khi chiếu lần đầu; không xoá được | [TĐ] |
| Dải "Đang chờ chuyển khoản" ở Đám cưới của tôi mở thẳng QR | [TĐ] |
| Nền tối của bảng thanh toán | [TĐ] |
| Chuyển khoản thật qua SePay (1 lần nhỏ) | [TT] anh làm |

### 2.7 Đám cưới của tôi (/thiep-cua-toi)
Trạng thái: chưa có thiệp; nháp; phát hành chưa thanh toán; đã thanh toán (4 ô số liệu); LED/slide chưa tạo / đã mua trước / đã kích hoạt; video báo hỷ; nhiều thiệp; `?tao=`, `?thiep=`, `&mua=1`, `?mo=led`, `?thiep=` sai; xoá thiệp (bị chặn khi đã trả tiền); lỗi mạng khi tải trang. [TĐ]

### 2.8 Màn LED (/sua-led, /led/:slug)
Tạo từ thiệp / từ /tao-led (khách và đã đăng nhập); 7 mẫu; 4 tỉ lệ; phông, màu, cỡ chữ, A−/A+; ẩn/hiện cảnh; giây mỗi cảnh; sửa chữ trên màn; xem trước toàn màn; "Lấy link chiếu" → đăng nhập → **mở bước kích hoạt**; thanh toán; link chiếu (chưa trả tiền 403, `?xem=1`, đã trả tiền); **mở thẳng link xem trước không được chốt tên**; xuất MP4 (Chrome/Edge, trình duyệt không hỗ trợ); phím tắt F / Space / ← →; màn bị chặn; quản trị sửa màn đã chốt. [TĐ] + [TT] chiếu trên TV/laptop

### 2.9 Slide cưới & màn hình dạm ngõ (/sua-video, /video/:slug)
Tạo (khách bị yêu cầu đăng nhập); 19 mẫu; tối đa 36 ảnh, ô ảnh theo mẫu; nhạc; chữ cảnh + {chu_re}/{co_dau}; thêm/xoá cảnh; hoàn tác; **"Khôi phục mặc định" không được phá slide đã thanh toán**; xuất MP4 (1 vòng, 3 phút, 10 phút, tải bản cũ); link chiếu chưa/đã trả tiền; nút quay lại. [TĐ] + [TT]

### 2.10 Video báo hỷ TikTok (/video) — miễn phí
Chọn mẫu, lọc; 1–10 ảnh; tên bắt buộc; dựng video (trình duyệt hỗ trợ / không); dấu cuoinha.com; tải về, chia sẻ; sang /goi-y; từ Đám cưới của tôi dùng ảnh thiệp; nền tối. [TĐ] + [TT] iPhone (WebCodecs)

### 2.11 Sổ tay cưới (/so-tay)
Lần đầu tạo đám cưới; ngày & vùng miền (đổi vùng gợi ý lại việc); việc: lọc, nhóm hạn, thêm/sửa/xoá, việc con, ghi chú, người phụ trách, gợi ý lại; ngân sách: tổng, gợi ý chia, khoản chi, đã trả; khách: thêm hàng loạt, sửa, xác nhận tay, tiền mừng, tải Excel; lịch âm, đặt ngày; mời thành viên, tham gia, rời, chủ xoá thành viên, đổi link mời; mất mạng; **xoá việc / khoản chi / khách lỗi mạng phải báo**. [TĐ]

### 2.12 Chọn cùng người ấy (/chon)
Tạo; gửi link; tim hai bên; "cả hai cùng thích"; link sai khoá; hết hạn 120 ngày; mở link bên kia trên máy mình. (**Hiện không có lối vào** — anh quyết giữ hay bỏ.) [TĐ]

### 2.13 Quản trị (/admin)
Đăng nhập mật khẩu / Google; hết phiên; đơn: lọc, xác nhận tay, huỷ, ghi chú; mã giảm giá: tạo/sửa/tắt/xoá; người dùng: khoá, đặt lại mật khẩu; thiệp: kích hoạt tay, chặn, xoá hàng loạt (**chặn xoá thiệp đã trả tiền**); truy cập; cài đặt; sao lưu (**không kèm mật khẩu băm**); đặt lại dữ liệu; nhật ký; lỗi trên web; điện thoại; nền tối. [TĐ]

### 2.14 Máy chủ, bảo mật, dữ liệu
Quyền mọi API (khách / người lạ / thành viên / chủ / quản trị) — thử từng API với từng vai; dữ liệu đầu vào sai/quá dài/ký tự lạ; tải tệp sai loại/quá cỡ/giả mạo đuôi; giới hạn số lần; hai lần lưu cùng lúc; khoá dữ liệu khi xử lý lâu (xuất MP4, OAuth); chạy nhiều máy (Vercel): bản nháp xem trước, lượt xem, giới hạn; link độc hại đổi tên (/tao-led, /tao-video); ảnh ngoài (https bất kỳ) trong QR/ảnh chia sẻ. [TĐ] + [ĐM]

### 2.15 Quét giao diện (mở rộng /kiem-tra)
- Bộ dữ liệu: tên dài, tên 40 ký tự, không dấu, emoji; thiếu thông tin; 1 lễ / 6 lễ / lễ khác ngày; 0 / 1 / 24 ảnh; ảnh rất dọc / rất ngang; mọi khối bật / tắt; khách tên dài.
- Cỡ: 320, 360, 390, 412, 768, 1280.
- Phép đo thêm: **chữ mẫu lọt** (so 2 bộ dữ liệu), **dữ liệu không hiện**, chữ < 10px, nút < 32px, tương phản, phần tử bị che không bấm được, ảnh hỏng, lỗi JS.
- Trạng thái: màn mở thiệp, sau khi mở, từng popup, phóng to ảnh, nút chuyển nhà trai/gái.
- Trang ứng dụng (không chỉ thiệp): mọi trang ở 360px và 1280px, sáng + tối, tìm tràn ngang, chữ trắng trên nền trắng.

### 2.16 Máy thật [TT] — danh sách anh thử
Máy tự động không thay được các mục dưới (bàn phím ảo, app ngân hàng, Zalo, đăng nhập thật). Thử trên **iPhone Safari**, **Android Chrome**, **trình duyệt trong Zalo** và **trong Facebook**; ghi lỗi gặp vào "Lỗi trên web" hoặc nhắn em.

| # | Thử | Đạt khi |
|---|---|---|
| 1 | Tạo thiệp từ trang mẫu, gõ tên trong trình sửa | Bàn phím không che ô đang gõ; thiệp đổi ngay |
| 2 | Chọn ảnh bìa từ thư viện (iPhone: ảnh HEIC) và chụp mới | Ảnh lên đúng chiều, không méo; HEIC tự đổi được |
| 3 | Thêm 10 ảnh album, kéo đổi chỗ bằng ngón tay, xoá 1 ảnh rồi Hoàn tác | Thứ tự giữ đúng; ảnh xoá quay lại |
| 4 | Bấm "Nội dung" (thanh dưới) → bật Trang phục, Hỏi đáp, Liên hệ; đổi hiệu ứng rơi | Các khối hiện trên thiệp |
| 5 | Tắt wifi / 4G, sửa chữ, bật lại mạng | Báo "mất mạng", có mạng lại tự lưu |
| 6 | Kích hoạt: quét QR bằng app ngân hàng (có thể chuyển 2.000đ rồi để quản trị hoàn) | Mở đúng app, đúng số tiền / nội dung |
| 7 | Mở thiệp khách xem: bấm nhạc, mở thiệp, xem ảnh to (vuốt trái / phải) | Nhạc chạy sau khi chạm; vuốt chuyển ảnh |
| 8 | Hộp mừng cưới: "Lưu mã QR", mở app ngân hàng từ thiệp | Ảnh QR lưu vào thư viện; app mở đúng tài khoản |
| 9 | Gửi link thiệp qua Zalo và Messenger | Ảnh xem trước có ảnh cưới + tên đôi |
| 10 | Mở link thiệp trong Zalo, xác nhận tham dự (chọn "không đến") | Gửi được; ô số người ẩn |
| 11 | Đăng nhập Google từ trong Zalo / Facebook | Đăng nhập được hoặc có hướng dẫn mở bằng trình duyệt ngoài |
| 12 | Làm video TikTok ở /video, tải về | Tải được MP4, xem được trong thư viện |
| 13 | Màn LED: "Lấy link chiếu" khi chưa đăng nhập → đăng nhập | Quay lại đúng màn LED, mở bước kích hoạt (có hỏi giữ bản nào nếu tài khoản đã có thiệp) |
| 14 | Bật chế độ tối của máy, mở trang thanh toán | Chữ "Mã QR đã hết hạn", "còn thiếu" đọc rõ |

---

## Phần 3 — Lỗi nghi ngờ từ đọc mã (chưa xác minh), xếp theo mức

### Mức 1 — tiền, mất dữ liệu, bảo mật (làm trước)
1. Chuyển khoản vào **đơn đã huỷ** vẫn kích hoạt sản phẩm (server.js:1111-1127).
2. "Khôi phục nội dung mặc định" của slide **phá slide đã thanh toán / đã chốt** (server.js:1534).
3. Chủ thiệp **mở thẳng link xem trước LED/slide** trong tab mới → bị chốt tên vĩnh viễn (server.js:1467, 1529).
4. **Link độc hại đổi tên** thiệp chưa thanh toán qua /tao-led, /tao-video (ghi dữ liệu bằng GET) (server.js:528-569).
5. Tải **ảnh lẻ rồi đóng trang** → mất ảnh không báo; phát hành/thanh toán có thể đi trước khi ảnh xong (editor.js:1630).
6. **QR mừng cưới chọn khi chưa đăng nhập bị mất** sau khi đăng nhập (editor.js:1987).
7. **Gộp nháp khi đăng nhập** bỏ nháp không báo khi tài khoản đã có thiệp phát hành / đã trả tiền (server.js:128-149).
8. "Dùng thiệp này" ở /goi-y **đổi mẫu và ghi đè ảnh thiệp đang có** (kể cả thiệp đã phát hành) không hỏi (server.js:576-591).
9. Ảnh chia sẻ ghi **cả bản dữ liệu cũ** đè lên lần lưu mới hơn (editor.js:600).
10. Quản trị **xoá hàng loạt xoá cả thiệp đã trả tiền** (admin.js:237).
11. Bản sao lưu quản trị **chứa mật khẩu băm** (admin.js:266).
12. Thành viên được mời vào sổ tay có **toàn quyền** với thiệp chủ (xoá, đổi tên, đặt hàng) — cần anh quyết quyền.
13. Tham gia đám cưới khác làm **lệch đám cưới của thiệp mình** (planner-routes.js:88).
14. Ưu đãi 100% làm **đơn 0đ kẹt mãi** ở chờ; ưu đãi trừ trên mọi đơn đang mở cùng lúc (server.js:976, 1041).
15. Đổi mã QR mới lỗi mạng vẫn hiện **mã cũ như còn hạn** (pay.js:313).
16. Danh sách giao dịch giới hạn 2000 → **mất chống trùng** giao dịch cũ (server.js:1130).

### Mức 2 — chức năng hỏng / không có lối vào
17. Điện thoại **không có lối vào**: bật/tắt khối, trang phục, hỏi đáp, liên hệ, hiệu ứng rơi, link thiệp, tạm ẩn, ảnh chia sẻ (editor.html:394).
18. LED: "Lấy link chiếu" → đăng nhập → **không mở bước kích hoạt** (led-editor.js:574).
19. Trang chủ: bấm thẻ **video báo hỷ mở nhầm màn LED** (index.html:195); tiêu đề xem thử luôn trống (index.html:198).
20. Mẫu thiệp: **xoá bộ lọc phong cách không có tác dụng** (templates.html:241).
21. 4 mẫu nhập: **ảnh bìa + tên ở màn mở thiệp không thấy/không sửa được** trong trình sửa.
22. Mẫu nhập **bỏ qua công tắc tắt mừng cưới**; nút gọi điện bị bỏ dù đã có số điện thoại; video không hiện.
23. Trình sửa **gắn nhầm ô**: hai lễ trùng giờ/địa chỉ; giờ lễ trùng giờ cưới; tên ngắn khớp giữa chữ; sửa trực tiếp làm mất xuống dòng (edit.js:150-184, 684).
24. Sắp xếp lại lễ làm **ô đang mở trỏ nhầm lễ** (editor.js:1855).
25. Giờ cưới và giờ tiệc **lệch nhau** giữa điện thoại và máy tính (editor.js:908, 1253).
26. Ghim bản đồ đọc lại khi mở trình sửa **không được lưu** (editor.js:2140).
27. Album trên máy tính: "+ Thêm ảnh" **bị chặn cho khách chưa đăng nhập** (editor.js:1277).
28. Quản trị/người dùng mật khẩu bị coi như **khách** khi sửa thiệp (server.js:662).
29. /chon: **không còn lối vào**; nút sửa tên chết.
30. Giỏ hàng cart.html: chạy trên Vercel nhưng không ai dẫn tới; khác với máy chạy local.
31. Mã giảm giá hết hạn giữa lúc đặt và chuyển → thành "thiếu tiền"; ghi chú thừa tiền so sai số.
32. Xem trước bản nháp dựa vào bộ nhớ một máy → trên Vercel có thể **xem trước bản cũ**.

### Mức 3 — giao diện, nền tối, thông báo lỗi
33. Nền tối: lớp phủ QR hết hạn (chữ sáng trên nền sáng), ô "thiếu tiền"; video TikTok (chip, ô nhập trắng); bảng chọn thiệp (pick-card); quản trị chưa có quy tắc tối.
34. **Lỗi mạng không báo** (trang treo khung xám): thanh trên cùng, Đám cưới của tôi, giỏ hàng, tham gia, sổ tay (xoá việc/khoản chi/khách, đổi link mời, cài đặt).
35. Đăng nhập xong luôn về /thiep-cua-toi thay vì trang đang xem.
36. Link chết: /#gia (hoàn tiền); sổ tay dẫn /video-cuoi (nên là /slide-cuoi); nhãn "Màn hình dạm ngõ" dùng cho hai thứ khác nhau.
37. Nút quay lại không thống nhất (slide → trình sửa thiệp; LED → Đám cưới của tôi).
38. Xác nhận tham dự gửi số người khi chọn "không đến"; ô chọn 1–5 nhưng máy chủ cho 10.
39. Giờ "99:99" lọt qua kiểm tra; lời nhắn mặc định mất khi để trống; lời mời không xoá được.
40. Phóng to ảnh: không có trước/sau, không Esc.
41. Mã chết nhiều (trình sửa, Đám cưới của tôi, LED) — dọn sau khi có phép thử.

---

### Tình trạng Mức 2 (cập nhật 01/12/2026)
| # | Kết quả |
|---|---|
| 17 | **Đã sửa** v1.58: điện thoại có nút "Nội dung" mở đủ mục như máy tính |
| 18 | **Đã sửa** từ trước (?xuat=1); v1.58 thêm hỏi "giữ bản nào" ở màn LED / slide trước khi tự mở kích hoạt, chọn bản nháp mang theo LED / slide |
| 19, 20 | **Đã sửa** v1.58 |
| 21 | **Không tái hiện**: ảnh bìa của mọi mẫu nhập đều có trong phần thân (sửa được trong trình sửa) |
| 22 | **Đã sửa** v1.58 (tắt mừng cưới); nút gọi điện có khi có số; video của bản gốc bỏ có chủ ý (thiệp chưa có ô video) |
| 23–26 | **Đã sửa** v1.57 |
| 27 | **Không còn lỗi** (album mở cho khách chưa đăng nhập) |
| 28 | **Không phải lỗi**: quản trị mở thiệp qua `ctx.admin`; người dùng mật khẩu là người dùng thường |
| 29, 30 | **Đã bỏ** v1.54 |
| 31 | **Đã sửa** v1.59: mã hết hạn giữa lúc chuyển vẫn giữ giá; ghi chú "thừa" theo số phải trả |
| 32 | **Đã sửa** v1.59: khung xem trước rơi vào máy chủ khác → trình sửa gửi lại bản nháp, ghi trang đã dựng vào khung |

### Tình trạng Mức 3 (cập nhật 01/12/2026)
| # | Kết quả |
|---|---|
| 33 | **Đã sửa** v1.63: lớp "Mã QR đã hết hạn", ô thiếu tiền, bảng chọn thiệp ở nền tối; dò tự động 13 trang ở nền tối không còn chữ chìm |
| 34 | **Đã sửa** v1.63: lỗi API không bắt → thông báo; Đám cưới của tôi tải lỗi → ô báo + Thử lại |
| 35, 36, 37, 38, 40 | **Đã sửa** v1.63 |
| 39 | Giờ / ngày không có thật: **đã sửa**. Lời nhắn để trống = ẩn, lời mời để trống = về "Trân trọng kính mời": **giữ có chủ ý** (thiệp luôn cần câu mời) |
| 41 | **Chưa dọn có chủ ý**: bảng cũ `more` / `secs` của trình sửa vẫn mở được qua link `?tab=` cũ; mã chết không gây lỗi, dọn khi đổi giao diện |
| #13 | **Đúng thiết kế**: tham gia sổ tay = cùng làm một đám cưới (vợ / chồng, bố mẹ); thiệp mới tạo sau đó thuộc đám cưới chung, thiệp có từ trước giữ nguyên |

### Tình trạng Mức 1 (cập nhật 01/12/2026)
| # | Kết quả |
|---|---|
| 1, 2, 4, 10, 16 | **Đã sửa** (v1.52) — phép thử `test/muc1.js` trong `npm test` |
| 5, 6, 9, 15 | **Đã sửa** (v1.53) — thử trên máy chủ thử riêng |
| 3 | **Không phải lỗi**: chỉ màn đã thanh toán mới chốt tên khi mở thẳng link, và đó đúng là lần chiếu thật; màn chưa thanh toán trả 403, không chốt gì |
| 11 | **Giữ nguyên có chủ ý**: bản sao lưu cần mật khẩu băm để khôi phục được đăng nhập email; chỉ quản trị tải được |
| 14 | **Không xảy ra với cấu hình hiện tại** (ưu đãi khách mới 10%, không thể ra đơn 0đ); ghi lại để kiểm khi đổi cấu hình |
| 7 | **Đã sửa** (v1.54): đăng nhập khi tài khoản đã có thiệp → giữ bản nháp, hỏi "Dùng bản nháp vừa sửa / Giữ thiệp trong tài khoản" (thiệp đã kích hoạt vẫn giữ tên + ngày đã chốt) |
| 8 | **Đã sửa** (v1.54): "Dùng mẫu" khi đã có thiệp → hỏi thiệp nào / tạo thiệp mới; ảnh từ trang gợi ý chỉ lấp ô trống |
| 12 | **Đã sửa** (v1.54): thành viên sổ tay sửa được, không xoá thiệp / đổi link / tạm ẩn |
| 13 | Chuyển sang Giai đoạn 6 (quyền & dữ liệu đám cưới) |
| Trang bỏ ngỏ | **Đã bỏ** (v1.54): /chon và giỏ hàng; link cũ chuyển về trang mẫu thiệp / Đám cưới của tôi |

## Phần 4 — Thứ tự thực hiện

| Giai đoạn | Nội dung | Kết quả bàn giao |
|---|---|---|
| 0 | Hoàn tất Timeline mẫu nhập (gộp nhãn sửa) | commit |
| 1 | Dựng môi trường thử riêng (DATA_DIR + webhook SePay giả + tài khoản thử các vai) | lệnh chạy 1 dòng |
| 2 | Xác minh & sửa **Mức 1** (16 mục), mỗi mục có phép thử | commit + báo cáo |
| 3 | Mở rộng quét giao diện (2.15) + kiểm "chữ mẫu lọt / dữ liệu mất" cho 49 mẫu | báo cáo quét |
| 4 | Thử tự động trình sửa (2.3) + sửa trực tiếp trên thiệp cho từng mẫu | báo cáo + sửa |
| 5 | Thử luồng đầu–cuối 2.1, 2.2, 2.4–2.13 + sửa **Mức 2** | báo cáo + sửa |
| 6 | Quyền & bảo mật từng API theo vai (2.14) | báo cáo + sửa |
| 7 | **Mức 3** (giao diện, nền tối, báo lỗi) + dọn mã chết | commit |
| 8 | Danh sách thử máy thật (2.16) cho anh; đọc "Lỗi trên web" sau khi lên bản mới | danh sách + sửa theo lỗi thật |
| 9 | Gom mọi phép thử thành **một lệnh kiểm tra trước khi push** | lệnh + trang báo cáo |

## Tiến độ (cập nhật 01/12/2026)
| Giai đoạn | Tình trạng |
|---|---|
| 0 — Timeline mẫu nhập | ✅ v1.52 |
| 1 — Môi trường thử riêng | ✅ dùng `npm test` (máy chủ + dữ liệu tạm) và máy chủ thử `thiep-thu` (cổng 3220, dữ liệu trống) |
| 2 — Lỗi Mức 1 + 4 quyết định | ✅ v1.52–v1.54 (xem bảng trên) |
| 3a — Kiểm "chữ mẫu lọt / dữ liệu mất" | ✅ v1.55 — 20 mẫu nhập hết lọt tên / ngày / giờ / đoạn giới thiệu của bộ mẫu |
| 3b — Thêm bộ dữ liệu, cỡ màn hình, phép đo | ✅ v1.56 (chi tiết dưới) |
| 4 — Thử tự động trình sửa + sửa trực tiếp trên thiệp | ✅ v1.57; 4b ✅ v1.61 (lưu khi mất mạng, ảnh HEIC / hỏng / lớn, đường dẫn thiệp) |
| 5 — Mức 2 + luồng đầu–cuối | ✅ v1.58–v1.60 (bảng Mức 2 dưới); địa điểm mọi lễ hiện trên thiệp |
| 6 — Quyền từng API theo vai | ✅ v1.62 — `test/quyen.js` trong `npm test`; #13 đúng thiết kế (xem dưới) |
| 7 — Mức 3 | ✅ v1.63 (bảng Mức 3 dưới) |
| 8 — Danh sách thử máy thật | ✅ danh sách ở mục 2.16 — cần anh thử |
| 9 — Một lệnh kiểm tra | ✅ `npm run kiem-tra` (đủ, ~30 phút) / `npm run kiem-tra -- --nhanh` |

### Kết quả 3b (01/12/2026)
- **Bộ dữ liệu mới** (lib/kiemtra.js): `cuc` (tên 40 ký tự, bố mẹ 80, nơi tổ chức 120, địa chỉ 200, 6 lễ có lễ khác ngày, câu chuyện 1500), `khongdau` (không dấu + emoji), `khonganh` (không ảnh, 1 lễ), `du24` (24 ảnh lẫn tỉ lệ), `tat` / `bat` (tắt / bật mọi khối).
- **Phép đo mới** (trang /kiem-tra): chữ quá nhỏ (dưới 7,5px lỗi, dưới 9px cảnh báo), nút quá nhỏ để bấm (dưới 28px), tương phản chữ/nền thấp (lấy đúng thứ nằm dưới chữ, bỏ qua nền ảnh), nút / ô nhập bị phần tử khác che (bấm không trúng).
- **Lọc qua URL**: `?bo=cuc,tat` `?co=320,768,1280` `?mau=nhap` `?mau=thuong` `?mau=nau,tim` `?sua=1` (chế độ trình sửa) `?sua=2` (thử bấm sửa) `&tu-chay=1`.
- **Đã quét**: 6 bộ mới × 49 mẫu ở 360px; dai/thieu/anh ở 320, 360, 412px; dai/cuc ở 768 và 1280px; chế độ trình sửa dai/cuc ở 360px.
- **Đã sửa**:
  - nau, naudam, tim, xanhla: tên rất dài bị thu còn dưới 7px. Nay thu tối đa 55%, quá nữa thì xuống dòng.
  - anhdo: không có ảnh thì khung "Xác nhận tham dự" bị kéo lên đè phần lời mời và đồng hồ đếm ngược.
  - saovang: dòng "from …" và hashtag tên dài bị cắt / quá nhỏ. Nay xuống dòng.
  - Mẫu nhập:
    - lời mời tự đặt thay vào chữ mẫu không đẩy phần dưới, đè nút (mhradiant, mhda05, mhna01…). Nay đánh dấu là chữ của thiệp.
    - ô trong khung con tràn mép phải (mhtd03). Nay thu bề ngang.
    - ảnh chụp làm nền cho chữ giờ giãn theo chữ nở ra, để chữ trắng không bị đẩy ra nền trắng (mhmn01).
    - ở 320px chữ thu dưới 8px. Nay nâng lên tối thiểu 8px (mhredflow).
  - Màn 320px:
    - phongdo: chữ "INVITATION" tràn, mã QR mừng cưới bị méo. Mọi mẫu nay giữ QR vuông (`object-fit:contain`).
    - nau, xanhla: dòng âm lịch.
    - thanhdiep, hoamoc: tên chú rể / cô dâu tràn mép.
  - Màn mở thiệp đang mờ dần không còn chặn chạm.
- **Báo nhầm đã loại khỏi máy quét**: nút nhạc "bị che" (đo lúc phong bì còn đang mở), số năm mờ trang trí, nền là hình cắt / ::before.
- **Còn lại, có chủ ý**: catdan "Xé băng keo" nằm đè chữ viết tắt trên bìa (thiết kế).
- **Còn lại, chưa sửa**:
  - mhds03 với 6 lễ và địa chỉ 120 ký tự: khối lịch trình nở ra chạm chữ trang trí "W.E.L.C.O.M.E" treo từ khối khác. Chỉ gặp với dữ liệu cực dài.
  - Nhiều mẫu nhập có số ô lễ cố định nên lễ thứ 5–6 không hiện (cảnh báo "thiếu" của bộ `cuc`). Chuyển sang giai đoạn 5: cần quyết hiện thêm hay báo người dùng.
- Cảnh báo "mờ" (tương phản) cần mắt người xác nhận: nền vẽ bằng clip-path / SVG đo không được.

### Kết quả giai đoạn 4 (01/12/2026)
- **Thử Node `test/sua-truong.js`** (trong `npm test`): 49 mẫu × 25 trường (tên, họ tên, bố mẹ, địa chỉ hai nhà, lời mời, lời nhắn, câu chuyện, tên / giờ / nơi / địa chỉ 3 lễ). Mỗi trường một giá trị riêng. Trường nào đang hiện trên thiệp thì đổi giá trị, dựng lại, thiệp phải đổi theo và không còn giá trị cũ.
- **`test/mau-nhap.js` thêm**: mẫu nhập không còn ngày / thứ của bộ mẫu (cho phép hạn xác nhận = trước 7 ngày).
- **Thử bấm sửa trực tiếp** (`/kiem-tra?sua=2`): trang quét đóng vai trang sửa. Với mỗi ô ✎ của mỗi mẫu:
  - ô có gắn nhầm trường không (tên ngắn khớp giữa chữ…);
  - bấm (chạm thật tại điểm trên màn) có mở đúng trường, đúng lễ, hay bị lớp khác che không;
  - gửi lệnh đổi chữ: mọi ô của trường đổi theo, ô của trường khác không đổi;
  - chữ dữ liệu hiện mà không bấm sửa được.

  Lượt cuối: 49 mẫu × 4 bộ (dài, thiếu, không dấu, cực dài) — 196/196 sạch. Đã kiểm 1.556 ô, bấm 720 lần, sửa thử 1.172 lần.
- **Đã sửa**:
  - Mẫu nhập mhds01, mhds03, mhna02:
    - các "thẻ lễ" (Lễ Vu Quy, Tiệc Cưới Nhà Trai…) có tiêu đề và nơi tổ chức viết cứng, mọi thẻ in cùng ngày cưới. Nay mỗi thẻ gắn với một lễ của thiệp (trùng tên trước, rồi theo thứ tự): tên, giờ, nơi, địa chỉ, chỉ đường, thêm lịch theo lễ đó. Thẻ thừa thì ẩn.
    - khung nhóm trong suốt phủ mất nút của thẻ khác. Nay khung nhóm không nhận chạm.
  - Mẫu nhập, ngày giờ:
    - ô ngày viết thường (`solarHour`, `solarDay`, `solarDayOfWeek`…) bị bỏ qua, thiệp in ngày mẫu (mhds01: 11/04/2027, "thứ năm").
    - ô "Format1 / Format2" mất giờ. Nay giữ đúng kiểu viết bản gốc ("18:00 Chủ Nhật ngày 20 thg 12, 2026").
  - Mẫu nhập: chữ mời viết sẵn ("Trân trọng kính mời") bấm vào sửa được lời mời.
  - Mẫu nhập: khối nhóm nở ra giờ đo theo phần con thấp nhất, để đẩy đúng phần bên dưới (mhnc11 nút Mừng cưới bị che).
  - edit.js:
    - lớp trang trí (viền ::after) phủ lên chữ làm chạm không trúng (rongngoc: giờ các lễ). Nay tìm ô chữ ngay dưới điểm chạm.
    - chạm phần chữ trong khu địa điểm không mở gì (songhy2).
    - bấm nhãn "✎ Sửa lịch trình" lại mở ảnh / album nằm dưới (hanthu, anhdo, senhong, songhy, toduyen). Nay nhãn luôn mở lịch trình, nhãn bị đè thì lùi vào trong.
    - khung "Sửa lễ" đặt theo toạ độ cũ, lệch đè lên họ tên khi chữ đổi cỡ (thanhdiep). Nay tự tính lại.
    - chỗ chính của một trường rơi vào chữ trang trí không bấm được (tapchi: tên ở dòng chữ dọc).
    - **#23** hai lễ trùng nơi / giờ: chữ của lễ sau gắn theo các ô cùng khối, không gắn nhầm lễ đầu.
  - editor.js:
    - **#24** sắp xếp lại lễ giữ đúng lễ đang mở.
    - **#25** máy tính đồng bộ ngày giờ cưới theo cùng quy tắc lễ chính với điện thoại.
    - **#26** vị trí ghim bản đồ đọc lại được lưu.
  - **#27**: không còn lỗi. Ô "+ Thêm ảnh" album của khách chưa đăng nhập đã được mở từ trước; chỉ tải MP3 lên mới cần đăng nhập.
- **Còn lại**:
  - ~~mhds01 / mhds03 dữ liệu cực dài đè nhau~~ → **đã sửa** v1.60 (khối nhóm tính theo nội dung, chữ treo đi theo khối).
  - ~~Mẫu không in địa điểm lễ phụ~~ → **đã sửa** v1.58: khối "Địa điểm các lễ" tự thêm cho lễ có địa chỉ mà mẫu không in.
  - ~~4b~~ → **đã làm** v1.61.

## Phần 5 — Cần anh quyết trước
1. Thành viên được mời vào sổ tay được làm gì với thiệp (chỉ xem / sửa / đặt hàng / xoá)?
2. /chon (chọn cùng người ấy) và giỏ hàng cart.html: giữ và đưa lối vào lại, hay bỏ hẳn?
3. Khi đăng nhập mà tài khoản đã có thiệp: hỏi người dùng giữ bản nào, hay giữ thiệp tài khoản và báo rõ?
4. "Dùng thiệp này" / "Dùng mẫu" khi đã có thiệp: đổi mẫu thiệp đang có hay tạo thiệp mới?
5. Cho phép 1 lần chuyển khoản thật nhỏ để thử SePay?
6. ~~Mẫu chỉ in địa điểm tiệc~~ → đã chọn thêm vào thiệp (v1.58).

## Giới hạn
- Không ai chứng minh được "không còn lỗi nào"; cam kết là: mọi mục trong bảng trên có phép thử chạy qua, mọi lỗi tìm ra được sửa và khoá bằng phép thử.
- Máy thật, ngân hàng thật, đăng nhập Google/Facebook thật cần anh thử theo danh sách.
