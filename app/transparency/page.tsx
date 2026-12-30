import Link from '@/components/Link'
import { createPublicClient } from '@/lib/supabase/server'
import DocLayout from '@/components/DocLayout'
import { LICENSE_NAME, LICENSE_URL } from '@/lib/labels'

export const dynamic = 'force-dynamic'
const TITLE = 'Minh bạch Kiểm duyệt & Tiêu chuẩn An toàn'
export const metadata = {
  title: TITLE,
  description: 'Quy trình kiểm duyệt 2 lớp của OpenCosmetic: máy quét tổng tỷ lệ, chất bảo quản, ngưỡng pháp lý, chất gây dị ứng; người duyệt rà soát chuyên môn. Kèm giới hạn trách nhiệm và số liệu.',
  alternates: { canonical: '/transparency' },
}

const TOC = [
  { id: 'quy-trinh', label: '1. Quy trình kiểm duyệt 2 lớp' },
  { id: 'gioi-han-trach-nhiem', label: '2. Giới hạn trách nhiệm khoa học' },
  { id: 'so-lieu', label: '3. Số liệu kiểm duyệt' },
  { id: 'khong-dong-y-voi-quyet-dinh', label: '4. Không đồng ý với quyết định?' },
]

const ENTITY: Record<string, string> = {
  recipe: 'Công thức',
  warning: 'Cảnh báo an toàn',
  ingredient: 'Nguyên liệu',
  comment: 'Bình luận',
  forum_post: 'Bài cộng đồng',
  forum_reply: 'Trả lời cộng đồng',
  ingredient_review: 'Đánh giá nguyên liệu',
  rating: 'Đánh giá công thức',
  report: 'Báo cáo vi phạm',
  ingredient_proposal: 'Đề xuất nguyên liệu',
  photo: 'Ảnh thành phẩm',
  ingredient_substitute: 'Gợi ý thay thế',
}
const STATUS: Record<string, string> = {
  published: 'xuất bản',
  rejected: 'từ chối / trả về',
  archived: 'lưu trữ',
  draft: 'về nháp',
  pending_review: 'gửi duyệt',
  approved: 'duyệt',
  needs_changes: 'cần sửa',
  visible: 'hiện',
  hidden: 'ẩn',
  resolved: 'đã xử lý',
  dismissed: 'bỏ qua',
  imported: 'nhập dữ liệu',
}
const QUEUE: Record<string, string> = {
  recipe: 'Công thức chờ duyệt',
  warning: 'Cảnh báo chờ duyệt',
  photo: 'Ảnh chờ duyệt',
  ingredient_proposal: 'Đề xuất nguyên liệu',
  ingredient_substitute: 'Gợi ý thay thế',
  report: 'Báo cáo đang mở',
}

const hours = (h: number | null) => (h == null ? '–' : h < 1 ? 'dưới 1 giờ' : h < 48 ? `${Number(h).toLocaleString('vi-VN')} giờ` : `${Math.round(Number(h) / 24)} ngày`)

