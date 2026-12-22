'use client'

import { useMemo, useState, useTransition } from 'react'
import { saveQuoteAction } from '@/app/recipes/editor-actions'
import Icon from '@/components/Icon'
import { OFFER_KIND, kitCost, kitNeeds, planPurchase, shopKey, type KitPlan, type Offer } from '@/lib/costing'
import type { Saving } from '@/lib/design'
import { formatVnd } from '@/lib/labels'
import { parseGrams, parseVnd } from '@/lib/price-import'
import { per100g } from '@/lib/suppliers'

export type CostItem = { id: string; name: string; pct: number }
const vnd = (n: number) => formatVnd(Math.round(n))
const grams = (g: number) => `${g < 10 ? String(Math.round(g * 100) / 100).replace('.', ',') : Math.round(g).toLocaleString('vi-VN')} g`

function QuoteForm({ item, shops, onSaved }: { item: CostItem; shops: string[]; onSaved: (o: Offer) => void }) {
  const [price, setPrice] = useState('')
  const [pack, setPack] = useState('')
  const [shop, setShop] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  function save() {
    const price_vnd = parseVnd(price)
    const pack_g = parseGrams(pack)
    if (price_vnd === null) return setError('Giá chưa đúng, ví dụ 120000 hoặc 120k.')
    if (pack_g === null) return setError('Khối lượng chưa đúng, ví dụ 500 hoặc 1kg.')
    if (!shop.trim()) return setError('Ghi tên nơi mua để so sánh.')
    setError(null)
    start(async () => {
      const offer = { ingredient_id: item.id, supplier: shop.replace(/\s+/g, ' ').trim(), price_vnd, pack_g }
      const res = await saveQuoteAction(offer)
      if (res.error) return setError(res.error)
      onSaved({ ...offer, kind: 'mine' })
      setPrice(''); setPack(''); setShop('')
    })
  }
  // Nằm trong form của trình soạn nên không dùng <form> lồng nhau
  return (
    <div className="quote-form">
      <label>Giá một gói<input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="120k" autoComplete="off" /></label>
      <label>Gói nặng<input value={pack} onChange={(e) => setPack(e.target.value)} placeholder="500 g hoặc 1kg" autoComplete="off" /></label>
      <label>Nơi mua<input list="quote-shops" value={shop} onChange={(e) => setShop(e.target.value)} maxLength={120} placeholder="Tên cửa hàng" autoComplete="off" /></label>
      <datalist id="quote-shops">{shops.map((s) => <option key={s} value={s} />)}</datalist>
      <button type="button" className="btn small pill" disabled={pending} onClick={save}>{pending ? 'Đang lưu…' : 'Lưu giá'}</button>
      {error && <p className="error small wide m-0" role="alert">{error}</p>}
    </div>
  )
}

type NumKey = 'batch_g' | 'sets' | 'packaging' | 'labor' | 'margin' | 'ship'
/** Ô số: cho phép xoá trắng khi đang gõ, chỉ nhận giá trị trong khoảng, rời ô thì hiện lại giá trị đang dùng */
function NumField({ label, value, min, max, onValue }: { label: string; value: number; min: number; max: number; onValue: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null)
  return (
    <label>{label}
      <input type="number" min={min} max={max} step="any" value={text ?? value} onBlur={() => setText(null)}
        onChange={(e) => {
          setText(e.target.value)
          const v = Number(e.target.value)
          if (e.target.value !== '' && v >= min && v <= max) onValue(v)
        }} />
    </label>
  )
}

