import Link from 'next/link'
import { FEATURE_GROUPS, PLAN_LIMITS, RECIPE_TOOLS, type Feature } from '@/lib/features'
import { loadMarketOpen } from '@/lib/market-open'

const Cell = ({ ok, text }: { ok: boolean; text?: string }) => (
  <td className={ok ? 'yes' : 'no'}>
    <span aria-hidden="true">{ok ? '✓' : '–'}</span> <span className={ok ? '' : 'muted'}>{text ?? (ok ? 'Có' : 'Không')}</span>
  </td>
)

function Row({ f }: { f: Feature }) {
  const free = f.access !== 'premium'
  return (
    <tr>
      <td className="feat">{f.href ? <Link href={f.href}>{f.label}</Link> : <strong>{f.label}</strong>}{f.desc && <div className="small muted">{f.desc}</div>}</td>
      {f.access === 'premium'
        ? <Cell ok={!!f.free} text={f.free ?? 'Không'} />
        : <Cell ok={free} text={f.free ?? (f.access === 'member' ? 'Có, cần đăng nhập' : 'Có')} />}
      <Cell ok text={f.premium ?? 'Có'} />
    </tr>
  )
}

/** Bảng so sánh gói Miễn phí và Pro, đọc từ danh mục tính năng */
export default async function PlanTable() {
  const market = await loadMarketOpen()
  const groups = FEATURE_GROUPS.map((g) => ({ ...g, items: g.items.filter((f) => !f.needs || market[f.needs]) }))
  const total = groups.reduce((n, g) => n + g.items.length, 0) + RECIPE_TOOLS.length
  return (
    <>
    <div className="table-wrap data-table">
      <table className="plan-table small">
        <thead><tr><th>Khác nhau ở</th><th>Miễn phí</th><th>Pro ✦</th></tr></thead>
        <tbody>{PLAN_LIMITS.map((l) => <tr key={l.label}><td className="feat"><strong>{l.label}</strong></td><td>{l.free}</td><td className="yes">{l.premium}</td></tr>)}</tbody>
      </table>
    </div>
    <details className="plan-all">
      <summary>Xem đủ {total} tính năng theo nhóm</summary>
    <div className="table-wrap data-table">
      <table className="plan-table small">
        <thead><tr><th>Tính năng</th><th>Miễn phí</th><th>Pro ✦</th></tr></thead>
        <tbody>
          {groups.map((g) => [
            <tr key={g.key} className="grp"><th colSpan={3}>{g.label}</th></tr>,
            ...g.items.map((f) => <Row key={f.key} f={f} />),
          ])}
          <tr className="grp"><th colSpan={3}>Trên trang từng công thức</th></tr>
          {RECIPE_TOOLS.map((f) => <Row key={f.key} f={f} />)}
        </tbody>
      </table>
    </div>
    </details>
    </>
  )
}
