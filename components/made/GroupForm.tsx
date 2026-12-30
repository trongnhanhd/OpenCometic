'use client'

import Empty from '@/components/Empty'
import Link from '@/components/Link'
import { useRouter } from 'next/navigation'
import { useCallback, useState, useTransition, type FormEvent } from 'react'
import type { CheckoutInfo } from '@/app/kits/shop-actions'
import Icon from '@/components/Icon'
import ShipFields, { readShip } from '@/components/kit/ShipFields'
import { fmtG, shipFee } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { GROUP_MAX_QTY, MAKER_KIND, groupShare, madePrice, madeSizes, nearestSize, withMe, type MadeGroup, type MadeQuote } from '@/lib/made'
import Countdown from './Countdown'
import { joinGroup } from './group-actions'
import GroupCard from './GroupCard'
import { QtyField, SizePick, readQty } from './SizePick'

type Place = { id: string | null; name: string; hint: string; pct: number; prices: { base_vnd: number; step_vnd: number }; group: MadeGroup | null }

/** Nơi đang có người đặt chung đứng trước, sắp khoá trước lên đầu; sau đó là nơi mở được đợt mới */
function places(q: MadeQuote): Place[] {
  const groups = q.groups.map((g): Place => ({ id: g.maker?.id ?? null, name: g.maker?.name ?? 'OpenCosmetic', hint: g.maker ? MAKER_KIND[g.maker.kind] : '', pct: g.price_pct, prices: g, group: g }))
  const free: Place[] = [
    ...(q.self ? [{ id: null, name: 'OpenCosmetic', hint: '', pct: 100, prices: q, group: null }] : []),
    ...q.makers.map((m) => ({ id: m.id, name: m.name, hint: MAKER_KIND[m.kind], pct: m.price_pct, prices: q, group: null })),
  ]
  return [...groups, ...free.filter((p) => !groups.some((g) => g.id === p.id))]
}

