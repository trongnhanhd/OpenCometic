import Link from 'next/link'
import DocLayout from '@/components/DocLayout'
import ReadMore from '@/components/blog/ReadMore'
import { postBySlug } from '@/lib/blog'

const TITLE = 'Bắt đầu từ đây: An toàn, Vệ sinh & Quy tắc Pha chế Chuẩn R&D'

export const metadata = {
  title: TITLE,
  description: '5 nguyên tắc trước mẻ mỹ phẩm đầu tiên: tính theo phần trăm và cân bằng gram, tiệt trùng bằng cồn 70°, chất bảo quản, độ pH, thử kích ứng và ghi nhãn.',
  alternates: { canonical: '/guide' },
}

const TOC = [
  { id: 'ty-le', label: '1. Tỷ lệ phần trăm và cân bằng gram' },
  { id: 've-sinh', label: '2. Vệ sinh và tiệt trùng dụng cụ' },
  { id: 'bao-quan', label: '3. Quy tắc bảo quản bắt buộc' },
  { id: 'ph', label: '4. Kiểm soát độ pH' },
  { id: 'thu-kich-ung', label: '5. Thử kích ứng và ghi chép' },
  { id: 'dau-hieu-hong', label: 'Dấu hiệu sản phẩm hỏng' },
  { id: 'nhom-nhay-cam', label: 'Trẻ em, mang thai, da nhạy cảm' },
]

/** Bài nên đọc ngay sau trang này */
const NEXT = ['hoc-lam-my-pham-cho-nguoi-moi', 'cach-lam-toner-niacinamide-tai-nha', 'hoat-chat-duoc-yeu-thich-2026'].flatMap((s) => postBySlug(s) ?? [])

