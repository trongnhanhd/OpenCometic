import Link from 'next/link'
import DocLayout from '@/components/DocLayout'

export const metadata = {
  title: 'Hướng dẫn cho người mới',
  description: 'Dụng cụ, vệ sinh, cân, đo pH, chất bảo quản, thử kích ứng và bảo quản khi tự làm mỹ phẩm tại nhà.',
  alternates: { canonical: '/guide' },
}

const TOC = [
  ['dung-cu', 'Dụng cụ cơ bản'],
  ['ve-sinh', 'Vệ sinh và sát khuẩn'],
  ['can', 'Cân theo gam'],
  ['pha', 'Pha, nhiệt độ và nhũ hoá'],
  ['ph', 'Đo và chỉnh pH'],
  ['bao-quan', 'Chất bảo quản'],
  ['thu-kich-ung', 'Thử kích ứng'],
  ['luu-tru', 'Đóng chai, ghi nhãn, hạn dùng'],
  ['dau-hieu-hong', 'Dấu hiệu sản phẩm hỏng'],
  ['nhom-nhay-cam', 'Trẻ em, mang thai, da nhạy cảm'],
] as const

export default function GuidePage() {
  return (
    <DocLayout title="Hướng dẫn cho người mới" eyebrow="Người mới" icon="science" toc={TOC.map(([id, label]) => ({ id, label }))}>
        <p className="lead">
          Những điều cần biết trước khi làm công thức đầu tiên. Mỹ phẩm tự làm không qua kiểm nghiệm vi sinh hay độ ổn định,
          nên vệ sinh, cân chính xác và bảo quản đúng là phần quan trọng nhất. Luôn đọc mục cảnh báo an toàn của từng công thức.
        </p>
        <h2 id="dung-cu">Dụng cụ cơ bản</h2>
        <ul>
          <li><strong>Cân điện tử 0,01 g</strong> cho chất bảo quản, hoạt chất, tinh dầu (thường dưới 1 g mỗi mẻ). Cân bếp 1 g chỉ dùng cho nước, dầu, bơ ở mẻ lớn.</li>
          <li><strong>Cốc chịu nhiệt</strong> (thuỷ tinh borosilicate hoặc inox) và nồi cách thuỷ.</li>
          <li><strong>Nhiệt kế</strong> đo được 0–100 °C.</li>
          <li><strong>Que khuấy, máy đánh mini</strong> hoặc máy xay cầm tay cho kem và lotion.</li>
          <li><strong>Giấy đo pH hoặc bút đo pH</strong> cho sản phẩm có nước.</li>
          <li><strong>Găng tay, khẩu trang</strong> khi làm với chất dạng bột mịn, kiềm hoặc axit.</li>
          <li><strong>Chai lọ sạch</strong>: ưu tiên chai bơm, chai nhỏ giọt, tuýp, để tay không nhúng trực tiếp vào sản phẩm.</li>
        </ul>
        <p className="small muted">Dùng dụng cụ riêng cho mỹ phẩm, không dùng chung với nấu ăn.</p>
        <p className="small">Xem <Link href="/equipment">Dụng cụ và thao tác</Link>: hình minh hoạ từng dụng cụ, cách dùng, lỗi hay gặp và thứ tự chế tạo chung.</p>

        <h2 id="ve-sinh">Vệ sinh và sát khuẩn</h2>
        <ol>
          <li>Rửa tay kỹ, buộc tóc, lau mặt bàn.</li>
          <li>Rửa dụng cụ và chai lọ bằng nước rửa chén, tráng sạch, để khô.</li>
          <li>Xịt hoặc lau cồn 70% lên dụng cụ, chai lọ, nắp; để cồn bay hơi hết trước khi dùng. Cồn 70% diệt khuẩn tốt hơn cồn 90–99%.</li>
          <li>Dùng nước cất hoặc nước đã đun sôi để nguội cho pha nước, không dùng nước máy.</li>
        </ol>

        <h2 id="can">Cân theo gam</h2>
        <ul>
          <li>Công thức ghi theo <strong>phần trăm khối lượng</strong>. Trang công thức tự quy đổi ra gam theo khối lượng mẻ bạn chọn.</li>
          <li>Luôn cân, không đong theo thìa hay ml: tỷ trọng dầu, glycerin, nước khác nhau.</li>
          <li>Bấm TARE (trừ bì) để cân trở về 0 trước mỗi nguyên liệu, cân từng nguyên liệu vào cốc riêng rồi mới gộp theo pha.</li>
          <li>Nếu chất bảo quản dưới 0,1 g ở mẻ của bạn thì tăng khối lượng mẻ: sai số nhỏ cũng làm sai tỷ lệ nhiều.</li>
        </ul>

        <h2 id="pha">Pha, nhiệt độ và nhũ hoá</h2>
        <ul>
          <li><strong>Pha nước</strong> (A) và <strong>pha dầu</strong> (B) thường đun cách thuỷ riêng tới khoảng 70–75 °C rồi mới trộn, khuấy mạnh để nhũ hoá.</li>
          <li><strong>Pha nguội</strong> (C): hoạt chất, chất bảo quản, tinh dầu chịu nhiệt kém, thêm khi hỗn hợp dưới 40 °C.</li>
          <li>Làm đúng nhiệt độ và thứ tự trong phần “Các bước” của công thức; nhũ tương sai nhiệt độ dễ tách lớp.</li>
        </ul>

        <h2 id="ph">Đo và chỉnh pH</h2>
        <ul>
          <li>Sản phẩm có nước nên đo pH khi đã nguội. Lấy vài gam pha loãng với nước cất theo hướng dẫn của bút đo nếu sản phẩm đặc.</li>
          <li>Da khoẻ có pH hơi axit, nhiều sản phẩm bôi lưu nằm trong khoảng 4,5–6. Mỗi công thức ghi <strong>pH mục tiêu</strong> riêng; nhiều chất bảo quản chỉ hiệu quả trong một khoảng pH nhất định.</li>
          <li>Chỉnh từng chút: axit citric (dung dịch 10–50%) để hạ pH, natri hydroxit hoặc arginine pha loãng để tăng; khuấy đều rồi đo lại.</li>
        </ul>

        <h2 id="bao-quan">Chất bảo quản</h2>
        <ul>
          <li><strong>Sản phẩm có nước bắt buộc có hệ bảo quản phổ rộng</strong> (chống cả vi khuẩn lẫn nấm men, nấm mốc). Không có chất bảo quản, kem và lotion có thể nhiễm khuẩn trong vài ngày dù nhìn chưa thấy gì.</li>
          <li>Vitamin E, chiết xuất hạt bưởi, tinh dầu <strong>không phải</strong> chất bảo quản. Vitamin E chỉ chống ôi dầu.</li>
          <li>Dùng đúng liều và khoảng pH nhà sản xuất ghi; thư viện <Link href="/ingredients">nguyên liệu</Link> có giới hạn EU / ASEAN cho từng chất.</li>
          <li>Sản phẩm khan (son dưỡng, bơ, dầu) không cần chất bảo quản diệt khuẩn nếu không lẫn nước, nhưng vẫn nên dùng chống oxy hoá cho dầu dễ ôi.</li>
        </ul>

        <h2 id="thu-kich-ung">Thử kích ứng</h2>
        <ol>
          <li>Bôi một ít sản phẩm lên mặt trong cẳng tay hoặc sau tai.</li>
          <li>Để nguyên 24–48 giờ, không rửa nếu là sản phẩm bôi lưu.</li>
          <li>Đỏ, ngứa, rát, nổi mẩn thì rửa sạch và không dùng. Ghi lại nguyên liệu nghi ngờ trong <Link href="/my/skin">hồ sơ da</Link> để tránh lần sau.</li>
        </ol>

        <h2 id="luu-tru">Đóng chai, ghi nhãn, hạn dùng</h2>
        <ul>
          <li>Đóng chai ngay khi sản phẩm nguội, đậy kín, để nơi mát, tránh nắng. Sản phẩm không chất bảo quản phải để tủ lạnh và dùng trong vài ngày.</li>
          <li>Dán nhãn ghi tên, ngày làm, hạn dùng, thành phần INCI: dùng nút <strong>“In nhãn chai”</strong> trên trang công thức.</li>
          <li>Hạn dùng ghi trên công thức là ước tính khi làm đúng vệ sinh và bảo quản; khi nghi ngờ thì bỏ đi.</li>
          <li>Ghi “Đã làm thử” trên trang công thức để theo dõi mẻ và giúp cộng đồng biết công thức nào ổn định.</li>
        </ul>

        <h2 id="dau-hieu-hong">Dấu hiệu sản phẩm hỏng</h2>
        <p>Bỏ ngay nếu thấy: đốm mốc, đổi màu, mùi chua hoặc mùi lạ, tách lớp không khuấy lại được, bọt khí hay chai phồng, váng trên mặt.</p>

        <h2 id="nhom-nhay-cam">Trẻ em, mang thai, da nhạy cảm</h2>
        <ul>
          <li>Không dùng tinh dầu cho trẻ dưới 2 tuổi; với trẻ lớn hơn dùng liều rất thấp và chọn loại phù hợp.</li>
          <li>Phụ nữ mang thai, cho con bú nên hỏi bác sĩ trước khi dùng retinoid, tinh dầu, axit liều cao.</li>
          <li>Da nhạy cảm nên chọn công thức không hương liệu, ít thành phần, và luôn thử kích ứng trước.</li>
          <li>Nội dung trên OpenCosmetic không thay cho tư vấn y tế. Gặp kích ứng nặng hãy đi khám.</li>
        </ul>

        <p className="muted small mt-l">
          Thấy hướng dẫn thiếu hoặc chưa đúng? Góp ý ở <Link href="/community">trang cộng đồng</Link>.
        </p>
    </DocLayout>
  )
}