/** Đặt chung: chọn nơi đang có người đặt hoặc mở đợt mới, rồi ghi phần của mình. Chưa phải trả tiền cho tới lúc khoá. */
export default function GroupForm({ recipeId, quote: q, info, grams: first, at }: { recipeId: string; quote: MadeQuote; info: CheckoutInfo; grams?: number; /** nơi làm chọn sẵn từ liên kết */ at?: string }) {
  const router = useRouter()
  const list = places(q)
  const [key, setKey] = useState<string | null | undefined>(at && at !== '1' ? at : undefined)
  const place = list.find((p) => p.id === key) ?? list.find((p) => p.group?.mine) ?? list[0]
  const group = place?.group ?? null
  const mine = group?.mine ?? null
  const [picked, setPicked] = useState<number | null>(null)
  const [qtyText, setQtyText] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [ended, setEnded] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [sending, start] = useTransition()
  const onEnd = useCallback(() => setEnded(true), [])

  if (!place) return <p className="notice">Hiện chưa có nơi nào nhận đặt chung.</p>
  if (mine && !editing)
    return (
      <div className="kit-builder"><div className="kit-builder-body">
        <p className="m-0" role="status"><Icon name="check_circle" /> <strong>Bạn đang ở trong đợt đặt chung này</strong></p>
        <GroupCard group={group!} onEdit={() => { setPicked(null); setQtyText(null); setEditing(true) }} onEnd={onEnd} />
        <p className="small m-0">Chưa phải trả tiền. Khoá đơn xong bạn nhận thông báo kèm giá cuối và mã VietQR, trả trong {q.group_pay_hours} giờ. Đợt này cũng nằm ở <Link href="/cua-toi/don-hang">Đơn hàng của tôi</Link>.</p>
      </div></div>
    )

  const grams = nearestSize(picked ?? mine?.gram ?? first ?? 50, q.max_gram)
  const text = qtyText ?? String(mine?.quantity ?? 1)
  const qty = readQty(text, GROUP_MAX_QTY)
  const price = (g: number, n: number) => groupShare(place.prices, place.pct, withMe(group, g, n), g, n)
  const goods = price(grams, qty ?? 1)
  const solo = madePrice(place.prices, grams, place.pct) * (qty ?? 1)
  const ship = shipFee(goods, 'VIETQR', q.ship_fee_vnd, q)
  const all = withMe(group, grams, qty ?? 1)

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (sending || !qty) return
    const ship = readShip(new FormData(e.currentTarget))
    setFailed(null)
    start(async () => {
      const r = await joinGroup({ recipeId, maker: place.id, grams, quantity: qty, ...ship }).catch(() => ({ ok: false as const, error: 'Mất kết nối khi đang gửi. Tải lại trang để xem bạn đã vào đợt chưa' }))
      if (r.ok) { setKey(place.id); setEditing(false); setEnded(false) } else setFailed(r.error)
      router.refresh()
    })
  }

  return (
    <form className="kit-builder" onSubmit={submit}>
      <div className="kit-builder-body">
        {ended && <p className="notice small m-0" role="status">Đợt vừa rồi đã khoá. Nếu bạn ở trong đợt, giá cuối và mã trả tiền nằm ở <Link href="/cua-toi/don-hang">Đơn hàng của tôi</Link>.</p>}
        <fieldset className="maker-pick" disabled={!!mine}>
          <legend>{q.groups.length > 0 ? 'Nơi làm, nơi đang có người đặt đứng trước' : 'Nơi làm'}</legend>
          {list.map((p) => (
            <label key={p.id ?? 'oc'} className={p === place ? 'on' : ''}>
              <input type="radio" name="place" checked={p === place} onChange={() => setKey(p.id)} />
              <span>
                <strong>{p.name} {p.id && <Icon name="verified" label="Đã được xác nhận" />}</strong>
                <span className="small muted">{p.group ? <>{p.group.people} người, {fmtG(p.group.total_gram)} · khoá sau <Countdown until={p.group.closes_at} /></> : `${p.hint ? `${p.hint} · mở` : 'Mở'} đợt mới, gom ${q.group_hours} giờ`}</span>
              </span>
              <span className="maker-price">{formatVnd(groupShare(p.prices, p.pct, withMe(p.group, 50, 1), 50, 1))}<span className="small muted block">50 g</span></span>
            </label>
          ))}
        </fieldset>
        <SizePick sizes={madeSizes(q.max_gram)} grams={grams} price={(g) => price(g, 1)} onPick={setPicked} />
        <QtyField value={text} max={GROUP_MAX_QTY} onChange={setQtyText} />
        <p className="small m-0">{all.people > 1 ? `Có bạn là ${all.people} người, tổng ${fmtG(all.total_gram)}. Giá cả mẻ chia theo khối lượng mỗi người đặt.` : 'Bạn là người đầu tiên. Thêm người vào thì giá chia theo khối lượng mỗi người đặt; không có ai thì như đặt riêng.'} Giá chốt lúc khoá đơn, không cao hơn {formatVnd(solo)}.</p>
        <fieldset className="kit-ship-form">
          <legend>Giao hàng</legend>
          <ShipFields info={info} pays={[]} pay="VIETQR" onPay={() => {}} saved={0} />
          {place.id && <p className="small muted m-0">Bạn trả tiền cho OpenCosmetic. Sau đó {place.name} nhận công thức, tên, số điện thoại và địa chỉ của bạn để làm và gửi hàng.</p>}
        </fieldset>
      </div>
      <footer className="kit-foot kit-foot-order">
        <div aria-live="polite">
          <span className="small">Tạm tính, chưa phải trả tiền</span>
          <strong className="kit-sum">{qty ? formatVnd(goods + ship) : <Empty />}</strong>
          <span className="small muted">{qty ? <>{qty} × {fmtG(grams)} là {formatVnd(goods)}{goods < solo && <> <s>{formatVnd(solo)}</s></>}, {ship ? `phí gửi ${formatVnd(ship)}` : 'miễn phí gửi'}</> : `Số lượng từ 1 đến ${GROUP_MAX_QTY}`}</span>
        </div>
        {failed && !sending && <p className="error m-0" role="alert">{failed}.</p>}
        <button type="submit" className="btn" disabled={sending || !qty}>{sending ? 'Đang gửi…' : mine ? 'Lưu thay đổi' : group ? 'Vào đợt đặt chung' : `Mở đợt, gom ${q.group_hours} giờ`}</button>
        {mine && <button type="button" className="btn secondary" onClick={() => setEditing(false)}>Thôi</button>}
      </footer>
    </form>
  )
}
