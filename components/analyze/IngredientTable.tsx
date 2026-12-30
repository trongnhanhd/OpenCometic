import Empty from '@/components/Empty'
import Link from '@/components/Link'
import { Fragment } from 'react'
import { BuyButtons } from '@/components/BuyLinks'
import Icon from '@/components/Icon'
import { fmtPct } from '@/lib/analyze'
import type { BuyMap } from '@/lib/buy-links'
import { CONFIDENCE_VI } from '@/lib/decode'
import type { Flag } from '@/lib/label-report'
import type { OneLine, ViewRow } from '@/lib/label-view'

const FLAG_VI: Record<Flag['kind'], string> = { banned: 'Bị cấm', limit: 'Vượt giới hạn', caution: 'Cần xem lại', allergen: 'Dễ dị ứng', scent: 'Có hương', group: 'Nhóm dị ứng' }
const CONF_CLS = { high: 'pass', medium: 'info', low: 'warn' } as const

/** Tầng 2: từng chất theo thứ tự từ cao xuống thấp, có vạch 1% */
export default function IngredientTable({ rows, from, to, oneLine, buy }: { rows: ViewRow[]; from: number; to: number; oneLine: OneLine; buy: BuyMap }) {
  const top = Math.max(...rows.map((r) => r.stated ?? r.est?.hi ?? 0), 1)
  // thang căn bậc hai để chất 0,5% vẫn nhìn thấy cạnh chất 80%
  const x = (v: number) => `${(Math.sqrt(Math.max(v, 0) / top) * 100).toFixed(1)}%`
  const hasBuy = rows.some((r) => r.ingId && buy[r.ingId])
  return (
    <div className="table-wrap data-table">
      <table className="small decode-table">
        <thead>
          <tr>
            <th className="num">#</th>
            <th>Tên INCI và tên tiếng Việt</th>
            <th>Chức năng chính</th>
            <th className="decode-bar-col">Tỷ lệ</th>
            {hasBuy && <th>Mua lẻ</th>}
          </tr>
        </thead>
        <tbody>
          {rows.slice(from, to).map((r, j) => {
            const flags = [...new Map(r.flags.map((f) => [f.kind, f])).values()]
            const links = r.ingId ? buy[r.ingId] : undefined
            return (
              <Fragment key={r.pos}>
                {oneLine?.at === from + j && (
                  <tr className="decode-oneline">
                    <td colSpan={hasBuy ? 5 : 4}><strong>Ranh giới ước lượng ≤ 1%</strong> <span>{oneLine.text}</span></td>
                  </tr>
                )}
                <tr className={r.belowOne ? 'decode-below' : undefined}>
                  <td className="num muted">{from + j + 1}</td>
                  <td>
                    {r.href ? <Link className="ing-name-link" href={r.href}><strong>{r.name}</strong></Link> : <strong>{r.name}</strong>}
                    {r.nameVi && r.nameVi.toLowerCase() !== r.name.toLowerCase() && <div className="muted">{r.nameVi}</div>}
                    {r.source === 'unknown' && <div className="muted">Chưa có trong thư viện và danh mục INCI</div>}
                    {flags.length > 0 && (
                      <div className="row-flags">{flags.map((f) => <span key={f.kind} className={`verdict ${f.level === 'red' ? 'fail' : 'warn'}`} title={f.title}>{FLAG_VI[f.kind]}</span>)}</div>
                    )}
                    {r.est?.conflict && r.stated === null && <div className="muted">Thứ tự trên nhãn lệch liều thường dùng</div>}
                  </td>
                  <td>{r.role || <Empty />}</td>
                  <td className="decode-bar-col"><Pct r={r} x={x} /></td>
                  {hasBuy && <td>{links && r.ingId && <Buy id={r.ingId} name={r.nameVi ?? r.name} links={links} />}</td>}
                </tr>
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Pct({ r, x }: { r: ViewRow; x: (v: number) => string }) {
  if (r.stated !== null)
    return (
      <>
        <div className="decode-bar" aria-hidden="true"><span className="decode-range" style={{ left: 0, width: x(r.stated) }} /></div>
        <strong>{fmtPct(r.stated)}</strong> <span className="muted">ghi trong bảng</span>
      </>
    )
  if (!r.est) return <span className="muted">Không ghi tỷ lệ</span>
  const { lo, hi, est, confidence } = r.est
  if (est === null) return <span className="muted">Chất màu được ghi cuối nhãn bất kể tỷ lệ, nên không ước lượng được</span>
  return (
    <>
      <div className="decode-bar" role="img" aria-label={`Từ ${fmtPct(lo)} đến ${fmtPct(hi)}, ước lượng ${fmtPct(est)}`}>
        <span className="decode-range" style={{ left: x(lo), width: `calc(${x(hi)} - ${x(lo)} + 2px)` }} />
        <span className="decode-est" style={{ left: x(est) }} />
      </div>
      <div className="decode-nums">
        <span><strong>≈ {fmtPct(est)}</strong> <span className="muted">({fmtPct(lo)} – {fmtPct(hi)})</span></span>
        <span className={`verdict ${CONF_CLS[confidence]}`} title="Độ tin cậy của ước lượng">Tin cậy {CONFIDENCE_VI[confidence].toLowerCase()}</span>
      </div>
    </>
  )
}

/** Một nơi bán thì bấm là tới, nhiều nơi thì mở danh sách để chọn */
function Buy({ id, name, links }: { id: string; name: string; links: BuyMap[string] }) {
  if (links.length === 1) return <BuyButtons id={id} name={name} links={links} source="inci" label="Mua lẻ" />
  return (
    <details className="buy-pick">
      <summary className="btn secondary small"><Icon name="shopping_cart" /> Mua lẻ ({links.length} nơi)</summary>
      <BuyButtons id={id} name={name} links={links} source="inci" />
    </details>
  )
}
