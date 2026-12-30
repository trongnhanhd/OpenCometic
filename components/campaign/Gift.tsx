import Icon from '@/components/Icon'
import Link from '@/components/Link'
import Vial, { VialKey } from '@/components/recipes/Vial'
import { fmtPct } from '@/lib/analyze'
import type { GiftData } from '@/lib/campaign-load'
import { SKIN_TYPE } from '@/lib/labels'
import { TEMPLATE_PLANT } from '@/lib/tile-icons'

const vn = (n: number) => n.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const num = (n: number) => String(n).replace('.', ',')

/** Trọn một công thức trên trang đích: đủ để làm theo mà không phải mở trang khác. skin: loại da khách vừa chọn, để nói điểm hợp da. */
export default function Gift({ gift: g, skin, level = 3 }: { gift: GiftData; skin?: string; level?: 3 | 4 }) {
  const Sub = `h${level + 1}` as 'h4' | 'h5'
  const Name = `h${level}` as 'h3' | 'h4'
  return (
    <article className="card cp-gift-card">
      <header className="cp-gift-head">
        <div>
          <Name className="cp-gift-name">{g.name}</Name>
          <p className="m-0">{g.summary}</p>
          <div className="chips">
            {g.score != null && skin && <span className="chip mint">Hợp {SKIN_TYPE[skin]?.toLowerCase()} {g.score}/100</span>}
            <span className="chip">{g.level}</span>
            <span className="chip">Mẻ {g.batch} g</span>
            {g.ph && <span className="chip">pH {num(g.ph[0])}–{num(g.ph[1])}</span>}
            <span className="chip">Dùng trong {g.pao} tháng</span>
          </div>
        </div>
        {g.art.layers.length > 0 && (
          <figure className="cp-gift-pic" data-cat={TEMPLATE_PLANT[g.category].cat}>
            <Vial layers={g.art.layers} plants={g.art.plants} shape={g.shape} />
            <figcaption className="tiny"><VialKey layers={g.art.layers} /></figcaption>
          </figure>
        )}
      </header>
      <p className="notice small"><Icon name="warning" /> <span>Bản trên giấy, chưa pha thử và chưa kiểm nghiệm. Làm mẻ nhỏ, thử mặt trong cánh tay 48 giờ, chỉ tự dùng, không bán.</span></p>
      <Sub className="analyze-h3">Cân cho mẻ {g.batch} g</Sub>
      <div className="table-wrap weigh">
        <table className="small">
          <thead><tr><th>Chất</th><th className="num">Gam</th><th className="num">%</th></tr></thead>
          {g.phases.map((p) => (
            <tbody key={p.name}>
              <tr><th colSpan={3} scope="rowgroup">{p.name}</th></tr>
              {p.items.map((x) => (
                <tr key={x.id}><td><Link className="ing-name-link" href={`/ingredients/${x.id}`}>{x.name}</Link></td><td className="num">{vn((x.pct * g.batch) / 100)}</td><td className="num">{fmtPct(x.pct)}</td></tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <Sub className="analyze-h3">Cách pha</Sub>
      <ol className="cp-steps">{g.steps.map((x) => <li key={x}>{x}</li>)}</ol>
      <Sub className="analyze-h3">Cách dùng</Sub>
      <p>{g.use}</p>
      {g.caution && <p><strong>Lưu ý:</strong> {g.caution}</p>}
      <div className="row wrap-row">
        <Link className="btn secondary" href={g.lab}><Icon name="science" /> Đổi tỷ lệ trong phòng pha chế</Link>
        <Link className="small" href={g.href}>Mở trang công thức để in</Link>
      </div>
    </article>
  )
}
