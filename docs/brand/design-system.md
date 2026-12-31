# Phong cách thương hiệu OpenCosmetic

Tài liệu này nói cách dùng. Trị số của từng màu, cỡ chữ và góc bo nằm ở khối `:root` trong `app/globals.css`, đó là nguồn duy nhất cho trang web: đổi màu thì đổi ở đó, không chép lại sang đây.

Mỗi lần đưa mã lên, `node scripts/check-brand.mts` tự kiểm cả trang theo tài liệu này: màu viết tay, góc bo, bóng, cỡ chữ, phông, nhịp chuyển động, nút sai dáng, ký tự thay biểu tượng, tên thương hiệu và cách đặt dấu. Chỗ nào buộc phải khác thì ghi vào danh sách miễn trong tệp đó, kèm lý do.

OpenCosmetic giúp người mua mỹ phẩm **biết rõ mình đang bôi gì**. Mọi thứ mang tên thương hiệu đều phải làm một việc: cho người xem nhìn thấy bên trong hũ có gì, bằng lời dễ hiểu và con số có nguồn.

Viết tên đúng một cách: **OpenCosmetic**, liền một chữ, hoa chữ O và chữ C. Địa chỉ trang là **opencometic.com**, không có chữ s. Khi nói hay viết địa chỉ trong video, luôn kèm chữ hiện trên màn hình để người xem gõ đúng.

## Tính cách

OpenCosmetic giống một người chị làm trong phòng pha chế: biết nghề, nói thẳng, kiên nhẫn, không doạ.

| Là | Không phải là |
| --- | --- |
| Nói rõ chất gì, bao nhiêu phần trăm, vì sao | Nói bóng gió, giấu công thức sau lời hoa mỹ |
| Bình tĩnh, chỉ cách làm tiếp theo | Hù doạ để người ta sợ rồi mua |
| Tôn trọng người mới, giải thích từ khó ngay lần đầu | Khoe chữ, dùng thuật ngữ để tỏ ra giỏi |
| Nhận phần chưa biết: "chưa đủ bằng chứng" | Hứa chắc kết quả trên da |

Người nghe là phụ nữ dưới 45 tuổi mua mỹ phẩm thường xuyên, và chủ spa tư vấn cho khách mỗi ngày.

## Hai nền, hai việc

- **Đêm mận** (`dem`, thêm quầng `dem-sang` ở góc trên bên phải): dùng khi nêu chỗ đau, đặt câu hỏi, mở đầu video. Chữ `chu-dem`, chữ nhấn `hong-dem`, con số `vang-so`.
- **Hồng cánh sen** (`canh`): dùng khi đưa lời giải, mời dùng trang, làm ảnh bìa. Chữ `on-canh`, chữ nhấn và con số lớn đều `accent`.
- Trang web dùng nền `bg`, khung phụ `surface-low`, mảng cánh sen `canh` ở đầu trang.
- Một ảnh chỉ có một nền. Khi cần nói cả chỗ đau lẫn lời giải, chia ngang: Đêm mận ở trên, Hồng cánh sen ở dưới.

## Màu

- `accent` là màu nhận diện. Mỗi màn hình có một nút chính tô kín `accent`, chữ `accent-ink`.
- `vang-so` chỉ dành cho **con số** trên nền `dem`. Không tô chữ thường, không dùng trên nền sáng.
- Một câu nhấn nhiều nhất một cụm từ.
- `ok`, `warn`, `danger`, `info` chỉ để báo tình trạng, luôn đi kèm chữ, không dùng để trang trí.
- `la` là việc đã xong. `coral` là việc đang chờ người xem.
- Sáu màu `lop-nuoc`, `lop-nen`, `lop-nhu-hoa`, `lop-hoat-chat`, `lop-bao-quan`, `lop-huong-mau` chỉ dùng cho lọ nhìn thấu, giữ đúng nghĩa ở mọi nơi.
- Biểu đồ dùng `viz-1` tới `viz-7` theo đúng thứ tự đó, không quay vòng; tăng và giảm dùng `viz-pos`, `viz-neg`. Bảy màu này đã kiểm cho người mù màu ở cả nền sáng và nền tối.
- Chấm, vạch và biểu tượng báo tình trạng dùng `st-good`, `st-warning`, `st-serious`, `st-critical`. Sao đánh giá dùng `sao`.
- Ảnh dựng trên máy chủ, email và ảnh chia sẻ không đọc được biến CSS nên được viết mã màu, nhưng phải là một màu có trong bảng.
- Không dùng dải chuyển màu nào khác ngoài `dem` sang `dem-sang`.

