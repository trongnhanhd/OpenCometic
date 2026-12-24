import { LICENSE_URL } from '@/lib/labels'
import DocLayout from '@/components/DocLayout'
import { createPublicClient } from '@/lib/supabase/server'

// Có số liệu đọc từ CSDL nên không dựng sẵn lúc build
export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Giới thiệu & giấy phép',
  description: 'OpenCosmetic là thư viện công thức mỹ phẩm mở bằng tiếng Việt: cách duyệt công thức, nguồn dữ liệu và giấy phép CC BY-SA 4.0.',
  alternates: { canonical: '/about' },
}

/** Số liệu thư viện mở; mục nào bằng 0 thì không hiện */
async function facts(): Promise<string[]> {
  const db = createPublicClient()
  const [recipes, ratings, makes] = await Promise.all([
    db.from('recipes').select('id', { count: 'exact', head: true }).eq('status', 'published').eq('visibility', 'public'),
    db.from('recipe_stats').select('recipe_id', { count: 'exact', head: true }).gt('rating_count', 0),
    db.from('recipe_stats').select('recipe_id', { count: 'exact', head: true }).gt('make_count', 0),
  ])
  const rows: [number | null, string][] = [[recipes.count, 'công thức mở'], [ratings.count, 'công thức đã có đánh giá'], [makes.count, 'công thức đã có người làm thử']]
  return rows.flatMap(([n, text]) => (n ? [`${n.toLocaleString('vi-VN')} ${text}`] : []))
}

