import Link from '@/components/Link'
import { addDays, shortDay } from '@/lib/reminders'
import { duration, MIN_VIEWS, pct, type GoalStat, type Item, type PageStat, type Source, type UxDay } from '@/lib/ux-insight'
import type { Device } from '@/lib/ux-events'

const nf = (n: number) => n.toLocaleString('vi-VN')

/** Thanh ngang so với giá trị lớn nhất; số luôn viết ra nên không phải đoán theo độ dài */
export function UxBar({ part, tone }: { part: number; tone?: 'bad' }) {
  return <span className={`ux-bar${tone ? ` ${tone}` : ''}`} aria-hidden="true"><span style={{ width: part > 0 ? `${Math.max(1, Math.min(100, part * 100))}%` : 0 }} /></span>
}

export function UxGoals({ goals }: { goals: GoalStat[] }) {
  const used = goals.filter((g) => g.steps[0].n > 0)
  const none = goals.filter((g) => g.steps[0].n === 0)
  return (
    <section aria-labelledby="viec-chinh">
      <h2 id="viec-chinh">Việc chính người dùng tới để làm</h2>
      <p className="small muted m-0">Mỗi hàng là số lượt ghé đã tới ít nhất bước đó. Hàng đỏ là bước mất nhiều người nhất.</p>
      <div className="ux-goals">
        {used.map((g) => (
          <div key={g.key} className="card panel">
            <h3>{g.label}</h3>
            <ol className="ux-steps">
              {g.steps.map((s, i) => (
                <li key={s.label} className={g.worst === i ? 'bad' : undefined}>
                  <span className="ux-step-name">{s.label}</span>
                  <span className="ux-num">{nf(s.n)}{i > 0 && <span className="muted"> · {g.worst === i ? 'chỉ ' : ''}{pct(s.keep)} đi tiếp</span>}</span>
                  <UxBar part={s.n / g.steps[0].n} tone={g.worst === i ? 'bad' : undefined} />
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      {none.length > 0 && <p className="small muted">Chưa có lượt nào bắt đầu: {none.map((g) => g.label.toLowerCase()).join(', ')}.</p>}
    </section>
  )
}

export function UxPages({ pages, link }: { pages: PageStat[]; link: (page: string) => string }) {
  const top = pages.slice(0, 40)
  return (
    <section aria-labelledby="tung-trang">
      <h2 id="tung-trang">Từng trang</h2>
      <p className="small muted">Bấm tên trang để xem người dùng dừng ở mục nào và đi đâu tiếp. Trang dưới {MIN_VIEWS} lượt xem thì tỷ lệ chưa đáng tin.</p>
      <div className="table-wrap">
        <table className="ux-table">
          <thead><tr><th>Trang</th><th className="num">Lượt xem</th><th className="num">Rời trang web tại đây</th><th className="num">Thường ở lại</th><th className="num">Cuộn tới cuối</th><th className="num">Vướng / 100 lượt</th></tr></thead>
          <tbody>
            {top.map((p) => (
              <tr key={p.page} className={p.views < MIN_VIEWS ? 'few' : undefined}>
                <td><Link href={link(p.page)}>{p.name}</Link><span className="row-sub">{p.page}</span></td>
                <td className="num" data-label="Lượt xem">{nf(p.views)}</td>
                <td className="num" data-label="Rời tại đây">{pct(p.exitRate)}</td>
                <td className="num" data-label="Ở lại">{duration(p.sec)}</td>
                <td className="num" data-label="Tới cuối">{pct(p.end)}</td>
                <td className="num" data-label="Vướng / 100 lượt">{p.friction.toLocaleString('vi-VN', { maximumFractionDigits: 0 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages.length > top.length && <p className="small muted">Còn {pages.length - top.length} trang ít người xem hơn.</p>}
    </section>
  )
}

export function UxDays({ days, from, to, device }: { days: UxDay[]; from: string; to: string; device?: Device }) {
  const list: { day: string; n: number }[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) list.push({ day: d, n: days.filter((x) => x.day === d && (!device || x.device === device)).reduce((s, x) => s + x.visits, 0) })
  const max = Math.max(1, ...list.map((x) => x.n))
  const best = list.reduce((a, b) => (b.n > a.n ? b : a))
  return (
    <div className="card panel">
      <h3>Lượt ghé mỗi ngày</h3>
      <div className="ux-days" role="img" aria-label={`Lượt ghé từ ${shortDay(from)} tới ${shortDay(to)}, cao nhất ${best.n} lượt ngày ${shortDay(best.day)}`}>
        {list.map((x) => <span key={x.day} title={`${shortDay(x.day)}: ${nf(x.n)} lượt ghé`}><span style={{ height: `${(x.n / max) * 100}%` }} /></span>)}
      </div>
      <p className="ux-axis small muted m-0"><span>{shortDay(from)}</span><span>cao nhất {nf(best.n)} lượt, ngày {shortDay(best.day)}</span><span>{shortDay(to)}</span></p>
    </div>
  )
}

export function UxList({ items, unit, max = 8, of }: { items: (Item & { href?: string })[]; unit?: string; max?: number; /** so với số này; bỏ trống thì so với dòng lớn nhất */ of?: number }) {
  const top = items.slice(0, max)
  const full = of ?? Math.max(1, ...top.map((x) => x.n))
  return (
    <ul className="ux-list">
      {top.map((x) => (
        <li key={x.name}>
          <span className="ux-step-name">{x.href ? <Link href={x.href}>{x.name}</Link> : x.name}</span>
          <span className="ux-num">{nf(x.n)}{unit && ` ${unit}`}{of ? <span className="muted"> · {pct(Math.min(1, x.n / of))}</span> : null}</span>
          <UxBar part={x.n / full} />
        </li>
      ))}
    </ul>
  )
}

/** Kênh đưa người tới, kèm số tài khoản mỗi kênh tạo ra */
export function UxSources({ title, sources, empty }: { title: string; sources: Source[]; empty: string }) {
  const all = Math.max(1, sources.reduce((s, x) => s + x.n, 0))
  return (
    <div className="card panel">
      <h3>{title}</h3>
      {sources.length ? (
        <ul className="ux-list">
          {sources.slice(0, 12).map((x) => (
            <li key={x.name}>
              <span className="ux-step-name">{x.name}</span>
              <span className="ux-num">{nf(x.n)} lượt ghé<span className="muted"> · {nf(x.joins)} tài khoản mới</span></span>
              <UxBar part={x.n / all} />
            </li>
          ))}
        </ul>
      ) : <p className="muted m-0">{empty}</p>}
    </div>
  )
}