## Chữ

- **Playfair Display 600** cho tên và câu lớn: tên trang, tên công thức, tên chất, câu mở đầu. Không dùng cho đoạn văn, nút, bảng.
- **Be Vietnam Pro** cho mọi chữ còn lại, và cho **mọi con số**, kể cả số nằm giữa câu Playfair.
- **Red Hat Mono** cho bảng thành phần chép từ nhãn và mã lô.
- Trên trang chỉ có ba độ đậm: 400 cho chữ đọc, 500 cho nhãn, tab và mục trong menu, 600 cho tên, nút và phần nhấn. Cỡ chữ lấy từ tám bậc `t-xs` tới `t-4xl`.
- Đặt dấu theo kiểu "xoá", "khoá", "huỷ", "hoá", "thuỷ".
- Viết hoa chữ đầu câu, không viết hoa cả dòng. Không gạch chân để nhấn.
- Trong ảnh và video rộng 1080, chữ nhỏ nhất là 28px.

## Ba dấu hiệu riêng

Mỗi ảnh hay video có ít nhất một, nhiều nhất hai dấu hiệu này. Thiếu cả ba thì ảnh chưa ra chất OpenCosmetic.

1. **Vòng mở.** Vòng tròn hở lấy từ logo. Ba cách dùng: ôm một vật (`canh-dam` trên `canh`), làm kính soi một chữ (`accent`), làm nền tràn mép (`dem-khung` trên `dem`). Khe hở luôn quay về phía điều muốn người xem nhìn. Không khép kín, không đổi độ dày nét.
2. **Lọ nhìn thấu.** Hũ, chai hoặc lọ nhỏ giọt vẽ các lớp chất theo phần trăm thật. Khi là ví dụ, ghi "tỷ lệ minh hoạ" ngay trong ảnh.
3. **Tờ nhãn.** Thẻ trắng ghi bảng thành phần bằng Red Hat Mono, chất đang nói tới tô nền hồng. Nhãn ví dụ ghi "nhãn minh hoạ". Không chụp hay vẽ lại nhãn của hãng khác.

Hoa và cây trong `public/hoa.svg` chỉ xuất hiện khi chất đó có mặt trong nội dung, hoặc làm luống hoa ở chân ảnh.

## Logo

- Trên nền trắng hoặc `canh`: `public/brand/logo-ngang.svg`, `public/brand/logo.svg`. Trên nền `dem`: `public/brand/logo-ngang-dark.svg`, `public/brand/logo-dark.svg`. Hình trong mã nguồn vẽ từ `lib/brand-icon.tsx`.
- Chừa trống mỗi bên bằng nửa chiều cao logo.
- Nhỏ nhất: biểu tượng 24px, logo ngang cao 28px. Dưới 48px thì bỏ dòng phụ.
- Không xoay, không đổi màu từng phần, không đặt lên ảnh chụp rối, không thêm bóng.

## Hình ảnh

- Hình vẽ phẳng, nét gọn, màu lấy từ bảng màu. Cùng một kiểu với `public/hoa.svg`.
- Ảnh chụp: ánh sáng ban ngày, chụp tay cầm, bao bì, kết cấu kem. Không chụp trước và sau trên da.
- Màn hình trang web phải là ảnh thật của trang, dữ liệu mẫu ghi "minh hoạ".

## Biểu tượng

Dùng bộ Material Symbols nét viền từ `public/icons.svg`, gọi qua `components/Icon.tsx`, cỡ 20px trong nút, 19px trong tab, luôn đứng trước chữ. Ngoại lệ duy nhất là mũi tên `arrow_forward` ở cuối nút dẫn sang bài đọc tiếp. Ký hiệu đầu tiêu đề màu `accent`. Không dùng biểu tượng cảm xúc hay ký tự gõ tay (✓ ✕ ★ ▲ + ×) thay cho biểu tượng. Điểm sao dùng `components/Stars.tsx`. Mũi tên "→" chỉ dùng giữa hai con số trước và sau.

## Hình dạng và khoảng cách