/** Bước giá vốn và bộ kit: báo giá từng nguyên liệu, chọn nơi mua, gợi ý thay rẻ hơn, tính giá bán bộ kit */
export default function CostStep({ items, unmatched, offers, onOffer, target, kit, setKit, savings, onSwap }: {
  items: CostItem[]
  /** nguyên liệu tự nhập, chưa có mã nên chưa ghi giá được */
  unmatched: number
  offers: Offer[]
  onOffer: (o: Offer) => void
  target: number | null
  kit: KitPlan
  setKit: (patch: Partial<KitPlan>) => void
  savings: Saving[]
  onSwap: (s: Saving) => void
}) {
  const [open, setOpen] = useState<string | null>(null)
  const list = useMemo(() => {
    const m = new Map<string, CostItem>()
    for (const i of items) m.set(i.id, { ...i, pct: (m.get(i.id)?.pct ?? 0) + i.pct })
    return [...m.values()].filter((i) => i.pct > 0)
  }, [items])
  const needs = useMemo(() => kitNeeds(list, kit), [list, kit])
  const plans = useMemo(() => planPurchase(needs, offers, kit.ship), [needs, offers, kit.ship])
  const mode = kit.buy
  const plan = plans[mode]
  const cost = kitCost(plan, kit)
  const lineOf = new Map(plan.lines.map((l) => [l.id, l]))
  const shops = [...new Map(offers.map((o) => [shopKey(o.supplier), o.supplier])).values()].slice(0, 200)
  const countOf = (id: string) => offers.filter((o) => o.ingredient_id === id).length
  // Giá nguyên liệu trong 100 g thành phẩm, theo nơi mua đang chọn; nguyên liệu không kèm bộ kit không tính
  const per100 = plan.lines.reduce((s, l) => s + (l.used / (kit.batch_g * kit.sets)) * 100, 0)
  const same = plans.cheapest.total === plans.fewest.total && plans.cheapest.shops.length === plans.fewest.shops.length
  const field = (k: NumKey, text: string, min: number, max: number) => <NumField key={k} label={text} value={kit[k]} min={min} max={max} onValue={(v) => setKit({ [k]: v })} />
  if (!list.length) return <p className="notice">Thêm nguyên liệu và tỷ lệ ở bước Thành phần trước, rồi quay lại đây để tính giá.</p>
  return (
    <>
      <fieldset id="ed-kit">
        <legend>Bộ kit</legend>
        <p className="muted small wide m-0">Một bộ kit là nguyên liệu cân sẵn để người mua tự làm. Phần này chỉ bạn xem được.</p>
        {field('batch_g', 'Thành phẩm mỗi bộ (g)', 1, 100000)}
        {field('sets', 'Số bộ dự định làm', 1, 10000)}
        {field('packaging', 'Bao bì, nhãn mỗi bộ (đồng)', 0, 1e8)}
        {field('labor', 'Công cân, đóng gói mỗi bộ (đồng)', 0, 1e8)}
        {field('margin', 'Lãi mong muốn (% giá bán)', 0, 90)}
        {field('ship', 'Phí gửi mỗi nơi mua (đồng)', 0, 1e7)}
      </fieldset>

      <fieldset id="ed-buy">
        <legend>Nguyên liệu và nơi mua</legend>
        {!same && (
          <div className="wide buy-modes" role="group" aria-label="Cách mua">
            {([['cheapest', 'Tổng tiền thấp nhất'], ['fewest', 'Ít nơi mua nhất']] as const).map(([k, t]) => (
              <button key={k} type="button" className={`buy-mode${mode === k ? ' active' : ''}`} aria-pressed={mode === k} onClick={() => setKit({ buy: k })}>
                <strong>{t}</strong>
                <span className="small">{vnd(plans[k].total)} · {plans[k].shops.length} nơi mua</span>
              </button>
            ))}
          </div>
        )}
        <ul className="cost-list wide">
          {list.map((i) => {
            const out = kit.excluded.includes(i.id)
            const l = lineOf.get(i.id)
            const n = countOf(i.id)
            return (
              <li key={i.id} className={out ? 'out' : undefined}>
                <div className="cost-row">
                  <div className="cost-name">
                    <strong>{i.name}</strong>
                    <span className="muted small">
                      {grams((i.pct / 100) * kit.batch_g)} mỗi bộ{l && <> · {l.packs} gói {grams(l.offer.pack_g)} ở {l.offer.supplier} ({OFFER_KIND[l.offer.kind].toLowerCase()}, {per100g(l.offer.price_vnd / l.offer.pack_g)} / 100 g)</>}
                    </span>
                  </div>
                  <span className="mono cost-money">{out ? 'Không kèm' : l ? vnd(l.buy) : <span className="warn-text">Chưa có giá</span>}</span>
                </div>
                <div className="cost-tools">
                  <label className="check"><input type="checkbox" checked={!out} onChange={() => setKit({ excluded: out ? kit.excluded.filter((x) => x !== i.id) : [...kit.excluded, i.id] })} />Có trong bộ kit</label>
                  <button type="button" className="link-btn small" aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? null : i.id)}>{n ? `Báo giá (${n})` : 'Nhập giá'}</button>
                </div>
                {open === i.id && (
                  <div className="quotes">
                    {offers.filter((o) => o.ingredient_id === i.id).sort((a, b) => a.price_vnd / a.pack_g - b.price_vnd / b.pack_g).map((o, k) => (
                      <p key={k} className="small m-0"><strong>{o.supplier}</strong>: {vnd(o.price_vnd)} / {grams(o.pack_g)} <span className="muted">({per100g(o.price_vnd / o.pack_g)} / 100 g, {OFFER_KIND[o.kind].toLowerCase()})</span></p>
                    ))}
                    <QuoteForm item={i} shops={shops} onSaved={onOffer} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        {unmatched > 0 && <p className="small warn-text wide m-0">{unmatched} nguyên liệu tự nhập chưa tính được giá. Lưu nháp rồi mở lại để nhập giá.</p>}
        <p className="muted small wide m-0">Ghi giá ở nhiều nơi mua cho cùng một món, trang sẽ tự chọn cách mua tốt nhất. Báo giá chỉ bạn xem được.</p>
      </fieldset>

      {savings.length > 0 && (
        <fieldset id="ed-save">
          <legend>Có thể giảm giá vốn</legend>
          <p className="muted small wide m-0">Cùng chức năng, cùng pha, giữ nguyên tỷ lệ. Kết cấu có thể đổi, hãy làm lại mẻ thử sau khi thay.</p>
          <ul className="cost-list wide">
            {savings.slice(0, 5).map((x) => (
              <li key={x.from.id}>
                <div className="cost-row">
                  <span>Đổi <strong>{x.from.name}</strong> sang <strong>{x.to.ing.name}</strong>, giảm {vnd(x.save)} cho 100 g</span>
                  <button type="button" className="btn small secondary pill" onClick={() => onSwap(x)}>Đổi</button>
                </div>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <fieldset id="ed-price">
        <legend>Giá bán gợi ý</legend>
        <dl className="kit-result wide">
          <div className="main"><dt>Giá bán một bộ</dt><dd>{cost.price === null ? 'Chưa đủ giá' : vnd(cost.price)}</dd></div>
          <div><dt>Giá vốn một bộ</dt><dd>{vnd(cost.cost)}{plan.missing.length > 0 && '+'}</dd></div>
          <div><dt>Lãi một bộ</dt><dd>{cost.profit === null ? '–' : vnd(cost.profit)}</dd></div>
          <div><dt>Vốn cho {kit.sets} bộ</dt><dd>{vnd(cost.outlay)}{plan.missing.length > 0 && '+'}</dd></div>
          <div><dt>Bán để hoà vốn</dt><dd>{cost.breakEven === null ? '–' : `${cost.breakEven} bộ`}</dd></div>
          <div><dt>Nguyên liệu trong 100 g</dt><dd className={target !== null && per100 > target ? 'error-text' : undefined}>{vnd(per100)}{plan.missing.length > 0 && '+'}</dd></div>
        </dl>
        {plan.missing.length > 0 && <p className="small warn-text wide m-0">Còn thiếu giá {plan.missing.length} món: {plan.missing.map((m) => m.name).join(', ')}.</p>}
        {cost.breakEven !== null && cost.breakEven > kit.sets && (
          <p className="small warn-text wide m-0">Bán hết {kit.sets} bộ chưa thu đủ vốn, vì nguyên liệu phải mua nguyên gói nên còn dư nhiều. Hãy tìm gói nhỏ hơn hoặc làm nhiều bộ hơn.</p>
        )}
        {target !== null && plan.missing.length === 0 && (
          <p className="small wide m-0">{per100 > target ? `Vượt mức ${vnd(target)} bạn đặt ở bước Yêu cầu ${vnd(per100 - target)}.` : `Trong mức ${vnd(target)} bạn đặt ở bước Yêu cầu.`}</p>
        )}
        <p className="muted small wide m-0">
          Đã tính {kit.waste}% hao hụt khi cân và chia đều phí gửi. Chưa gồm thuế và phí sàn.
        </p>
        <p className="small wide m-0"><Icon name="storefront" /> Khi công thức được duyệt, mở trang công thức và bấm đăng bán bộ kit: trang điền sẵn giá, khối lượng và phần không kèm. Đăng bán cần gói Pro.</p>
      </fieldset>
    </>
  )
}