export default function GuidePage() {
  return (
    <>
    <DocLayout title={TITLE} toc={TOC}>
      <p className="lead">
        Tự làm mỹ phẩm tại nhà không phải là nấu ăn theo cảm tính, đó là hóa học ứng dụng trên làn da. Để đảm bảo sản phẩm bạn làm ra an toàn,
        không nhiễm khuẩn và phát huy đúng công dụng, hãy tuân thủ nghiêm ngặt 5 nguyên tắc cốt lõi dưới đây trước khi bắt tay vào mẻ pha đầu tiên.
      </p>

      <h2 id="ty-le">1. Luôn tính toán theo Tỷ lệ Phần trăm (%), không dùng thìa/muỗng</h2>
      <ul>
        <li><strong>Quy tắc 100%:</strong> Mọi công thức trên OpenCosmetic đều được chuẩn hóa theo tỷ lệ phần trăm khối lượng (<code>%&nbsp;w/w</code>) và tổng các thành phần luôn bằng 100%.</li>
        <li><strong>Đo bằng Gram (<code>g</code>), không dùng Mililit (<code>ml</code>):</strong> Mỗi nguyên liệu có tỷ trọng khác nhau: 10 ml dầu nhẹ hơn 10 ml nước, còn 10 ml glycerin lại nặng hơn. Vì vậy, mọi chất lỏng và chất rắn đều phải được cân chính xác bằng gram.</li>
        <li><strong>Mẹo nhanh:</strong> Sử dụng <Link href="/lab">Phòng pha chế</Link> trên OpenCosmetic để tự động quy đổi tỷ lệ <code>%</code> sang số <code>gram</code> thực tế cho quy mô mẻ bạn muốn làm (khuyên dùng mẻ thử 50 g – 100 g cho lần đầu).</li>
      </ul>

      <h2 id="ve-sinh">2. Vệ sinh &amp; Tiệt trùng Dụng cụ (Phòng chống Nhiễm khuẩn)</h2>
      <p>Vi khuẩn và nấm mốc là kẻ thù lớn nhất của mỹ phẩm handmade. Trước khi pha chế:</p>
      <ol>
        <li><strong>Rửa sạch</strong> toàn bộ cốc thủy tinh, thìa khuấy, đầu máy đánh trứng và chai chiết bằng nước rửa chén, tráng lại bằng nước cất.</li>
        <li><strong>Xịt đẫm Cồn Y tế 70%</strong> (Isopropyl Alcohol hoặc Ethanol 70°) lên toàn bộ bề mặt dụng cụ, mặt bàn thao tác và để khô tự nhiên hoàn toàn trước khi đong nguyên liệu. (Lưu ý: Dùng cồn 70° thay vì cồn 90° vì cồn 70° bay hơi chậm hơn, đủ thời gian phá vỡ màng tế bào vi khuẩn).</li>
        <li><strong>Đeo găng tay y tế, khẩu trang</strong> và buộc gọn tóc trong suốt quá trình thao tác.</li>
      </ol>

      <h2 id="bao-quan">3. Quy tắc Bảo quản Bắt buộc</h2>
      <ul>
        <li><strong>Sản phẩm có chứa nước</strong> (Kem dưỡng, Gel, Toner, Sữa rửa mặt): <strong>BẮT BUỘC phải dùng chất bảo quản phổ rộng</strong> (như Phenoxyethanol + Ethylhexylglycerin, Liquid Germall Plus, hoặc hệ Sodium Benzoate + Potassium Sorbate ở pH thấp). Nước tinh khiết hay nước cất không có khả năng tự bảo quản; sản phẩm có nước không chất bảo quản có thể nhiễm khuẩn chỉ sau 2–3 ngày ngay cả khi bảo quản trong tủ lạnh.</li>
        <li><strong>Sản phẩm khan, không chứa nước</strong> (Dầu dưỡng, Sáp dưỡng môi, Bơ dưỡng thể): Không cần chất bảo quản chống vi khuẩn, nhưng cần bổ sung <strong>Chất chống oxy hóa</strong> (như Vitamin E / Tocopherol ở mức <code>0,2%–0,5%</code>) để ngăn dầu nền bị ôi khét.</li>
      </ul>

      <h2 id="ph">4. Kiểm soát Độ pH Chuẩn Sinh Lý Da</h2>
      <p>Độ pH quyết định sự ổn định của công thức và sức khỏe hàng rào bảo vệ da:</p>
      <ul>
        <li><strong>Sản phẩm chăm sóc da mặt &amp; cơ thể</strong> (Kem, Gel, Toner): pH lý tưởng từ <strong>4,5–5,5</strong>.</li>
        <li><strong>Sản phẩm làm sạch</strong> (Sữa rửa mặt, Dầu gội): pH lý tưởng từ <strong>5,0–6,0</strong>.</li>
        <li><strong>Cách điều chỉnh pH:</strong> Nếu pH quá cao (kiềm), nhỏ từng giọt dung dịch Axit Citric (pha loãng 20%–50% với nước cất) hoặc Axit Lactic. Nếu pH quá thấp (axit), nhỏ từng giọt dung dịch NaOH 10% hoặc Arginine / TEA tùy công thức, khuấy đều và đo lại. NaOH ăn da: luôn đeo kính và găng tay khi dùng.</li>
      </ul>

      <h2 id="thu-kich-ung">5. Thử nghiệm Kích ứng (Patch Test) &amp; Ghi chép Mẻ pha</h2>
      <ul>
        <li><strong>Luôn ghi nhãn lên chai thành phẩm:</strong> Tên công thức, Ngày pha chế, Độ pH đo được và Hạn sử dụng dự kiến (thường từ 3–6 tháng cho mẻ pha tại nhà).</li>
        <li><strong>Trước khi dùng cho vùng da rộng hoặc da mặt,</strong> hãy thoa một lượng nhỏ lên vùng da mỏng ở mặt trong cổ tay hoặc sau tai và theo dõi trong 24–48 giờ.</li>
      </ul>

      <h2 id="dau-hieu-hong">Dấu hiệu sản phẩm hỏng</h2>
      <p>Bỏ ngay nếu thấy: đốm mốc, đổi màu, mùi chua hoặc mùi lạ, tách lớp không khuấy lại được, bọt khí hay chai phồng, váng trên mặt.</p>

      <h2 id="nhom-nhay-cam">Trẻ em, mang thai, da nhạy cảm</h2>
      <ul>
        <li>Không dùng tinh dầu cho trẻ dưới 2 tuổi; với trẻ lớn hơn dùng liều rất thấp và chọn loại phù hợp.</li>
        <li>Phụ nữ mang thai, cho con bú nên tránh retinoid và hỏi bác sĩ trước khi dùng tinh dầu, axit liều cao.</li>
        <li>Da nhạy cảm nên chọn công thức không hương liệu, ít thành phần, và luôn thử kích ứng trước.</li>
        <li>Nội dung trên OpenCosmetic không thay cho tư vấn y tế. Gặp kích ứng nặng hãy đi khám.</li>
      </ul>
    </DocLayout>
    <ReadMore posts={NEXT} title="Đọc tiếp để làm mẻ đầu tiên" all />
    </>
  )
}