- **Ba dáng, ba nghĩa.** Chữ nhật bo góc `radius` là nút bấm. Viên thuốc là bộ lọc và lựa chọn bật tắt. Chữ trên nền nhạt không viền, bo `radius-xs`, là nhãn chỉ để đọc.
- Nút chỉ có biểu tượng là hình tròn 36px, luôn có tên cho trình đọc màn hình.
- Chọn một trong vài mức (kỳ, khối lượng mẻ) dùng `.segmented`. Khối gập có mũi nhọn nhỏ sau chữ, xoay lên khi mở.
- Thẻ và khung lớn bo `radius-lg`, ô nhập và khung báo bo `radius-sm`.
- Thứ bấm được có viền `vien`. Đường kẻ `line` chỉ để ngăn khu. Thẻ không đổ bóng, chỉ bảng nổi lên trên trang dùng `shadow-pop`.
- Khung chọn bằng bàn phím: viền liền 2px màu `accent`, cách 2px.
- Lề trang trên điện thoại 1rem, bài đăng rộng 1080 để lề 84px, video dọc để lề trái 60px.

## Thẳng hàng

- **Một chiều cao cho cả hàng.** Ô nhập, ô chọn và nút cao 44px (`--o-cao`). Nút `small` đứng cạnh ô nhập hoặc nút thường tự cao bằng ô đó; trong ô bảng thì cao ít nhất 36px. Không viết tay chiều cao cho từng nút.
- **Nút bấm vào không đổi bề rộng.** Nút đổi chữ khi bấm ("Tủ" thành "Trong tủ", hay "Đổi tên" thành "Đang lưu…" khi bên cạnh còn nút khác) thêm lớp giữ chỗ theo chữ dài nhất: `hold-s` 7rem, `hold-m` 8,25rem, `hold-l` 10,5rem, `hold-xl` 12,75rem. Mục đang chọn đổi màu, không đổi độ đậm của chữ, vì chữ đậm rộng hơn và đẩy mục bên cạnh.
- **Các thẻ cùng hàng dùng chung một bộ dòng** (`grid-template-rows: subgrid`): tên, nhóm, mô tả, ghi chú và nút của mọi thẻ bắt đầu ở cùng độ cao, dù tên dài ngắn khác nhau. Thẻ cùng hàng cao bằng nhau, nút cuối thẻ nằm trên một đường.
- **Trên điện thoại, hàng chỉ gồm nút** tự giãn đầy từng dòng, để hai mép thẳng nhau khi các nút xuống dòng.
- **Nhãn ô nhập dài hai dòng thì ô vẫn thẳng:** các ô trong một hàng canh theo đáy.
- **Cột của bảng:** đầu cột và ô cùng cách canh, chữ canh trái, số canh phải, nút ở cột cuối canh phải và thẳng nhau từ dòng đầu tới dòng cuối.
- **Báo kết quả không đẩy trang.** Người xem bấm nút ở giữa trang thì thông báo nổi dưới thanh đầu trang (`Flash` tự làm), nội dung đang xem đứng yên.

## Nút

| Loại | Lớp | Khi nào |
| --- | --- | --- |
| Chính | `btn` | Việc quan trọng nhất của màn hình, mỗi màn hình một nút |
| Phụ | `btn secondary` | Mọi việc còn lại, kể cả nút lặp lại trên từng dòng của bảng |
| Đang bật | `btn secondary on` | Nút bật tắt lặp trên từng dòng, khi đã bật: "Trong tủ", "Trong khay". Nền hồng nhạt, có dấu tích hoặc biểu tượng tô đặc |
| Xoá, huỷ | `btn secondary danger` | Mở hộp hỏi lại. Nút tô đỏ `btn danger` chỉ nằm trong hộp hỏi lại |
| Gọn | thêm `small` | Trong bảng, trong thẻ |

- Chữ trên nút là động từ kèm thứ được làm: "Lưu địa chỉ", "Rút đề xuất", không viết trống "Lưu", "Gửi", "OK". Trong bảng, nút của từng dòng được viết gọn ("Ẩn", "Xoá") vì tên dòng đã nằm cạnh.
- Rời đi mà không làm gì là "Thôi". Đóng khung chỉ để đọc là "Đóng". "Huỷ" chỉ dùng khi thật sự huỷ một thứ, như "Huỷ đơn".
- Chép vào bộ nhớ tạm là "Sao chép", xong thì "Đã sao chép".
- Đang chạy thì nút tự nói: "Đang lưu…", và mờ đi còn 45%.