export default async function TransparencyPage() {
  const supabase = createPublicClient()
  const [{ data: stats }, { data: times }, { data: queues }] = await Promise.all([
    supabase.rpc('moderation_stats', { p_days: 30 }),
    supabase.rpc('moderation_review_hours', { p_days: 90 }),
    supabase.rpc('moderation_queue_sizes'),
  ])
  const rows = (stats ?? []) as { entity_type: string; to_status: string; n: number }[]
  const byEntity = new Map<string, { to_status: string; n: number }[]>()
  for (const r of rows) byEntity.set(r.entity_type, [...(byEntity.get(r.entity_type) ?? []), r])
  const total = rows.reduce((a, r) => a + r.n, 0)
  const timeRows = (times ?? []) as { entity_type: string; decisions: number; median_hours: number | null; p90_hours: number | null }[]
  const queueRows = (queues ?? []) as { queue: string; n: number }[]

  return (
    <DocLayout title={TITLE} toc={TOC}>
        <p className="lead">
          OpenCosmetic được xây dựng với sứ mệnh phổ cập kiến thức bào chế mỹ phẩm khoa học, minh bạch và dễ tiếp cận. Để bảo vệ cộng đồng người
          tự pha chế, mọi công thức do cộng đồng gửi lên đều phải qua quy trình kiểm duyệt 2 lớp nghiêm ngặt trước khi xuất hiện trên thư viện công khai.
        </p>
        <p>Bộ công thức ban đầu do OpenCosmetic biên soạn cũng được quét tự động theo Lớp 1.</p>

        <h2 id="quy-trinh">1. Quy trình Kiểm duyệt 2 Lớp</h2>
        <h3>Lớp 1: Quét Dữ liệu Tự động (Auto-Audit System)</h3>
        <p>Trình soạn kiểm tra ngay trong lúc bạn tạo công thức. Khi công thức được gửi đóng góp, hệ thống R&amp;D của OpenCosmetic tự động thực hiện các kiểm tra kỹ thuật:</p>
        <ul>
          <li><strong>Cân bằng khối lượng:</strong> Xác nhận tổng tỷ lệ các thành phần đạt chính xác 100,00%.</li>
          <li><strong>Kiểm tra hệ bảo quản:</strong> Tự động gắn cờ cảnh báo đỏ nếu công thức có chứa pha nước nhưng thiếu hệ chất bảo quản phù hợp.</li>
          <li>
            <strong>Đối chiếu ngưỡng nồng độ pháp lý:</strong> So sánh tỷ lệ từng nguyên liệu với giới hạn đang áp dụng tại Việt Nam (Thông tư 06/2011/TT-BYT
            và Hiệp định Mỹ phẩm ASEAN) và Liên minh Châu Âu (EU Regulation 1223/2009). Với Hoa Kỳ (FDA), Hàn Quốc và Trung Quốc, hệ thống chưa đủ dữ liệu
            để tự kết luận cho mọi chất, nên hiển thị quy định chính và ghi rõ chỗ cần đối chiếu thêm. Xem <Link href="/legal">quy định theo khu vực</Link>.
          </li>
          <li>
            <strong>Nhận diện chất gây dị ứng (Allergens):</strong> Tự động trích xuất và hiển thị công khai các thành phần có khả năng gây dị ứng, gồm nhóm 26 chất hương liệu
            cảnh báo của EU (như Limonene, Linalool, Citronellol...). EU đã bổ sung 56 chất vào danh mục này theo Quy định 2023/1545; thư viện mới nhận diện được một phần trong số đó.
          </li>
        </ul>
        <h3>Lớp 2: Rà soát Chuyên môn Thủ công (R&amp;D Review)</h3>
        <p>Kiểm duyệt viên trực tiếp rà soát các yếu tố hoá lý trước khi cấp nhãn duyệt:</p>
        <ul>
          <li>Tính tương thích giữa các pha (không gây tách lớp, kết tủa hoặc xung đột điện tích ion).</li>
          <li>Khoảng pH hoạt động tối ưu của các hoạt chất chính trong công thức.</li>
          <li>Tính rõ ràng và an toàn của hướng dẫn thao tác nhiệt độ, vệ sinh.</li>
        </ul>
        <h3 id="ai-duoc-duyet">Ai được duyệt</h3>
        <ul>
          <li>Chỉ điều hành viên và quản trị viên. Người tạo cảnh báo không tự duyệt cảnh báo của mình, tác giả không tự xuất bản công thức của mình.</li>
          <li>Ngoại lệ: khi trang chỉ có một quản trị viên, người đó tự duyệt được công thức của mình. Cảnh báo của công thức vẫn phải duyệt và hiện cho mọi người.</li>
          <li>Một công thức chỉ được xuất bản khi mọi cảnh báo mức “Nguy hiểm” liên quan đã được duyệt. Quy tắc này được cơ sở dữ liệu tự chặn.</li>
          <li>Cảnh báo nguy hiểm đang chờ duyệt vẫn được hiển thị kèm nhãn, để không giấu rủi ro.</li>
          <li>Mọi lần chuyển trạng thái đều được ghi lại.</li>
        </ul>

        <h2 id="gioi-han-trach-nhiem">2. Tuyên bố Giới hạn Trách nhiệm Khoa học (Disclaimer)</h2>
        <p>Nhằm đảm bảo sự minh bạch tuyệt đối, OpenCosmetic quy định rõ phạm vi của các công thức nguồn mở:</p>
        <ol>
          <li>
            <strong>Chưa qua kiểm nghiệm vi sinh &amp; độ ổn định phòng Lab:</strong> Các công thức trên OpenCosmetic là công thức khung chuẩn R&amp;D dành cho mục đích học tập,
            nghiên cứu và tự pha chế cá nhân quy mô nhỏ. Sản phẩm tự pha tại nhà chưa trải qua các bài kiểm tra thử thách chất bảo quản (Challenge Test) hay kiểm nghiệm
            độ ổn định gia tốc (Stability Test) tại phòng thí nghiệm độc lập.
          </li>
          <li>
            <strong>Không thay thế hồ sơ công bố thương mại:</strong> Nếu bạn có dự định sản xuất kinh doanh thương mại hoặc đăng ký Phiếu công bố sản phẩm mỹ phẩm tại Việt Nam,
            bạn bắt buộc phải thực hiện gia công tại nhà máy đạt chuẩn CGMP-ASEAN và tiến hành đầy đủ các kiểm nghiệm theo quy định của Cục Quản lý Dược – Bộ Y tế.
          </li>
          <li>
            <strong>Giấy phép Nguồn mở ({LICENSE_NAME}):</strong> Toàn bộ công thức cộng đồng được chia sẻ theo giấy phép{' '}
            <a href={LICENSE_URL} rel="license">Creative Commons Ghi công – Chia sẻ tương tự 4.0 Quốc tế</a>. Bạn được tự do sử dụng, điều chỉnh tỷ lệ và chia sẻ lại
            với điều kiện ghi nguồn OpenCosmetic và giữ nguyên giấy phép mở này. Công thức Pro không thuộc giấy phép này.
          </li>
        </ol>

        <h2 id="so-lieu">3. Số liệu kiểm duyệt</h2>
        <p>Số liệu chỉ là tổng hợp, không nêu tên người duyệt hay nội dung đã bị ẩn.</p>
        <h3 id="hang-doi-hien-tai">Hàng đợi hiện tại</h3>
        <div className="profile-stats">
          {queueRows.map((q) => <div key={q.queue} className="card small"><strong>{q.n}</strong>{QUEUE[q.queue] ?? q.queue}</div>)}
        </div>

        <h3 id="quyet-dinh-trong-30-ngay-qua">Quyết định trong 30 ngày qua</h3>
        {total === 0 ? (
          <p className="muted">Chưa có quyết định kiểm duyệt nào trong 30 ngày qua.</p>
        ) : (
          <table>
            <thead><tr><th>Loại nội dung</th><th>Quyết định</th><th className="num">Tổng</th></tr></thead>
            <tbody>
              {[...byEntity.entries()].map(([e, list]) => (
                <tr key={e}>
                  <td>{ENTITY[e] ?? e}</td>
                  <td className="small">{list.map((x) => `${STATUS[x.to_status] ?? x.to_status}: ${x.n}`).join(' · ')}</td>
                  <td className="num">{list.reduce((a, x) => a + x.n, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <h3 id="thoi-gian-duyet-90-ngay">Thời gian duyệt (90 ngày)</h3>
        <p className="small muted">Từ lúc gửi duyệt đến quyết định đầu tiên. Trung vị: một nửa số lượt được xử lý nhanh hơn mức này; 90%: chín phần mười.</p>
        {timeRows.length === 0 ? (
          <p className="muted">Chưa đủ dữ liệu.</p>
        ) : (
          <table>
            <thead><tr><th>Loại</th><th className="num">Số lượt</th><th className="num">Trung vị</th><th className="num">90%</th></tr></thead>
            <tbody>
              {timeRows.map((t) => (
                <tr key={t.entity_type}>
                  <td>{ENTITY[t.entity_type] ?? t.entity_type}</td>
                  <td className="num">{t.decisions}</td>
                  <td className="num">{hours(t.median_hours)}</td>
                  <td className="num">{hours(t.p90_hours)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <h2 id="khong-dong-y-voi-quyet-dinh">4. Không đồng ý với quyết định?</h2>
        <p>
          Khi nội dung bị trả về hoặc bị ẩn, bạn nhận thông báo kèm lý do. Hãy sửa theo ghi chú rồi gửi lại, hoặc gửi{' '}
          <Link href="/my/appeals">kháng nghị</Link>: quản trị viên khác người ra quyết định ban đầu sẽ xem xét và trả lời. Khi trang chỉ có một quản trị viên, người đó xét và phải ghi rõ lý do.
        </p>
    </DocLayout>
  )
}
