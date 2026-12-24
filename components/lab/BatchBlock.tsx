'use client'

import { Fragment, useState } from 'react'
import LoginLink from '@/components/auth/LoginLink'
import { BuyButtons, BuyList, BuyNote } from '@/components/BuyLinks'
import { NumField, QuoteForm } from '@/components/recipes/design/fields'
import type { BuyMap } from '@/lib/buy-links'
import { shopKey, type Offer } from '@/lib/costing'
import { formatVnd } from '@/lib/labels'
import type { Warning } from '@/lib/lab'
import type { BatchInput, BatchResult, BatchWarning } from '@/lib/lab-batch'
import { parseGrams } from '@/lib/price-import'

const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 })
const vnd = (x: number) => formatVnd(Math.round(x))

const TITLE: Partial<Record<BatchWarning['code'], string>> = {
  banned: 'Chất bị cấm hoặc không được tự pha',
  over_limit: 'Vượt mức cho phép',
  hazard: 'Phối hợp cần tránh',
  weak_preservative: 'Hệ bảo quản chưa đủ',
  inhalation: 'Không dùng cho dạng xịt, bột rời',
  not_listed: 'Chất bảo quản chưa có trong danh mục',
  unverified: 'Chưa đối chiếu giới hạn',
  allergen: 'Chất gây dị ứng',
}
/** Đưa cảnh báo của mẻ vào danh sách chung. Thiếu bảo quản và quá liều thường dùng đã có sẵn ở đó nên bỏ qua. */
export function batchToLab({ warnings, phases }: BatchResult): Warning[] {
  const name = new Map(phases.flatMap((p) => p.items.map((i) => [i.id, i.name])))
  return warnings.filter((w) => TITLE[w.code]).map((w) => ({
    severity: w.level === 'red' ? 'critical' : 'warning',
    title: [TITLE[w.code], w.ingredientIds.map((id) => name.get(id)).join(', ')].filter(Boolean).join(': '),
    why: w.message + (w.ref ? ` Căn cứ: ${w.ref}.` : ''),
    ...(w.code === 'over_limit' && w.maxPct ? { fix: `Giảm xuống tối đa ${vn(w.maxPct)}%.` } : {}),
  }))
}

const SIZES = [50, 100, 200, 500]
/** "1.000 g" ở Việt Nam là một nghìn gam, còn "0.5 kg" vẫn là nửa ký */
const readGrams = (s: string) => parseGrams(s.replace(/^\s*[1-9]\d{0,2}(\.\d{3})+(?!\d)/, (m) => m.replaceAll('.', '')))