## Tìm, lọc, sắp xếp

Mọi danh sách dùng chung `components/FindBar.tsx`. Không viết ô tìm hay nút "Tìm", "Lọc" riêng cho từng trang.

- **Thứ tự trong menu và hàng tab:** xếp theo quy trình làm việc, bước làm trước và bước lặp lại nhiều đứng đầu, phần cài đặt hiếm khi mở đứng cuối. Có số liệu thật thì chỉnh lại theo số liệu. Trang mới thêm vào đúng chỗ của nó, không nối vào cuối cho tiện.
- **Thứ tự trong trang:** tab đổi khu, thanh tìm, hàng lọc viên thuốc, dòng đếm "34 mẫu · Bỏ lọc", danh sách, chuyển trang.
- **Thứ tự trong thanh tìm:** ô tìm, các ô lọc, ô sắp xếp ở cuối. Mọi ô cao 44px, dáng viên thuốc. Trên điện thoại ô tìm chiếm cả dòng, các ô còn lại chia đôi dòng, ô sắp xếp chỉ hiện ký hiệu và cách đang chọn.
- **Ô tìm** (`AutoSubmitSearch`, `SearchField`): kính lúp đứng trước, dấu xoá hiện khi đã gõ, vòng xoay thay kính lúp khi đang chờ. Lời gợi ý bắt đầu bằng "Tìm". Gõ xong là danh sách tự đổi.
- **Ô lọc** (`AutoSubmitSelect`): mức chưa lọc viết "Mọi tỉnh thành", đang lọc thì viền và chữ `accent`. 
- **Dòng đếm** (`FindCount`): "34 mẫu · Bỏ lọc". "Bỏ lọc" chỉ hiện khi đang lọc, và luôn viết đúng hai chữ đó. Danh sách trống thì hiện khung `empty-state`.
- **Ô sắp xếp** (`SortBox`): ký hiệu `swap_vert`, chữ "Sắp xếp", cách đang chọn.
- **Đầu cột sắp xếp được** (`SortHead`): `unfold_more` nhạt là chưa xếp, `arrow_upward` hồng là từ thấp tới cao, `arrow_downward` hồng là từ cao tới thấp. Cột không sắp xếp được thì không có ký hiệu.
- Ô để **điền** tên nguyên liệu vào biểu mẫu là ô chữ nhật, gợi ý bắt đầu bằng "Gõ". Chỉ ô để tìm mới có dáng viên thuốc và kính lúp.
- Mọi ô chọn dùng chung mũi nhọn `--caret`. Đổi nền ô chọn thì viết `background-color`, viết `background` sẽ mất mũi nhọn.

## Chuyển trang

Dùng `components/NavIcon.tsx`.

- **Đổi trang** (`Pager`): `chevron_left`, dãy số, `chevron_right`, mỗi nút tròn 36px, trang đang xem tô kín. Dòng dưới ghi "41–80 trong 195 chất".
- **Hiện thêm** (`ShowMore`): nút phụ có `expand_more`, ghi "Xem thêm công thức (còn 12)". Khi mở hết thì đổi thành "Thu gọn" với `expand_less`.
- **Trở về** (`BackLink`): nút phụ gọn có `arrow_back`, ghi rõ nơi tới: "Về công thức". `arrow_back` chỉ dùng cho việc trở về.
- **Tab** (`hub-tabs`, `group-tabs`) là chữ nhật, dùng để đổi khu. Viên thuốc chỉ để lọc trong một khu.

## Ký hiệu trong ô bảng

- Chưa có số liệu: dùng `components/Empty.tsx`, hiện "–" màu nhạt và có lời cho trình đọc màn hình. Không gõ "—" hay "N/A".
- Khoảng số viết liền: "1–5%", "4,8–5,5".
- Đơn giá viết liền: "12.000 ₫/100 g".
- Cột số canh phải, cột chữ canh trái.
- Khung bên: tiêu đề dùng `aside-title`, ký hiệu đứng trước chữ, một cỡ `t-md`.

## Chuyển động

