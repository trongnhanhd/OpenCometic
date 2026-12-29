import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { cleanLabel } from '@/lib/clean-label'
import { splitLabel } from '@/lib/decode'

export type RecentLabel = { id: number; label_text: string; product_type: string; created_at: string }
const MAX = 5

/** Hầu như nhãn nào cũng mở đầu bằng nước và glycerin, nên gọi tên nhãn bằng các chất sau đó */
const COMMON = /^(aqua|water|purified water|aqua\s*[(/].*|glycerin)$/i
function names(text: string) {
  const all = cleanLabel(text).split('\n').flatMap(splitLabel).map((x) => x.replace(/\s*;\s*[\d.,]+%?$/, ''))
  const own = all.filter((x) => !COMMON.test(x))
  return { title: (own.length ? own : all).slice(0, 4).join(', '), count: all.length }
}

/** Nhãn đã phân tích của tài khoản, mở lại không tính lượt */
export default function RecentLabels({ rows, now }: { rows: RecentLabel[]; now: number | null }) {
  // Cùng một nhãn phân tích ở hai tháng là hai dòng trong cơ sở dữ liệu
  const seen = new Set<string>()
  const list = rows.filter((r) => { const k = `${cleanLabel(r.label_text).toLowerCase()}|${r.product_type}`; return !seen.has(k) && seen.add(k) }).slice(0, MAX)
  if (!list.length) return null
  return (
    <section className="recent-labels" aria-labelledby="nhan-gan-day">
      <div className="recent-head">
        <h2 id="nhan-gan-day" className="small">Nhãn đã phân tích gần đây</h2>
        <span className="chip mint tiny">Mở lại miễn phí (không tốn lượt)</span>
      </div>
      <ul>
        {list.map((r) => {
          const { title, count } = names(r.label_text)
          return (
            <li key={r.id}>
              <Link href={`/giai-ma-nhan?id=${r.id}#ket-qua`} prefetch={false} aria-current={r.id === now ? 'true' : undefined}>
                <Icon name="history" />
                <span className="recent-name">{title}</span>
                <span className="muted tiny">{count} thành phần · {r.product_type === 'rinse_off' ? 'Rửa trôi' : 'Lưu trên da'} · {new Date(r.created_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}{r.id === now ? ' · đang xem' : ''}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