/** Khối lượng mẻ và bảng cân theo pha */
export function WeighCard({ result, batchG, onBatch }: { result: BatchResult; batchG: number; onBatch: (g: number) => void }) {
  const [text, setText] = useState<string | null>(null)
  const { total, phases } = result
  const typed = text === null ? batchG : readGrams(text)
  const hard = phases.some((p) => p.items.some((i) => i.hardToWeigh))
  return (
    <section className="card lab-batch" id="can-me">
      <div className="lab-batch-head">
        <h3 className="m-0">Cân mẻ</h3>
        <label className="small">Khối lượng mẻ
          <input inputMode="decimal" value={text ?? `${vn(batchG)} g`} onBlur={() => setText(null)}
            onChange={(e) => {
              setText(e.target.value)
              const g = readGrams(e.target.value)
              if (g !== null && g >= 1 && g <= 100000) onBatch(g)
            }} />
        </label>
        <div className="row" role="group" aria-label="Khối lượng hay dùng">
          {SIZES.map((g) => <button key={g} type="button" className="chip" aria-pressed={g === batchG} onClick={() => { setText(null); onBatch(g) }}>{g} g</button>)}
        </div>
      </div>
      {(typed === null || typed < 1 || typed > 100000) && <p className="error small m-0" role="alert">Nhập từ 1 g đến 100 kg, ví dụ 500 g hoặc 0,5 kg.</p>}
      {total.status !== 'ok' && <p className="small warn-text m-0">{total.message}</p>}
      <table className="lab-weigh">
        <thead><tr><th>Nguyên liệu</th><th className="num">%</th><th className="num">Cân</th></tr></thead>
        <tbody>
          {phases.map((p) => (
            <Fragment key={p.code}>
              <tr className="phase"><th scope="rowgroup">{p.name}</th><td className="num">{vn(p.pct)}</td><td className="num">{vn(p.grams)} g</td></tr>
              {p.items.map((i) => (
                <tr key={i.id}><td>{i.name}</td><td className="num">{vn(i.pct)}</td><td className="num">{vn(i.grams)} g{i.hardToWeigh && <span className="warn-text" title="Quá nhỏ với cân 0,01 g"> *</span>}</td></tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
      {hard && <p className="small muted m-0">* Dưới 0,1 g, cân 0,01 g dễ sai trên 5%. Hãy tăng khối lượng mẻ hoặc dùng cân 0,001 g.</p>}
    </section>
  )
}

type Kit = BatchInput['kit']
/** Giá vốn của mẻ, danh sách mua và giá bộ kit */
export function CostCard({ result, kit, setKit, offers, onOffer, buyLinks, loggedIn, loginNext }: {
  result: BatchResult
  kit: Kit
  setKit: (patch: Partial<Kit>) => void
  offers: Offer[]
  onOffer: (o: Offer) => void
  /** link mua trên Shopee, Lazada; món đã có trong tủ thì không hiện */
  buyLinks: BuyMap
  loggedIn: boolean
  /** nơi quay lại sau khi đăng nhập */
  loginNext: string
}) {
  const [open, setOpen] = useState<string | null>(null)
  const { cost, kit: plan, batchG } = result
  if (!cost.items.length) return null
  const buyable = plan.items.filter((i) => i.status !== 'owned' && buyLinks[i.id])
  if (!loggedIn) return (
    <section className="card lab-batch" id="gia-von">
      <h3 className="m-0">Giá vốn và bộ kit</h3>
      <p className="small m-0"><LoginLink why="lab-cost" next={loginNext}>Đăng nhập</LoginLink> để ghi giá nguyên liệu, tính giá vốn của mẻ và giá bán bộ kit. Công thức đang nhập được giữ nguyên.</p>
      {buyable.length > 0 && <BuyList source="lab" items={buyable.map((i) => ({ id: i.id, name: i.name, note: `cần ${vn(i.gramsNeeded)} g`, links: buyLinks[i.id] }))} />}
    </section>
  )
  const shops = [...new Map(offers.map((o) => [shopKey(o.supplier), o.supplier])).values()].slice(0, 200)
  const priced = cost.items.length - cost.missingPrice.length
  const money = (n: number | null) => (n === null ? '–' : vnd(n))
  return (
    <section className="card lab-batch" id="gia-von">
      <h3 className="m-0">Giá vốn và bộ kit</h3>
      {priced > 0 && <dl className="kit-result">
        <div><dt>Nguyên liệu mẻ {vn(batchG)} g</dt><dd>{cost.totalVnd !== null ? vnd(cost.totalVnd) : priced ? `Trên ${vnd(cost.knownVnd)}` : '–'}</dd></div>
        <div><dt>Nguyên liệu mỗi 100 g</dt><dd>{money(cost.vndPerGram === null ? null : cost.vndPerGram * 100)}</dd></div>
        <div><dt>Giá vốn một bộ kit</dt><dd>{money(plan.costPerKitVnd)}</dd></div>
        <div><dt>Giá bán gợi ý</dt><dd>{money(plan.suggestedPriceVnd)}</dd></div>
      </dl>}
      {cost.missingPrice.length > 0 && <p className="small warn-text m-0">Đã có giá {priced}/{cost.items.length} nguyên liệu. Nhập đủ giá để tính giá vốn và giá bán.</p>}
      <div className="lab-kit-fields">
        <NumField label="Số bộ kit" value={kit.sets} min={1} max={10000} onValue={(v) => setKit({ sets: Math.round(v) })} />
        <NumField label="Bao bì mỗi bộ (đ)" value={kit.packaging} min={0} max={1e8} onValue={(v) => setKit({ packaging: v })} />
        <NumField label="Phí gửi mỗi nơi (đ)" value={kit.ship} min={0} max={1e7} onValue={(v) => setKit({ ship: v })} />
        <NumField label="Lãi (% giá bán)" value={kit.margin} min={0} max={90} onValue={(v) => setKit({ margin: v })} />
      </div>
      <div>
        <h4 className="lab-buy-title">Cần mua cho {plan.sets} bộ</h4>
        <ul className="cost-list">
          {plan.items.map((i) => (
            <li key={i.id}>
              <div className="cost-row">
                <div className="cost-name">
                  <strong>{i.name}</strong>
                  <span className="muted small">
                    {vn(i.gramsNeeded)} g{i.status === 'owned' && ' · đã có trong tủ'}{i.status === 'buy' && ` · ${i.packs} gói ${vn(i.packG!)} g ở ${i.supplier}`}
                  </span>
                </div>
                <span className="cost-money">
                  {i.buyVnd !== null && <span className="mono">{vnd(i.buyVnd)} </span>}
                  <button type="button" className="link-btn small" aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? null : i.id)}>{i.status === 'buy' ? 'Thêm giá' : 'Nhập giá'}</button>
                </span>
              </div>
              {i.status !== 'owned' && <BuyButtons id={i.id} name={i.name} links={buyLinks[i.id]} source="lab" />}
              {open === i.id && <div className="quotes"><QuoteForm item={i} shops={shops} onSaved={(o) => { onOffer(o); setOpen(null) }} /></div>}
            </li>
          ))}
        </ul>
        {buyable.length > 0 && <div className="mt-s"><BuyNote /></div>}
      </div>
      {plan.goodsVnd > 0 && <p className="small m-0">Tiền hàng {vnd(plan.goodsVnd)} khi mua nguyên gói, phí gửi {vnd(plan.shipVnd)} từ {plan.shops.length} nơi mua.</p>}
      <p className="small muted m-0">
        Đã cộng {kit.waste}% hao hụt khi cân.{plan.selfPrepared.length > 0 && ` ${plan.selfPrepared.join(', ')}: người làm tự chuẩn bị, không tính tiền.`} Muốn bán kit, mở công thức trong trình soạn và gửi duyệt trước.
      </p>
    </section>
  )
}