- Đổi trạng thái: 120ms, ease-out. Hiện khung mới: 240ms, cubic-bezier(.2, 0, 0, 1).
- Trong video, mỗi cảnh có một chuyển động chính. Vòng mở xoay về phía nội dung, chất rót vào lọ từng lớp, số chạy tới đích rồi dừng.
- Người xem đã bật giảm chuyển động thì mọi hình đứng yên ở trạng thái cuối.

## Thêm vào ngoài phần đang có trên trang

`dem`, `dem-sang`, `dem-khung`, `chu-dem`, `hong-dem`, `vang-so`, `dong-dau` là màu riêng cho video và bài đăng. Trang web không dùng các màu này.

| Tên | Trị số | Chỗ dùng |
| --- | --- | --- |
| `dem` | #33091F | Nền video và bài đăng khi nêu vấn đề |
| `dem-sang` | #661848 | Quầng sáng ở góc nền `dem` |
| `dem-khung` | #541A3D | Khung và vòng mở nằm trên `dem` |
| `chu-dem` | #FFF3F8 | Chữ chính trên `dem` |
| `hong-dem` | #FF93BE | Chữ nhấn trên `dem` |
| `vang-so` | #FFD84D | Con số trên `dem` |
| `dong-dau` | #C81E3A | Con dấu "KHÔNG RÕ", "CHẤT CẤM", luôn kèm chữ |

## Giọng văn

Gọi người đọc là **bạn**, tự gọi là **trang** hoặc **OpenCosmetic**. Không xưng "chúng tôi", không gọi "các nàng", "chị em ơi".

### Cách viết

- Một câu một ý. Đọc lên thấy hụt hơi thì tách ra.
- Nói điều cụ thể trước, giải thích sau: "Linalool là chất thơm dễ gây dị ứng", rồi mới tới lý do.
- Có con số thì ghi số, kèm nguồn ở dòng nhỏ. Số ví dụ thì ghi "minh hoạ".
- Từ khó phải giải thích ngay lần đầu: "INCI, tức tên chất in trên nhãn".
- Cảnh báo luôn đi kèm cách làm: nêu chuyện, nêu lý do, chỉ bước tiếp theo.
- Không dùng biểu tượng cảm xúc, không dùng ba dấu chấm than, không viết hoa cả câu.

### Câu mẫu

| Chỗ dùng | Viết thế này | Đừng viết thế này |
| --- | --- | --- |
| Mở đầu video | Hũ kem này có 28 chất. Bạn biết mấy chất? | SỐC! Sự thật kinh hoàng trong hũ kem của bạn!!! |
| Giới thiệu trang | Dán bảng thành phần trên nhãn vào trang để xem chất nào cần chú ý. | Nền tảng số một về mỹ phẩm tại Việt Nam. |
| Cảnh báo dùng chung | Retinol và BHA dễ làm da rát nếu bôi chung một tối. Chia ra hai tối khác nhau. | Dừng ngay nếu không muốn hỏng da! |
| Nói về công dụng | Giúp da bớt khô sau khi rửa mặt. | Chữa khỏi da khô chỉ sau 3 ngày. |
| Mời dùng gói Pro | Xem đủ tỷ lệ từng chất và lưu công thức của bạn. | Cơ hội cuối cùng, chỉ còn hôm nay! |
| Khi trang lỗi | Trang chưa đọc được ảnh này. Chụp lại gần hơn hoặc dán chữ vào ô bên dưới. | Đã có lỗi xảy ra. |

### Không được dùng

Hai mục đầu là quy định đang có hiệu lực. Ba mục sau là luật riêng của thương hiệu.