export default async function About() {
  const numbers = await facts()
  return (
    <DocLayout title="Giới thiệu" eyebrow="Về dự án" icon="spa" toc={[{ id: 'dung-cong-thuc-mo', label: 'Dùng công thức mở' }, { id: 'kiem-duyet-an-toan', label: 'Kiểm duyệt an toàn' }, { id: 'tuong-thich-da', label: 'Độ tương thích với loại da' }, { id: 'giay-phep', label: 'Giấy phép' }, { id: 'mien-tru-trach-nhiem', label: 'Miễn trừ trách nhiệm' }]}>
        <p>
          OpenCosmetic là nơi cộng đồng chia sẻ công thức mỹ phẩm tự làm. Mỗi công thức ghi rõ tỷ lệ phần trăm, cách quy đổi ra gam,
          các bước, dụng cụ và nhãn thành phần INCI, để bạn có thể tải về và tự làm.
        </p>
        {numbers.length > 0 && <p>Thư viện hiện có {numbers.join(', ')}.</p>}
        <h2 id="dung-cong-thuc-mo">Dùng công thức mở</h2>
        <ol>
          <li><strong>Tìm:</strong> lọc theo nhóm, loại da, độ khó hoặc khu vực pháp lý bạn cần tuân thủ.</li>
          <li><strong>Lấy về:</strong> tính lại theo mẻ của bạn, mở trong trình soạn để chỉnh, tải CSV (Excel) hoặc in phiếu pha chế.</li>
          <li><strong>Chế tạo:</strong> làm theo từng bước có hẹn giờ, đo pH và ghi nhật ký mẻ của mình.</li>
          <li><strong>Đóng góp lại:</strong> đánh giá, chia sẻ ảnh, hoặc sao chép thành bản phái sinh để cải tiến.</li>
        </ol>
        <h2 id="kiem-duyet-an-toan">Kiểm duyệt an toàn</h2>
        <ul>
          <li>Mọi công thức và cảnh báo mới đều ở trạng thái chờ duyệt. Không có đường tự động duyệt.</li>
          <li>Chỉ điều hành viên và quản trị viên được duyệt. Người tạo cảnh báo không tự duyệt cảnh báo của mình, tác giả không tự xuất bản công thức của mình.</li>
          <li>Ngoại lệ: khi trang chỉ có một quản trị viên, người đó tự duyệt được công thức của mình. Cảnh báo của công thức vẫn phải duyệt và hiện cho mọi người.</li>
          <li>Một công thức chỉ được xuất bản khi mọi cảnh báo mức “Nguy hiểm” liên quan đã được duyệt. Quy tắc này được cơ sở dữ liệu tự chặn.</li>
          <li>Cảnh báo nguy hiểm đang chờ duyệt vẫn được hiển thị kèm nhãn, để không giấu rủi ro.</li>
          <li>Mọi lần chuyển trạng thái đều được ghi lại.</li>
        </ul>
        <h2 id="tuong-thich-da">Độ tương thích với loại da</h2>
        <p className="small">Xem thêm <a href="/skin-research">Nghiên cứu hồ sơ da</a>: hoạt chất theo vấn đề da và khung công thức gợi ý theo hồ sơ.</p>
        <p>
          Mỗi công thức (trừ nhóm chăm sóc tóc và môi) được chấm tự động mức tương thích với da khô, da dầu, da hỗn hợp, da thường
          và da nhạy cảm bằng cách đọc bảng thành phần:
        </p>
        <ol>
          <li>Mỗi nguyên liệu mang các đặc tính với da: hút ẩm, dầu nhẹ, dầu và bơ giàu dưỡng, khoá ẩm, phục hồi hàng rào da, làm dịu,
            kiểm soát dầu, trị mụn, hút dầu, chống oxy hoá, làm sáng, axit tẩy da chết, retinoid, tinh dầu, hương liệu, chất làm se,
            chất tẩy rửa… cùng chỉ số gây bít tắc lỗ chân lông (0–5). Nguyên liệu chưa khai báo được suy ra từ chức năng.</li>
          <li>Mức tác động của một đặc tính tăng theo tỷ lệ % cho tới mức cho tác dụng đầy đủ (ví dụ glycerin 5%, niacinamide 4%,
            tinh dầu 0,5%). Sản phẩm rửa trôi chỉ tính khoảng một phần ba, trừ chất tẩy rửa và hạt tẩy da chết.</li>
          <li>Mỗi đặc tính có trọng số cộng hoặc trừ riêng cho từng loại da. Ví dụ bơ giàu dưỡng cộng nhiều cho da khô nhưng trừ với
            da dầu; tinh dầu và hương liệu trừ mạnh với da nhạy cảm; chất kiểm soát dầu cộng cho da dầu, trừ nhẹ với da khô.</li>
          <li>Dầu, bơ có chỉ số bít tắc (số có nguồn, không tính số ước tính) từ 3 trở lên trong sản phẩm lưu trên da bị trừ điểm, nặng nhất với da dầu. Sản phẩm có pH dưới 4
            bị trừ điểm với da nhạy cảm và da khô.</li>
          <li>Điểm = 60 + tổng điểm cộng trừ, giới hạn 5–98. Từ 80 là rất phù hợp, 65–79 phù hợp, 50–64 cân nhắc, dưới 50 không khuyến nghị.</li>
        </ol>
        <p>
          Với hồ sơ da đã lưu, trang <a href="/my/skin">Hồ sơ da</a> gợi ý công thức hợp nhất: điểm loại da được pha thêm điểm da nhạy cảm
          theo mức độ nhạy cảm, cộng điểm khi công thức hỗ trợ vấn đề da của bạn, và loại các công thức trái ưu tiên (không hương liệu,
          không tinh dầu, thuần chay, không dầu hạt) hoặc có retinoid khi bạn đang mang thai, cho con bú. Kết quả là gợi ý tham khảo,
          không thay thế việc thử trên một vùng da nhỏ.
        </p>
        <p>
          Trên mỗi trang công thức, ô <strong>Hợp với da bạn?</strong> chấm công thức theo hồ sơ da bạn chọn và chỉ ra điểm xung đột:
          trái ưu tiên, thành phần trùng với dị ứng bạn đã ghi, retinoid khi mang thai hoặc cho con bú (có xung đột thì tối đa 40 điểm).
          Sau khi dùng thử, bạn ghi nhận công thức hợp, bình thường hay không hợp với từng hồ sơ; các ghi nhận được tổng hợp ẩn danh
          theo loại da bên cạnh điểm tự động, ghi chú kèm theo chỉ bạn xem được.
        </p>
        <h2 id="giay-phep">Giấy phép</h2>
        <p>
          Công thức và cảnh báo được chia sẻ theo <a href={LICENSE_URL} rel="license">Creative Commons Ghi công – Chia sẻ tương tự 4.0 (CC BY-SA 4.0)</a>.
          Bạn được sao chép, chỉnh sửa và phân phối lại, kể cả cho mục đích thương mại, miễn là ghi nguồn và chia sẻ bản phái sinh theo
          cùng giấy phép. File tải về đã kèm sẵn dòng ghi nguồn.
        </p>
        <h2 id="mien-tru-trach-nhiem">Miễn trừ trách nhiệm</h2>
        <p>
          Công thức là khung phổ thông, chưa qua kiểm nghiệm vi sinh hay độ ổn định. Sản phẩm có nước luôn cần chất bảo quản phổ rộng
          và vệ sinh nghiêm ngặt. Luôn thử trên vùng da nhỏ trước khi dùng. Muốn bán sản phẩm, bạn phải đáp ứng quy định mỹ phẩm hiện hành
          (tại Việt Nam: công bố sản phẩm mỹ phẩm theo quy định của Bộ Y tế).
        </p>
    </DocLayout>
  )
}
