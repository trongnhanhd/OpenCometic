import Link from 'next/link'
import { createPublicClient } from '@/lib/supabase/server'
import DocLayout from '@/components/DocLayout'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Minh bạch kiểm duyệt',
  description: 'Số liệu kiểm duyệt của OpenCosmetic: số quyết định, thời gian duyệt, hàng đợi hiện tại.',
  alternates: { canonical: '/transparency' },
}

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
    <DocLayout title="Minh bạch kiểm duyệt" eyebrow="Minh bạch" icon="monitoring" toc={[{ id: 'hang-doi-hien-tai', label: 'Hàng đợi hiện tại' }, { id: 'quyet-dinh-trong-30-ngay-qua', label: 'Quyết định trong 30 ngày qua' }, { id: 'thoi-gian-duyet-90-ngay', label: 'Thời gian duyệt (90 ngày)' }, { id: 'khong-dong-y-voi-quyet-dinh', label: 'Không đồng ý với quyết định?' }]}>
        <p>
          OpenCosmetic công bố số liệu kiểm duyệt để cộng đồng thấy nội dung được xử lý thế nào. Số liệu chỉ là tổng hợp, không nêu tên người duyệt
          hay nội dung đã bị ẩn. Xem thêm <Link href="/terms">điều khoản</Link> và{' '}
          <Link href="/guide">hướng dẫn</Link>.
        </p>

        <h2 id="hang-doi-hien-tai">Hàng đợi hiện tại</h2>
        <div className="profile-stats">
          {queueRows.map((q) => <div key={q.queue} className="card small"><strong>{q.n}</strong>{QUEUE[q.queue] ?? q.queue}</div>)}
        </div>

        <h2 id="quyet-dinh-trong-30-ngay-qua">Quyết định trong 30 ngày qua</h2>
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

        <h2 id="thoi-gian-duyet-90-ngay">Thời gian duyệt (90 ngày)</h2>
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

        <h2 id="khong-dong-y-voi-quyet-dinh">Không đồng ý với quyết định?</h2>
        <p>
          Khi nội dung bị trả về hoặc bị ẩn, bạn nhận thông báo kèm lý do. Hãy sửa theo ghi chú rồi gửi lại, hoặc gửi{' '}
          <Link href="/my/appeals">kháng nghị</Link>: một quản trị viên khác người ra quyết định ban đầu sẽ xem xét và trả lời.
        </p>
    </DocLayout>
  )
}
