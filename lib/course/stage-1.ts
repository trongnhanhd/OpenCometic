import type { Stage } from './types.ts'

export const STAGE_1: Stage = {
  key: 'hieu',
  title: 'Hiểu thứ mình bôi lên da',
  when: 'Tuần 1',
  gain: 'Đọc được bảng thành phần của lọ đang dùng và biết một công thức gồm những gì. Chỉ cần điện thoại, chưa phải mua gì.',
  lessons: [
    {
      id: 1,
      slug: 'ai-thay-viec-va-nghe-tay',
      title: 'AI đang làm thay việc gì, và vì sao nên có thêm một nghề tay',
      seo: 'AI làm thay việc gì, vì sao học thêm nghề tay',
      description: 'Bao nhiêu việc làm ở Việt Nam bị AI chạm tới, nhóm nào chịu nhiều nhất, và vì sao học thêm một nghề làm bằng tay là cách chuẩn bị vừa sức khi đang đi làm.',
      lead: 'AI đang nhận bớt việc giấy tờ, nhập liệu, soạn thảo. Phần lớn công việc sẽ đổi cách làm chứ không biến mất ngay, nên bạn còn thời gian để học thêm một nghề cần đôi tay.',
      body: `
## Con số ở Việt Nam

Tổ chức Lao động Quốc tế công bố tháng 4/2026:

- Khoảng 11,5 triệu người, tức cứ năm người đi làm thì có một, đang làm nghề mà AI có thể chạm tới.
- Văn thư và hỗ trợ hành chính là nhóm chịu nhiều nhất. Theo ngành thì có tài chính, bảo hiểm, buôn bán và thông tin.
- Khoảng 1 triệu người làm việc theo khuôn mẫu, dễ bị thay hẳn. Con số này chưa tới 2% lực lượng lao động.

Cũng báo cáo đó cho rằng khả năng cao nhất là công việc đổi cách làm, không phải mất việc hàng loạt. Nói cách khác: đáng để chuẩn bị, chưa phải lúc hoảng.

## Vì sao là một nghề tay

| Việc | AI giúp được | Phần vẫn cần bạn |
| Viết công thức | Gợi ý nhanh một danh sách chất | Cân, khuấy, đo pH, sửa khi kem tách lớp |
| Đánh giá sản phẩm | Tóm tắt lời quảng cáo | Thoa lên da, ngửi, theo dõi nhiều tuần |
| Tư vấn cho người khác | Trả lời câu hỏi chung | Nhìn làn da thật, nhớ hoàn cảnh từng người |
| Chịu trách nhiệm | Không | Đứng tên sản phẩm, trả lời khi có sự cố |

Bảng này là nhận định của ban biên tập, không phải số đo. Ngành mỹ phẩm cũng dùng AI, nhưng một lọ kem vẫn phải có người pha và người chịu trách nhiệm.

## Khoá này giúp gì

- Đọc được bảng thành phần của lọ mỹ phẩm đang dùng.
- Tự pha hai sản phẩm cho mình: son dưỡng môi và toner.
- Tính được giá vốn, và biết cần giấy tờ gì nếu sau này muốn bán.

## Khoá này không hứa gì

- Không hứa việc làm, không hứa thu nhập, không cấp chứng chỉ.
- Không khuyên bạn nghỉ việc hay vay tiền để học. Đang có việc thì cứ giữ việc.
- Mẻ pha ở bếp chỉ để mình và người nhà dùng. Muốn bán thì phải làm ở nơi đủ điều kiện sản xuất, xem [bài 11](/khoa-hoc/giay-to-khi-ban).

## Học thế nào cho vừa sức

1. Mỗi tuần ba bài, mỗi bài vài phút đọc rồi làm một việc nhỏ.
2. Bốn bài đầu không tốn tiền. Hãy học xong rồi mới quyết định mua dụng cụ.
3. Đặt trước một mức chi bạn mất cũng không sao, và dừng khi chạm mức đó.

> Vừa nghỉ việc? Hỏi trợ cấp thất nghiệp trước đã. Người đã đóng bảo hiểm thất nghiệp có 3 tháng kể từ ngày chấm dứt hợp đồng để nộp hồ sơ, và có thể được hỗ trợ thêm học phí học nghề.
`,
      task: { text: 'Chọn một lọ mỹ phẩm bạn dùng mỗi ngày và chụp lại bảng thành phần sau lưng lọ. Bài sau cần tới nó. Muốn biết trang đọc nhãn ra sao thì mở kết quả mẫu.', label: 'Xem kết quả mẫu', href: '/giai-ma-nhan?mau=1#ket-qua', minutes: 5 },
      quiz: [
        { ask: 'Theo Tổ chức Lao động Quốc tế, nhóm nghề nào ở Việt Nam bị AI chạm tới nhiều nhất?', options: ['Thợ thủ công', 'Văn thư, hỗ trợ hành chính', 'Nông dân'], right: 1, why: 'Gần hai phần ba nhóm này làm những nghề có tác vụ dễ bị tự động hoá nhất.' },
        { ask: 'Học xong khoá này bạn có được bán son tự pha ở bếp không?', options: ['Có, nếu bán ít', 'Có, nếu chỉ bán cho bạn bè', 'Không, phải làm ở nơi đủ điều kiện và công bố trước'], right: 2, why: 'Quy định không chia theo số lượng hay người mua. Bài 11 nói rõ từng bước.' },
      ],
      links: [
        ['Trí tuệ nhân tạo tạo sinh có thể làm thay đổi hàng triệu việc làm ở Việt Nam, Tổ chức Lao động Quốc tế, 16/4/2026', 'https://www.ilo.org/vi/resource/tin-t%E1%BB%A9c/generative-ai-could-transform-millions-jobs-viet-nam-new-ilo-brief-shows'],
        ['Chế độ bảo hiểm thất nghiệp mới nhất 2026, Thư viện Pháp luật', 'https://thuvienphapluat.vn/lao-dong-tien-luong/che-do-bao-hiem-that-nghiep-moi-nhat-2026-61818.html'],
        ['Chế độ cho người thất nghiệp theo Luật Việc làm 2025, Tạp chí Luật sư Việt Nam', 'https://lsvn.vn/nguoi-that-nghiep-duoc-huong-nhung-che-do-nao-theo-luat-viec-lam-2025-a170703.html'],
      ],
    },
    {
      id: 2,
      slug: 'doc-bang-thanh-phan',
      title: 'Đọc bảng thành phần trong 5 phút',
      seo: 'Cách đọc bảng thành phần mỹ phẩm trong 5 phút',
      description: 'Cách đọc bảng thành phần mỹ phẩm cho người mới: thứ tự nói lên điều gì, mốc 1% nằm ở đâu, tên INCI là gì và ba câu hỏi để hiểu một lọ bất kỳ.',
      lead: 'Chất đứng trước nhiều hơn chất đứng sau, cho tới mốc 1%. Chỉ cần xem năm tên đầu, tìm mốc 1%, rồi tìm hương liệu là bạn đã hiểu phần chính của một lọ.',
      body: `
## Thứ tự nói lên điều gì

Quy định ghi nhãn buộc hãng xếp thành phần từ nhiều tới ít. Riêng những chất dưới 1% được xếp theo thứ tự nào cũng được, miễn là đứng sau các chất trên 1%.

Vì vậy một chất đứng gần cuối có thể có rất ít, dù tên nó in to ở mặt trước lọ.

## Tìm mốc 1%

Nhãn không ghi phần trăm, nhưng có vài chất giúp bạn đoán. **Phenoxyethanol** là chất bảo quản hay gặp và chỉ được dùng tối đa 1%. Chất nào đứng sau nó thường cũng từ 1% trở xuống.

Thử với một nhãn OpenCosmetic tự soạn:

| Vị trí | Chất | Nói lên điều gì |
| 1 | Aqua | Nước, phần nhiều nhất |
| 2 | Glycerin | Chất giữ ẩm chính |
| 3 đến 5 | Niacinamide, Dimethicone, Silica | Hoạt chất và cảm giác khi thoa |
| Mốc 1% | Phenoxyethanol | Chất bảo quản |
| Sau mốc | Chiết xuất trà xanh, Parfum, Linalool | Có rất ít; hai tên cuối là hương |

## Tên INCI là gì

Đó là tên quốc tế của nguyên liệu, giống nhau ở mọi nước. Vài tên gặp nhiều:

- **Aqua** là nước. **Parfum** hoặc **Fragrance** là hương liệu.
- **Tocopherol** là vitamin E. **Panthenol** là vitamin B5. **Niacinamide** là vitamin B3.
- Tên Latin như **Centella Asiatica Extract** là chiết xuất cây, ở đây là rau má.

Gặp tên lạ thì tra ở [Danh mục INCI](/giai-ma-nhan/danh-muc).

## Ba câu hỏi cho mọi lọ

1. Năm chất đầu là gì? Đó là phần lớn những gì bạn trả tiền.
2. Chất được quảng cáo đứng trước hay sau mốc 1%?
3. Có hương liệu, cồn hay chất mình từng bị kích ứng không?

> Đứng sau mốc 1% không có nghĩa là vô ích. Nhiều chất như axit hyaluronic hay retinol vốn chỉ dùng liều nhỏ.
`,
      task: { text: 'Dán bảng thành phần của lọ bạn đã chụp ở bài 1, hoặc quét thẳng từ ảnh. Trang cho biết từng chất làm gì, chất nào đáng chú ý và hợp với loại da nào. Chưa có nhãn thì đọc thử [kết quả mẫu](/giai-ma-nhan?mau=1#ket-qua).', label: 'Phân tích nhãn của tôi', href: '/giai-ma-nhan', minutes: 10 },
      quiz: [
        { ask: 'Trên nhãn, retinol đứng sau phenoxyethanol. Điều này thường có nghĩa là gì?', options: ['Retinol nhiều hơn 1%', 'Retinol từ 1% trở xuống', 'Lọ này không có retinol'], right: 1, why: 'Phenoxyethanol tối đa 1%, nên chất đứng sau nó thường cũng từ 1% trở xuống. Với retinol, liều nhỏ là bình thường.' },
        { ask: '“Parfum” trên nhãn là gì?', options: ['Hương liệu', 'Chất bảo quản', 'Chất chống nắng'], right: 0, why: 'Đây là tên chung cho cả hỗn hợp hương. Da nhạy cảm nên để ý tên này trước tiên.' },
      ],
      links: [
        ['Nội dung bắt buộc phải ghi trên nhãn mỹ phẩm, theo Điều 18 Thông tư 06/2011', 'https://luathoanganh.vn/y-te-duoc/noi-dung-bat-buoc-phai-ghi-tren-nhan-lha11234.html'],
        ['Thông tư 06/2011/TT-BYT về quản lý mỹ phẩm', 'https://thuvienphapluat.vn/van-ban/thuong-mai/thong-tu-06-2011-tt-byt-quan-ly-my-pham-118432.aspx'],
      ],
    },
    {
      id: 3,
      slug: 'chat-can-chu-y',
      title: 'Chất cấm, chất có giới hạn và chất dễ kích ứng',
      seo: 'Chất cấm và chất dễ kích ứng trong mỹ phẩm',
      description: 'Phân biệt ba nhóm chất cần chú ý trong mỹ phẩm: chất cấm, chất có giới hạn và chất dễ kích ứng. Cách nhận ra kem trộn và cách tra quy định trong một phút.',
      lead: 'Không phải tên lạ nào cũng đáng sợ. Có chất cấm hẳn, có chất chỉ được dùng tới một mức, và có chất hợp pháp nhưng da bạn không chịu. Ba nhóm này cần ba cách xử lý khác nhau.',
      body: `
## Ba nhóm, ba cách xử lý

| Nhóm | Ví dụ | Bạn nên làm gì |
| Cấm | Corticoid, hydroquinone, tretinoin, clotrimazole | Ngừng dùng, không tự pha |
| Có giới hạn | Axit salicylic, axit kojic, phenoxyethanol | Xem mức tối đa theo loại sản phẩm |
| Hợp pháp nhưng dễ kích ứng | Hương liệu, tinh dầu, cồn, axit nồng độ cao | Thử ở vùng da nhỏ trước |

Corticoid, tretinoin, clotrimazole là thuốc. Dùng thuốc phải theo chỉ định của bác sĩ, không trộn vào mỹ phẩm.

## Dấu hiệu của kem trộn

- Hứa trắng hoặc hết mụn sau vài ngày.
- Không có bảng thành phần, hoặc chỉ ghi chung chung “thảo dược”.
- Không có tên và địa chỉ đơn vị chịu trách nhiệm.
- Ngừng dùng vài ngày thì da đỏ, ngứa, nổi mụn nhiều hơn trước.

>! Đang dùng một loại kem có dấu hiệu này và da đỏ khi ngừng? Hãy đi khám da liễu, mang theo lọ kem. Đừng tự thay bằng sản phẩm khác.

## Giới hạn không giống nhau ở mọi sản phẩm

Cùng một chất, mức cho phép ở kem lưu trên da và sữa rửa mặt có thể khác nhau, vì một bên ở lại cả ngày còn một bên rửa đi ngay. Vì vậy khi phân tích nhãn, trang luôn hỏi sản phẩm lưu trên da hay rửa trôi.

Danh mục cũng đổi theo năm. Bài [chất bị cấm và giới hạn năm 2026](/blog/chat-bi-cam-gioi-han-trong-my-pham-2026) ghi các thay đổi mới nhất.

## Số công bố không phải giấy khen

Mỹ phẩm bán hợp pháp ở Việt Nam phải có số tiếp nhận phiếu công bố. Con số này chỉ cho biết hãng đã khai báo và tự chịu trách nhiệm, không chứng nhận sản phẩm tốt hay an toàn với da bạn.

## Tra một chất trong một phút

1. Mở [Danh mục INCI](/giai-ma-nhan/danh-muc), gõ tên chất đúng như trên nhãn.
2. Nhìn cột Lưu ý. Chất bị cấm được ghi “Không dùng được”.
3. Bấm vào tên chất để đọc liều thường dùng, cảnh báo và nơi có giới hạn, ví dụ [axit kojic](/ingredients/ing_kojic_acid).

Danh mục chưa có đủ mọi chất trên đời. Không tìm thấy tên thì chưa thể kết luận là an toàn.
`,
      task: { text: 'Tra [hydroquinone](/giai-ma-nhan/danh-muc?q=hydroquinone) để thấy một chất không dùng được trông ra sao, rồi xem giới hạn của [axit salicylic](/ingredients/ing_salicylic_acid). Xong thì tra chất đáng chú ý trong lọ của bạn ở bài 2.', label: 'Tra tên một chất', href: '/giai-ma-nhan/danh-muc', minutes: 10 },
      quiz: [
        { ask: 'Lọ kem có số tiếp nhận phiếu công bố. Điều đó chứng minh gì?', options: ['Bộ Y tế đã kiểm tra và khen sản phẩm tốt', 'Hãng đã khai báo và tự chịu trách nhiệm', 'Kem hợp với mọi loại da'], right: 1, why: 'Số công bố là thủ tục khai báo trước khi bán, không phải chứng nhận chất lượng.' },
        { ask: 'Clotrimazole có được dùng trong mỹ phẩm không?', options: ['Được, tối đa 1%', 'Được ở sản phẩm rửa trôi', 'Không, đây là thuốc và đã bị cấm trong mỹ phẩm'], right: 2, why: 'Clotrimazole là thuốc chống nấm, không được có trong mỹ phẩm từ 29/4/2026.' },
      ],
      links: [
        ['Cập nhật quy định về các chất dùng trong mỹ phẩm sau kỳ họp ACC 43, ACSB 43', 'https://viraf.vn/cap-nhat-quy-dinh-ve-cac-chat-su-dung-trong-my-pham-sau-ky-hop-acc43-acsb43'],
        ['Thông tư 06/2011/TT-BYT về quản lý mỹ phẩm', 'https://thuvienphapluat.vn/van-ban/thuong-mai/thong-tu-06-2011-tt-byt-quan-ly-my-pham-118432.aspx'],
      ],
    },
    {
      id: 4,
      slug: 'hieu-mot-cong-thuc',
      title: 'Một công thức mỹ phẩm gồm những gì',
      seo: 'Một công thức mỹ phẩm gồm những gì',
      description: 'Cách đọc một công thức mỹ phẩm: phần trăm khối lượng, pha A và pha B, vai trò của từng chất và cách đổi phần trăm sang số gam cần cân cho mẻ của bạn.',
      lead: 'Công thức là một bảng phần trăm cộng lại đúng 100%, chia thành các pha cho vào theo thứ tự. Hiểu bảng này là bạn làm được mọi cỡ mẻ, không cần nhớ thuộc lòng.',
      body: `
## Vì sao dùng phần trăm

Phần trăm giữ nguyên dù bạn làm 50 g hay 5 kg. Muốn ra số gam thì nhân với cỡ mẻ rồi chia 100: niacinamide 4% trong mẻ 100 g là 4 g.

Luôn cân bằng gam, kể cả chất lỏng. Mười ml dầu nhẹ hơn mười ml nước, nên đong bằng thìa hay ml sẽ sai.

## Đọc thử một công thức

Đây là công thức [Toner niacinamide 4%](/recipes/toner-niacinamide-4), cũng là mẻ bạn sẽ làm ở bài 7:

| Nguyên liệu | Tỷ lệ | Mẻ 100 g | Vai trò |
| Nước cất | 81% | 81 g | Nền, hoà tan các chất khác |
| Nước cây phỉ | 10% | 10 g | Cảm giác se nhẹ |
| Niacinamide | 4% | 4 g | Hoạt chất chính |
| Glycerin | 3% | 3 g | Giữ ẩm |
| Panthenol | 1% | 1 g | Làm dịu |
| Phenoxyethanol | 0,9% | 0,9 g | Bảo quản |
| Ethylhexylglycerin | 0,1% | 0,1 g | Giúp chất bảo quản mạnh hơn |

Trang công thức còn ghi axit citric “vừa đủ”: bạn nhỏ từng giọt tới khi pH vào khoảng 5,5 đến 6,5, nên không có số cố định.

## Pha là gì

Pha là nhóm nguyên liệu cho vào cùng lúc. Toner này có hai pha: pha A hoà tan trong nước trước, pha B là chất bảo quản và chỉnh pH cho vào sau. Kem thì có pha nước và pha dầu đun riêng rồi mới trộn.

## Năm câu hỏi khi xem một công thức lạ

1. Tổng có đúng 100% không?
2. Có nước không? Có nước thì bắt buộc có chất bảo quản.
3. Có ghi pH đích không?
4. Hoạt chất có vượt mức thường dùng không?
5. Các bước có nói nhiệt độ và thứ tự không?

Công thức trên mạng thiếu một trong năm điều này thì đừng làm theo.
`,
      task: { text: 'Mở công thức toner, đọc bảng thành phần rồi tự tính số gam cho mẻ 50 g. Đăng nhập thì trang đổi sẵn số gam để bạn so lại.', label: 'Mở công thức toner', href: '/recipes/toner-niacinamide-4#muc-thanh-phan', minutes: 10 },
      quiz: [
        { ask: 'Công thức ghi glycerin 3%. Mẻ 50 g cần cân bao nhiêu?', options: ['3 g', '1,5 g', '0,15 g'], right: 1, why: '50 nhân 3 chia 100 bằng 1,5 g.' },
        { ask: 'Một công thức có 80% nước mà không có chất bảo quản. Bạn nên làm gì?', options: ['Làm và để tủ lạnh', 'Làm ít thôi', 'Không làm theo công thức đó'], right: 2, why: 'Sản phẩm có nước rất dễ nhiễm khuẩn. Tủ lạnh chỉ làm chậm lại, không thay được chất bảo quản.' },
      ],
    },
  ],
}
