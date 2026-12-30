import type { Stage } from './types.ts'

export const STAGE_3: Stage = {
  key: 'huong-di',
  title: 'Từ biết làm tới có hướng đi',
  when: 'Tuần 4',
  gain: 'Tự chỉnh được một công thức, tính được giá vốn, biết luật đòi hỏi gì, và chọn được một hướng đi vừa sức.',
  lessons: [
    {
      id: 9,
      slug: 'chinh-cong-thuc',
      title: 'Chỉnh một công thức cho riêng mình',
      seo: 'Cách chỉnh công thức mỹ phẩm cho riêng mình',
      description: 'Cách chỉnh một công thức mỹ phẩm có sẵn mà không làm hỏng: đổi một chất mỗi lần, giữ tổng 100%, thử trên máy trước khi cân thật và ghi thành phiên bản.',
      lead: 'Đừng viết công thức từ trang trắng. Lấy một công thức đã chạy, đổi đúng một thứ, thử trên máy trước rồi mới cân. Đó cũng là cách phòng nghiên cứu làm việc.',
      body: `
## Quy tắc một thay đổi

Mỗi lần chỉ đổi một chất hoặc một tỷ lệ. Đổi hai thứ cùng lúc thì mẻ có khác đi bạn cũng không biết nhờ đâu.

## Ví dụ: toner ẩm hơn

Bạn thấy toner ở bài 7 hơi khô. Tăng glycerin từ 3% lên 5%, bớt nước đúng 2% để tổng vẫn là 100%:

| Nguyên liệu | Bản cũ | Bản mới |
| Nước cất | 81% | 79% |
| Glycerin | 3% | 5% |
| Các chất còn lại | 16% | 16% |

Nước là chất để bù. Trong sản phẩm có nước, thêm hay bớt gì thì gần như luôn trừ vào nước.

## Chất nào đổi được, chất nào không

- **Đổi thoải mái:** dầu nền này sang dầu nền khác có độ nhẹ tương tự, thêm hoặc bớt chất giữ ẩm trong mức thường dùng.
- **Đổi có tính toán:** hoạt chất, chất làm đặc, chất nhũ hoá. Phải xem lại pH và chất đi kèm.
- **Không bớt:** chất bảo quản. Không vượt mức tối đa của bất kỳ chất nào.

## Thử trên máy trước

[Phòng pha chế](/lab) tính lại ngay khi bạn đổi một con số, và báo khi:

- Tổng khác 100%.
- Một chất vượt liều hoặc vượt giới hạn.
- Hai chất kìm nhau, hoặc cần hai khoảng pH khác nhau.
- Có nước mà thiếu chất bảo quản, hoặc pH nằm ngoài khoảng chất bảo quản còn tác dụng.

Hết cảnh báo đỏ rồi mới đáng cân thật. Trang chỉ kiểm được những gì tính được bằng số, còn cảm giác trên da và độ bền thì phải làm mẻ mới biết.

## Đặt tên phiên bản

Ghi “toner 1.0”, “toner 1.1 thêm glycerin”. Sau vài tháng, bạn sẽ cảm ơn chính mình vì đã ghi.
`,
      task: { text: 'Toner ở bài 7 mở sẵn trong Phòng pha chế. Đổi glycerin lên 5%, bớt nước còn 79% rồi xem điểm hợp da và cảnh báo thay đổi ra sao. Không cần tài khoản.', label: 'Mở toner trong Phòng pha chế', href: '/lab?recipe=toner-niacinamide-4', minutes: 15 },
      quiz: [
        { ask: 'Bạn thêm 1% panthenol vào toner. Phải làm gì với nước?', options: ['Bớt 1% nước', 'Giữ nguyên nước', 'Bớt 1% chất bảo quản'], right: 0, why: 'Tổng luôn là 100%, và nước là chất để bù. Chất bảo quản thì không bớt.' },
        { ask: 'Phòng pha chế không báo lỗi nào. Công thức đã chắc chắn bền chưa?', options: ['Rồi', 'Chưa, còn phải làm mẻ và theo dõi', 'Chỉ cần đổi chai đẹp hơn'], right: 1, why: 'Trang kiểm được phần tính bằng số. Tách lớp hay đổi mùi thì chỉ thời gian mới trả lời.' },
      ],
    },
    {
      id: 10,
      slug: 'gia-von-gia-ban',
      title: 'Tính giá vốn, và vì sao nguyên liệu chỉ là phần nhỏ',
      seo: 'Cách tính giá vốn và giá bán mỹ phẩm',
      description: 'Cách tính giá vốn một lọ mỹ phẩm: nguyên liệu, bao bì, hao hụt, công làm, chi phí giấy tờ chia cho số lọ, rồi tính ngược ra giá bán không bị lỗ.',
      lead: 'Nguyên liệu trong một lọ toner thường rẻ hơn bạn nghĩ. Bao bì, công làm, kiểm nghiệm và phí bán hàng mới là phần quyết định lời hay lỗ.',
      body: `
> Mọi số tiền trong bài này là giá giả định để tập tính. Hãy thay bằng giá bạn thật sự mua.

## Bước 1: tiền nguyên liệu

Lấy số gam nhân với giá mỗi kg rồi chia 1.000. Với 100 g toner niacinamide 4%:

| Nguyên liệu | Số gam | Giá giả định mỗi kg | Thành tiền |
| Nước cất | 81 | 10.000 đ | 810 đ |
| Nước cây phỉ | 10 | 300.000 đ | 3.000 đ |
| Niacinamide | 4 | 1.000.000 đ | 4.000 đ |
| Glycerin | 3 | 100.000 đ | 300 đ |
| Panthenol | 1 | 1.500.000 đ | 1.500 đ |
| Chất bảo quản | 1 | 800.000 đ | 800 đ |
| Cộng | 100 | | 10.410 đ |

## Bước 2: những thứ hay bị quên

| Khoản cho một lọ | Giả định | Thành tiền |
| Nguyên liệu | Như trên | 10.410 đ |
| Hao hụt | 5% nguyên liệu dính cốc, đổ, cân thừa | 520 đ |
| Chai và nhãn | | 10.000 đ |
| Công của bạn | 10 phút, 30.000 đ một giờ | 5.000 đ |
| Kiểm nghiệm, công bố, giấy tờ | 10.000.000 đ chia cho 500 lọ | 20.000 đ |
| Cộng | | 45.930 đ |

Nguyên liệu chưa tới một phần tư. Khoản giấy tờ chia cho càng ít lọ thì mỗi lọ càng gánh nặng: chỉ bán 100 lọ thì khoản đó là 100.000 đ một lọ.

## Bước 3: tính ngược ra giá bán

Giá bán = tổng chi phí ÷ (1 − phí bán hàng − lãi).

Phí sàn, quảng cáo, đổi trả giả định là 20% và bạn muốn lãi 20%: 45.930 ÷ 0,6 = 76.550 đ, làm tròn 77.000 đ.

Cộng thêm 20% vào giá vốn là cách tính sai hay gặp. Làm vậy, phí bán hàng ăn hết phần lãi.

## Câu hỏi quan trọng hơn phép tính

Bao nhiêu người sẽ mua lọ thứ hai? Nếu chưa trả lời được thì đừng đặt 500 lọ. Hãy bắt đầu bằng việc cho người thân dùng thử và hỏi thật.

Bài này để bạn biết đọc một con số giá, không phải lời mời bán hàng pha ở bếp. Bài sau nói về giấy tờ.
`,
      task: { text: 'Mở mẻ toner, xuống mục Giá vốn và bộ kit. Nhập giá bạn mua ngoài chợ hoặc trên mạng để thấy chất nào tốn nhất trong mẻ.', label: 'Tính giá vốn mẻ toner', href: '/lab?recipe=toner-niacinamide-4#gia-von', minutes: 20, login: 'lab-cost' },
      quiz: [
        { ask: 'Chi phí một lọ là 60.000 đ, phí bán hàng 20%, muốn lãi 20%. Giá bán tối thiểu là bao nhiêu?', options: ['72.000 đ', '84.000 đ', '100.000 đ'], right: 2, why: '60.000 chia cho (1 − 0,2 − 0,2) bằng 100.000 đ.' },
        { ask: 'Vì sao làm ít lọ thì giá vốn mỗi lọ cao?', options: ['Nguyên liệu đắt hơn hẳn', 'Chi phí kiểm nghiệm, giấy tờ chia cho ít lọ', 'Chai nhỏ hơn'], right: 1, why: 'Đây là chi phí cố định: 100 lọ hay 1.000 lọ vẫn phải trả gần như nhau.' },
      ],
    },
    {
      id: 11,
      slug: 'giay-to-khi-ban',
      title: 'Từ bếp tới bán hàng: giấy tờ và gia công',
      seo: 'Bán mỹ phẩm tự làm cần giấy tờ gì',
      description: 'Muốn bán mỹ phẩm tự làm thì cần gì: đăng ký kinh doanh, nơi sản xuất đủ điều kiện, phiếu công bố, hồ sơ PIF. Vì sao người mới nên gia công tại xưởng.',
      lead: 'Pha cho mình dùng thì không cần giấy tờ. Bán ra, dù chỉ một lọ, thì sản phẩm phải làm ở nơi đủ điều kiện và có số công bố trước. Người mới thường thuê xưởng gia công.',
      body: `
## Ranh giới nằm ở đâu

| Bạn làm gì | Cần công bố không |
| Dùng cho mình, cho người nhà | Không |
| Bán trên mạng, bán cho bạn bè | Có |
| Tặng kèm khi khách mua hàng | Nên coi là có |
| Dùng cho khách ở spa | Nên coi là có |

Cơ quan quản lý đã yêu cầu các nền tảng gỡ quảng cáo mỹ phẩm tự chế chưa có số công bố. Vì vậy đừng thử thị trường bằng cách đăng bán vài lọ.

## Bốn thứ phải có

1. **Đăng ký kinh doanh** có ngành nghề phù hợp.
2. **Nơi sản xuất đủ điều kiện:** người phụ trách có chuyên môn, nhà xưởng, kho riêng, quy trình và hồ sơ. Bếp gia đình gần như không đáp ứng được.
3. **Phiếu công bố** cho từng sản phẩm, nộp trước khi bán.
4. **Hồ sơ PIF** để cơ quan kiểm tra xem bất cứ lúc nào.

Bài blog [Bán mỹ phẩm handmade cần giấy tờ gì](/blog/ban-my-pham-handmade-can-giay-to-gi) nói kỹ từng mục.

## Con đường vừa sức: gia công

Xưởng có giấy phép sản xuất theo công thức hoặc yêu cầu của bạn. Trước khi đặt cọc, hỏi năm câu:

- Giấy chứng nhận đủ điều kiện sản xuất còn hiệu lực không?
- Ai đứng tên công bố và ai chịu trách nhiệm khi có sự cố?
- Công thức thuộc về ai?
- Có kết quả kiểm nghiệm vi sinh cho từng lô không?
- Số lượng ít nhất mỗi lần đặt là bao nhiêu?

Người mang theo công thức rõ ràng và nhật ký mẻ sẽ được xưởng nói chuyện khác với người chỉ mang ý tưởng.

## Ghi nhãn và quảng cáo

Không ghi “trị”, “chữa”, “đặc trị”, “thay thuốc”. Không dùng hình ảnh hay lời của bác sĩ để quảng cáo mỹ phẩm.

>! Quy định sắp đổi. Bộ Y tế đang làm nghị định mới về quản lý mỹ phẩm, bản dự thảo đề xuất hiệu lực từ 31/12/2026. Ngày 27/12/2026 OpenCosmetic chưa thấy bản ban hành. Hãy hỏi Sở Y tế nơi bạn ở trước khi nộp hồ sơ.
`,
      task: { text: 'Xem một bộ hồ sơ PIF gồm những mục nào. Bạn chưa cần làm, chỉ cần biết mình sẽ phải chuẩn bị gì nếu chọn hướng này.', label: 'Xem hồ sơ PIF', href: '/my/pif', minutes: 10, login: 'lesson' },
      quiz: [
        { ask: 'Bán 5 lọ toner tự pha cho đồng nghiệp có cần công bố không?', options: ['Không, vì ít', 'Có, bán là đưa ra lưu thông', 'Chỉ cần nếu bán trên mạng'], right: 1, why: 'Quy định không chia theo số lượng hay nơi bán.' },
        { ask: 'Người mới muốn có thương hiệu riêng thường nên chọn cách nào?', options: ['Tự mở xưởng ngay', 'Gia công tại xưởng có giấy phép', 'Pha ở bếp rồi xin giấy sau'], right: 1, why: 'Xưởng đã có nhà xưởng, người phụ trách và giấy chứng nhận. Bạn tập trung vào công thức và khách hàng.' },
      ],
      links: [
        ['Nghị định 93/2016/NĐ-CP về điều kiện sản xuất mỹ phẩm', 'https://luatvietnam.vn/y-te/nghi-dinh-93-2016-nd-cp-chinh-phu-106876-d1.html'],
        ['Công văn 1456/QLD-MP năm 2025 tăng cường quản lý mỹ phẩm tự chế', 'https://thuvienphapluat.vn/cong-van/The-thao-Y-te/Cong-van-1456-QLD-MP-2025-tang-cuong-quan-ly-my-pham-tu-che-659358.aspx'],
        ['Lộ trình đề xuất trong dự thảo nghị định quản lý mỹ phẩm, Thư viện Pháp luật, 29/5/2026', 'https://thuvienphapluat.vn/hoi-dap-phap-luat/bo-y-te-de-xuat-lo-trinh-thuc-hien-quan-ly-my-pham-moi-nhat-ra-sao-138092415.html'],
      ],
    },
    {
      id: 12,
      slug: 'chon-huong-di',
      title: 'Bốn hướng đi, dùng AI làm trợ lý và kế hoạch 30 ngày',
      seo: 'Học xong tự pha mỹ phẩm thì đi hướng nào',
      description: 'Bốn hướng đi sau khi biết tự pha mỹ phẩm, mỗi hướng cần gì và rủi ro ra sao; cách để AI làm trợ lý mà không bị nó dẫn sai, và kế hoạch 30 ngày tiếp theo.',
      lead: 'Không phải ai học xong cũng nên bán mỹ phẩm. Hãy chọn một hướng hợp với tiền, thời gian và tính cách của bạn, rồi thử 30 ngày trước khi bỏ thêm vốn.',
      body: `
## Bốn hướng đi

| Hướng | Cần thêm gì | Tiền ban đầu | Rủi ro chính |
| Dùng cho nhà mình | Đều tay, ghi chép | Ít | Chán giữa chừng |
| Kể lại việc học, làm nội dung | Điện thoại, chịu đăng đều | Ít | Lâu có người xem, dễ nói quá |
| Đi làm trong ngành: cửa hàng nguyên liệu, lớp dạy, spa, xưởng | Nhật ký mẻ, hiểu nhãn và quy định | Gần như không | Thường cần học thêm chuyên môn |
| Thương hiệu nhỏ qua xưởng gia công | Vốn, khách thử thật, giấy tờ | Nhiều | Tồn hàng, giấy tờ, cạnh tranh |

Đi từ trên xuống là cách ít rủi ro nhất: hướng trước cho bạn vốn liếng để thử hướng sau. OpenCosmetic không có số liệu thu nhập cho từng hướng nên không đưa ra con số nào.

Làm nội dung mà được trả tiền hoặc được tặng sản phẩm thì phải nói rõ đó là quảng cáo.

## Để AI làm trợ lý

| Nên giao cho AI | Đừng tin AI |
| Viết nháp bài đăng, mô tả sản phẩm | Phần trăm từng chất |
| Soạn câu hỏi để hỏi xưởng, hỏi khách | Khoảng pH và nhiệt độ |
| Tóm tắt một bài dài, dịch tài liệu | Giới hạn pháp lý, chất bị cấm |
| Gợi ý tên, lên lịch đăng bài | Lời khuyên khi da đang kích ứng |

AI viết công thức nghe rất trơn tru, kể cả khi tổng chỉ có 92% hoặc quên chất bảo quản. Có công thức từ AI thì nhập vào [Phòng pha chế](/lab) để kiểm trước, đừng cân ngay.

## 30 ngày tiếp theo

1. **Tuần 1:** chọn đúng một hướng ở bảng trên, viết ra lý do.
2. **Tuần 2:** làm mẻ thứ ba, lần này là công thức bạn tự chỉnh.
3. **Tuần 3:** cho ba người dùng thử nhãn, công thức hoặc bài viết của bạn. Hỏi họ chưa thích ở đâu, đừng chỉ hỏi có thích không.
4. **Tuần 4:** xem lại số giờ và số tiền đã bỏ ra. Tiếp tục, đổi hướng hay dừng đều là kết quả tốt.

Mỹ phẩm chỉ đưa cho người khác thử khi họ biết rõ thành phần, không dị ứng với chất nào trong đó, và đã thử trên vùng da nhỏ.

## Khi nào nên dừng

- Chi quá mức bạn đặt ra ở bài 1.
- Phải vay để làm tiếp.
- Bạn không còn thấy vui khi làm mẻ mới.

Dừng lúc đó không phải thất bại. Bạn vẫn giữ được kỹ năng đọc nhãn cho cả nhà.
`,
      task: { text: 'Kể mẻ đầu tiên của bạn trong Cộng đồng: làm gì, vướng ở đâu, mẻ sau định đổi gì. Người đi sau sẽ học được từ đó.', label: 'Đăng bài đầu tiên', href: `/community/new?c=discussion&title=${encodeURIComponent('Mẻ đầu tiên của tôi')}`, minutes: 15, login: 'post' },
      quiz: [
        { ask: 'AI đưa cho bạn một công thức kem trông rất hợp lý. Việc đầu tiên nên làm là gì?', options: ['Cân ngay một mẻ 500 g', 'Nhập vào Phòng pha chế để kiểm tổng, liều, pH và bảo quản', 'Đăng lên mạng'], right: 1, why: 'AI không chịu trách nhiệm khi công thức sai. Kiểm bằng số trước, rồi làm mẻ nhỏ.' },
        { ask: 'Dấu hiệu nào cho thấy nên dừng lại?', options: ['Mẻ thứ hai bị tách lớp', 'Phải vay tiền để làm tiếp', 'Có người góp ý chưa thích'], right: 1, why: 'Mẻ hỏng và lời góp ý là một phần của việc học. Vay tiền cho một thứ chưa có khách thì không.' },
      ],
    },
  ],
}