- **"Điều trị", "đặc trị", "chữa khỏi", "trị mụn", "trị nám"** và mọi cách nói khiến người xem nghĩ mỹ phẩm là thuốc. Nghị định 342/2025/NĐ-CP, hiệu lực từ 15/2/2026, cấm quảng cáo mỹ phẩm gây hiểu nhầm là thuốc ([Luật sư Việt Nam](https://lsvn.vn/quang-cao-my-pham-khong-duoc-gay-hieu-nham-nhu-thuoc-chua-benh-a167931.html)). TikTok cũng có thể chặn video có các từ này.
- **"Nhất", "duy nhất", "tốt nhất", "số một"** và từ tương tự, trừ khi có tài liệu chứng minh hợp pháp và ghi tên tài liệu đó trong quảng cáo. Theo Thông tư 12/2026/TT-BVHTTDL, hiệu lực từ 5/7/2026 ([LuatVietnam](https://luatvietnam.vn/tin-van-ban-moi/tai-lieu-chung-minh-de-quang-cao-duoc-su-dung-cac-tu-nhat-duy-nhat-tot-nhat-so-mot-186-109322-article.html)).
- **"100%", "an toàn tuyệt đối", "không kích ứng", "ai cũng dùng được".** Không ai cam kết được điều này.
- **Ảnh trước và sau, lời khen bịa, tên khách bịa.** Chỉ dẫn lời người thật đã đồng ý.
- **Chê đích danh hãng khác.** Nói về chất, không nói về hãng.

### Thay bằng gì

| Bỏ | Dùng |
| --- | --- |
| trị mụn | cho da dễ nổi mụn, giúp da bớt dầu |
| trị nám, trắng da | giúp da sáng và đều màu hơn |
| chống lão hoá | giúp da bớt khô, nếp nhăn do khô mờ hơn |
| không hoá chất | ghi rõ không có chất nào, ví dụ không hương liệu |
| cam kết hiệu quả | nêu chất, nồng độ và nguồn nghiên cứu |

## Video và bài đăng

### Bốn mẫu bài đăng, khổ 1080 x 1350

| Mẫu | Dùng khi | Cần chuẩn bị |
| --- | --- | --- |
| Soi nhãn | Giới thiệu một chất trên nhãn | Tên INCI, vai trò, một câu cần biết, một câu nên làm |
| Một con số | Có một con số đáng nhớ | Một số, đơn vị, một câu giải thích, nguồn nếu là số liệu |
| Nhìn trong hũ | Cho thấy trong hũ có gì | Tỷ lệ sáu nhóm chất, cộng lại bằng 100% |
| Hai chất | Hai món không nên dùng cùng lúc | Tên hai chất, lý do, lịch chia ngày |

Đăng xen kẽ nền Đêm mận và Hồng cánh sen để trang cá nhân có nhịp. Chuỗi bài giữ cùng một thẻ loạt ở góc trên bên trái.

### Video dọc, khổ 1080 x 1920

1. **Hai giây đầu** trên nền Đêm mận: một câu tối đa 12 chữ, nêu chỗ đau hoặc câu hỏi có con số.
2. **Phần đau** mỗi ý một cảnh, mỗi cảnh một hình. Không quá 5 ý.
3. **Chuyển sang Hồng cánh sen** đúng lúc nói tới lời giải. Người xem phải thấy màu đổi.
4. **Phần giải** dùng màn hình thật của trang, phóng to đúng chỗ đang nói.
5. **Thẻ kết** giữ 3 giây, đọc rõ địa chỉ opencometic.com.

- Chữ và hình chính nằm trong khung an toàn: ngang 60 tới 960, dọc 230 tới 1480.
- Trang cá nhân TikTok hiện ảnh bìa theo tỷ lệ 3:4, cắt mất 240 điểm ở trên và 240 điểm ở dưới. Vì vậy câu trên bìa nằm trong khoảng 260 tới 900.
- Phụ đề Be Vietnam Pro 600, 44 tới 48px, tối đa hai dòng, luôn bật vì nhiều người xem tắt tiếng.
- Lời đọc chậm, rõ, giọng nói chuyện. Nhạc nền nhỏ hơn giọng rõ rệt, tắt khi đọc địa chỉ.

### Ảnh của trang

| Ảnh | Khổ | Lưu ý |
| --- | --- | --- |
| Ảnh đại diện | 1080 x 1080 | Các ứng dụng cắt thành hình tròn, biểu tượng đã chừa lề |
| Bìa Facebook | 1640 x 924 | Máy tính chỉ hiện dải giữa cao khoảng 624. Góc dưới bên trái bị ảnh đại diện che |
| Bìa YouTube | 2560 x 1440 | Điện thoại chỉ hiện ô giữa 1546 x 423. Tệp tối đa 6 MB |

### Trước khi đăng, tự hỏi năm câu

1. Xoá logo đi, người quen có nhận ra bài của OpenCosmetic không?
2. Có từ nào trong mục "Không được dùng" của phần Giọng văn không?
3. Mỗi con số có nguồn, hoặc có chữ "minh hoạ" chưa?
4. Địa chỉ viết đúng opencometic.com chưa?
5. Người chưa biết gì về hoá chất đọc một lần có hiểu không?
