import type { Stage } from './types.ts'

export const STAGE_2: Stage = {
  key: 'lam',
  title: 'Làm hai mẻ đầu tiên',
  when: 'Tuần 2 và 3',
  gain: 'Có hai sản phẩm tự tay làm: một thỏi son dưỡng không có nước và một lọ toner có chất bảo quản, đo được pH.',
  lessons: [
    {
      id: 5,
      slug: 'dung-cu-va-ve-sinh',
      title: 'Dụng cụ, vệ sinh và an toàn trước khi pha',
      seo: 'Dụng cụ và vệ sinh khi tự làm mỹ phẩm',
      description: 'Dụng cụ tối thiểu để tự làm mỹ phẩm tại nhà, cách sát khuẩn bằng cồn 70 độ, những thứ không được thay thế và ba quy tắc an toàn cho người mới.',
      lead: 'Bạn chỉ cần một chiếc cân bước 0,01 g, cốc chịu nhiệt, nhiệt kế, giấy pH và cồn 70 độ. Phần lớn mẻ hỏng của người mới tới từ cân sai hoặc dụng cụ chưa sạch.',
      body: `
## Danh sách tối thiểu

| Dụng cụ | Dùng để | Có thay bằng đồ có sẵn được không |
| Cân bước 0,01 g | Cân chất dùng dưới 1 g | Không, cân bếp bước 1 g không đủ |
| Hai cốc thuỷ tinh chịu nhiệt | Đun và trộn | Được, nếu là thuỷ tinh chịu nhiệt |
| Nhiệt kế bếp | Biết khi nào thêm vitamin E, chất bảo quản | Không nên đoán |
| Giấy pH dải hẹp | Đo pH toner | Không |
| Thìa, đũa khuấy | Khuấy | Được, inox hoặc thuỷ tinh |
| Cồn 70 độ, găng tay | Sát khuẩn | Không |
| Hũ, chai mới | Đựng thành phẩm | Không dùng lại lọ cũ |

Mẻ son ở bài 6 chưa cần giấy pH. Nếu muốn thử trước khi mua đủ, bạn làm mẻ son trước.

## Sát khuẩn trong 10 phút

1. Rửa dụng cụ bằng nước rửa chén, tráng lại bằng nước cất.
2. Xịt đẫm cồn 70 độ lên dụng cụ, chai lọ và mặt bàn.
3. Để khô tự nhiên, không lau lại bằng khăn.
4. Buộc tóc, đeo khẩu trang, đeo găng.

Dùng cồn 70 độ chứ không phải 90 độ: cồn 70 bay chậm hơn nên đủ thời gian diệt khuẩn.

>! Cồn dễ cháy. Xịt xong, để khô hẳn rồi mới bật bếp.

## Ba quy tắc an toàn

- **Không thay nguyên liệu bằng đồ ăn.** Sữa chua, nước cốt chanh, bột nghệ đều làm sản phẩm nhanh hỏng hoặc gây kích ứng.
- **Không đoán.** Thiếu một nguyên liệu thì dừng lại, không bỏ qua và không tăng chất khác lên bù.
- **Thử trên da trước.** Thoa một ít ở mặt trong cánh tay, chờ 24 đến 48 giờ rồi mới dùng cho mặt hay môi.

## Mua nguyên liệu thế nào cho đỡ sai

- Chọn nơi ghi rõ tên INCI, số lô và hạn dùng.
- Hỏi phiếu phân tích của lô hàng. Nơi bán nghiêm túc sẽ có.
- Mua gói nhỏ nhất. Hai mẻ đầu chỉ dùng vài gam mỗi chất.
`,
      task: { text: 'Xem cách dùng từng dụng cụ, rồi gạch ra những món bạn đã có. Đăng nhập thì trang nhớ giúp và chỉ ra món còn thiếu.', label: 'Mở Dụng cụ và thao tác', href: '/equipment#bo-toi-thieu', minutes: 15 },
      quiz: [
        { ask: 'Vì sao dùng cồn 70 độ thay vì 90 độ để sát khuẩn?', options: ['Rẻ hơn', 'Bay chậm hơn nên đủ thời gian diệt khuẩn', 'Thơm hơn'], right: 1, why: 'Cồn 90 độ bay quá nhanh, chưa kịp thấm vào vi khuẩn.' },
        { ask: 'Công thức cần 0,9 g chất bảo quản, bạn chỉ có cân bếp bước 1 g. Nên làm gì?', options: ['Cân tròn 1 g', 'Ước lượng bằng thìa', 'Mua cân bước 0,01 g trước khi làm'], right: 2, why: 'Thiếu chất bảo quản thì sản phẩm hỏng, thừa thì dễ kích ứng và có thể vượt mức cho phép.' },
      ],
    },
    {
      id: 6,
      slug: 'me-dau-son-duong',
      title: 'Mẻ 1: son dưỡng môi, sản phẩm không có nước',
      seo: 'Làm son dưỡng môi tại nhà, mẻ đầu cho người mới',
      description: 'Làm son dưỡng môi sáp ong tại nhà cho người mới: bảng cân cho mẻ 50 g, bốn bước đun cách thuỷ, lỗi bơ bị sạn, son quá cứng hoặc quá mềm và cách sửa.',
      lead: 'Son dưỡng không có nước nên không cần chất bảo quản và không phải đo pH. Đây là mẻ dễ nhất để tập cân, tập đun cách thuỷ và tập thêm chất đúng nhiệt độ.',
      body: `
## Bảng cân

Công thức [Son dưỡng môi sáp ong](/recipes/son-duong-moi-sap-ong), mẻ 50 g:

| Nguyên liệu | Tỷ lệ | Mẻ 50 g | Vai trò |
| Dầu hạnh nhân ngọt | 29,5% | 14,75 g | Mềm, dễ lướt |
| Sáp ong | 25% | 12,5 g | Làm cứng thỏi son |
| Bơ hạt mỡ | 25% | 12,5 g | Giữ ẩm, dày môi |
| Dầu dừa | 20% | 10 g | Tan nhanh khi chạm môi |
| Vitamin E | 0,5% | 0,25 g | Giữ dầu khỏi ôi |

>! Dị ứng hạnh nhân, dừa hoặc sản phẩm từ ong thì không làm công thức này. Hãy chọn công thức khác trong [thư viện](/).

## Bốn bước

1. Sát khuẩn dụng cụ và hũ, để khô hẳn.
2. Cân bốn chất đầu vào một cốc, đun cách thuỷ tới khoảng 70 °C, khi mọi thứ tan trong.
3. Nhấc ra, chờ còn khoảng 60 °C rồi thêm vitamin E, khuấy đều.
4. Rót nhanh vào hũ, để đông ở nhiệt độ phòng rồi mới đậy nắp.

Đun cách thuỷ nghĩa là đặt cốc trong nồi nước nóng, không đặt cốc thẳng lên bếp. Đừng để nước bắn vào cốc.

## Lỗi hay gặp

| Dấu hiệu | Vì sao | Lần sau |
| Có hạt lợn cợn | Bơ hạt mỡ kết tinh lại khi nguội chậm | Đun tan hẳn, rót xong đặt hũ vào chỗ mát cho nguội nhanh |
| Quá cứng, khó thoa | Nhiều sáp | Bớt 2% sáp, thêm 2% dầu hạnh nhân |
| Quá mềm, chảy khi trời nóng | Ít sáp | Thêm 2% sáp, bớt 2% dầu hạnh nhân |
| Mùi dầu cũ | Dầu đã ôi từ trước | Ngửi dầu trước khi cân, thay chai mới |

Son có hạt vẫn dùng được, chỉ là thoa không mịn. Son có mùi ôi thì bỏ.

## Ghi lại ngay

Viết lên hũ: tên, ngày làm, cỡ mẻ. Bài 8 sẽ dùng tới. Trang công thức ước tính son giữ được khoảng 12 tháng ở nơi khô mát, nhưng mẻ đầu nên dùng sớm hơn và luôn ngửi trước khi thoa.
`,
      task: { text: 'Làm mẻ son theo từng bước trên điện thoại: trang hiện từng bước một, kèm số gam cho mẻ 50 g.', label: 'Làm mẻ son từng bước', href: '/recipes/son-duong-moi-sap-ong/make?batch=50', minutes: 45, login: 'lesson' },
      quiz: [
        { ask: 'Vì sao mẻ son này không cần chất bảo quản?', options: ['Vì có vitamin E', 'Vì công thức không có nước', 'Vì sáp ong diệt khuẩn'], right: 1, why: 'Vi khuẩn cần nước để sống. Vitamin E chỉ giữ dầu khỏi ôi, không phải chất bảo quản.' },
        { ask: 'Son quá mềm khi trời nóng. Lần sau nên chỉnh thế nào?', options: ['Thêm 2% sáp, bớt 2% dầu', 'Thêm vitamin E', 'Đun nóng hơn'], right: 0, why: 'Sáp quyết định độ cứng. Thêm chất này thì phải bớt chất khác để tổng vẫn là 100%.' },
      ],
    },
    {
      id: 7,
      slug: 'me-hai-toner',
      title: 'Mẻ 2: toner, chất bảo quản và pH',
      seo: 'Làm toner tại nhà: chất bảo quản và đo pH',
      description: 'Làm toner niacinamide 4% tại nhà: vì sao có nước thì phải có chất bảo quản, cách hoà tan đúng thứ tự, cách đo và chỉnh pH về khoảng 5,5 đến 6,5.',
      lead: 'Có nước là có vi khuẩn. Mẻ này tập ba kỹ năng cho mọi sản phẩm có nước: hoà tan đúng thứ tự, thêm đủ chất bảo quản và đưa pH về đúng khoảng.',
      body: `
## Bảng cân

Công thức [Toner niacinamide 4%](/recipes/toner-niacinamide-4), mẻ 50 g để thử lần đầu:

| Nguyên liệu | Tỷ lệ | Mẻ 50 g | Pha |
| Nước cất | 81% | 40,5 g | A |
| Nước cây phỉ | 10% | 5 g | A |
| Niacinamide | 4% | 2 g | A |
| Glycerin | 3% | 1,5 g | A |
| Panthenol | 1% | 0,5 g | A |
| Phenoxyethanol | 0,9% | 0,45 g | B |
| Ethylhexylglycerin | 0,1% | 0,05 g | B |

Nhiều nơi bán sẵn hỗn hợp phenoxyethanol và ethylhexylglycerin tỷ lệ 9:1. Dùng hỗn hợp đó thì cân 0,5 g, dễ và đúng hơn cân riêng 0,05 g.

## Các bước

1. Sát khuẩn dụng cụ và chai.
2. Hoà niacinamide, glycerin, panthenol vào nước cất, khuấy tới khi trong. Thêm nước cây phỉ.
3. Thêm chất bảo quản, khuấy kỹ tới khi không còn vệt dầu.
4. Đo pH, chỉnh về 5,5 đến 6,5.
5. Rót vào chai xịt hoặc chai nắp nhỏ giọt đã sát khuẩn.

## Đo và chỉnh pH

- Nhúng giấy pH một giây, chờ theo hướng dẫn trên hộp rồi so màu.
- Cao hơn 6,5 thì nhỏ từng giọt dung dịch axit citric pha loãng 20%, khuấy, đo lại sau mỗi lần.
- Trong khoảng 5,5 đến 6,5 thì dừng, không cần chỉnh thêm cho đẹp số.

Khoảng này vừa dễ chịu với da, vừa giữ niacinamide bền.

## Vì sao không được bỏ chất bảo quản

Nước cất, nước hoa hồng hay để tủ lạnh đều không thay được chất bảo quản. Toner nhiễm khuẩn có khi vẫn trong và không mùi trong những ngày đầu.

>! Không tăng chất bảo quản lên “cho chắc”. Phenoxyethanol chỉ được dùng tối đa 1%.

## Dùng thử

Thoa thử ở mặt trong cánh tay, chờ 24 đến 48 giờ. Không đỏ, không ngứa thì mới dùng cho mặt, mỗi ngày một lần trong tuần đầu.
`,
      task: { text: 'Làm mẻ toner theo từng bước. Lúc đo pH, nhớ ghi lại con số đọc được: bài sau cần tới nó.', label: 'Làm mẻ toner từng bước', href: '/recipes/toner-niacinamide-4/make?batch=50', minutes: 30, login: 'lesson' },
      quiz: [
        { ask: 'Bạn để toner không chất bảo quản trong tủ lạnh. Có an toàn không?', options: ['Có, lạnh diệt hết vi khuẩn', 'Không, lạnh chỉ làm vi khuẩn chậm lại', 'Có, nếu dùng nước cất'], right: 1, why: 'Vi khuẩn vẫn sinh sôi trong tủ lạnh, chỉ chậm hơn. Sản phẩm có nước luôn cần chất bảo quản.' },
        { ask: 'Đo được pH 7,5. Nên làm gì?', options: ['Để nguyên', 'Nhỏ từng giọt dung dịch axit citric, khuấy và đo lại', 'Thêm nước cất'], right: 1, why: 'Axit citric kéo pH xuống. Nhỏ từng giọt vì thừa một chút là pH tụt nhanh.' },
      ],
    },
    {
      id: 8,
      slug: 'theo-doi-me',
      title: 'Theo dõi mẻ và nhận ra dấu hiệu hỏng',
      seo: 'Theo dõi mẻ mỹ phẩm và dấu hiệu bị hỏng',
      description: 'Cách theo dõi mẻ mỹ phẩm tự làm sau 1, 4 và 12 tuần: ghi gì, dấu hiệu nào phải bỏ ngay, và cách biến một mẻ hỏng thành bài học cho mẻ sau.',
      lead: 'Mẻ đẹp ngày đầu chưa nói lên điều gì. Xem lại sau 1, 4 và 12 tuần mới biết công thức có bền không, và đó cũng là thứ phân biệt người làm nghiêm túc với người làm cho vui.',
      body: `
## Xem gì, vào lúc nào

| Lúc | Xem gì | Vì sao |
| Tuần 1 | Tách lớp, vón cục, mùi lạ | Lỗi cân hoặc lỗi khuấy hiện sớm |
| Tuần 4 | pH, màu, mùi | Hoạt chất và chất bảo quản bắt đầu lộ vấn đề |
| Tuần 12 | Tất cả, thêm đốm mốc | Biết mẻ có qua được một mùa không |

Giữ lại một lọ nhỏ không dùng tới, để ở chỗ bình thường trong nhà. Lọ đó cho biết công thức bền thế nào, không lẫn với vi khuẩn từ tay bạn.

## Bỏ ngay khi thấy

- Đốm mốc, váng trên mặt, bọt khí hoặc chai phồng.
- Mùi chua hoặc mùi lạ.
- Đổi màu rõ mà bạn không giải thích được.
- Tách lớp, lắc hoặc khuấy lại không hết.

>! Không vớt phần mốc ra để dùng tiếp. Vi khuẩn đã có ở cả lọ.

## Ghi thế nào cho có ích

Mỗi mẻ cần năm dòng: công thức, số gam cân thật, pH, ngày làm và nhận xét từng lần xem. Khi mẻ sau khác mẻ trước, bạn có chỗ để so.

Nhật ký còn có giá trị về sau. Khi nói chuyện với xưởng, cửa hàng hay người tuyển việc, vài mẻ có số liệu nói thay bạn tốt hơn mọi lời giới thiệu.

## Mẻ hỏng thì học được gì

1. Ghi lại dấu hiệu và ngày thấy, chụp một tấm ảnh.
2. Đoán một nguyên nhân, đừng đoán ba.
3. Làm lại mẻ 50 g, chỉ đổi đúng chỗ đó.
4. Vẫn không rõ thì đăng ảnh và bảng cân lên [Cộng đồng](/community) để hỏi.
`,
      task: { text: 'Ghi mẻ vừa làm. Ô công thức điền sẵn toner, làm son thì chọn lại. Trang tự hẹn ngày xem lại sau 1, 4 và 12 tuần.', label: 'Ghi mẻ của tôi', href: '/my/batches?recipe=toner-niacinamide-4#them-me', minutes: 5, login: 'lesson' },
      quiz: [
        { ask: 'Toner có một đốm mốc nhỏ trên mặt. Nên làm gì?', options: ['Vớt ra rồi dùng tiếp', 'Thêm chất bảo quản', 'Bỏ cả lọ'], right: 2, why: 'Đốm mốc nhìn thấy chỉ là phần nổi. Thêm chất bảo quản lúc này không làm sạch lại được.' },
        { ask: 'Mẻ kem bị tách lớp, bạn nghi ba nguyên nhân. Lần sau nên làm gì?', options: ['Sửa cả ba cùng lúc', 'Sửa một chỗ, giữ nguyên phần còn lại', 'Đổi sang công thức khác'], right: 1, why: 'Sửa nhiều thứ cùng lúc thì dù hết lỗi bạn cũng không biết nhờ đâu.' },
      ],
    },
  ],
}
