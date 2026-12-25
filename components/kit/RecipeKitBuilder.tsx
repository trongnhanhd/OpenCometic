'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { loadCheckout, placeKitOrder, quoteRecipeKit, type CheckoutInfo, type PlacedOrder, type Result } from '@/app/kits/shop-actions'
import Icon from '@/components/Icon'
import {
  KIT_DEFAULT_G, KIT_MAX_G, KIT_MIN_G, KIT_SIZES, PAY_LABEL, batchesText, canBuy, fmtG, kitAddons, kitTotals, needText, packText, shownPack,
  type KitAddonKey, type KitItem, type KitOrder, type KitQuote, type KitSource,
} from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { paymentConfigured } from '@/lib/payment'
import KitPlaced from './KitPlaced'

type Pay = KitOrder['payment_method']
/** Chưa cấu hình tài khoản nhận tiền thì chỉ nhận COD */
const PAYS: Pay[] = paymentConfigured() ? ['VIETQR', 'COD'] : ['COD']
const OFFLINE = 'Mất kết nối. Hãy kiểm tra mạng rồi thử lại'
const parseGrams = (s: string) => {
  const n = Math.round(Number(s.replace(',', '.')) * 100) / 100
  return n >= KIT_MIN_G && n <= KIT_MAX_G ? n : null
}

/** Báo giá theo cỡ mẻ. Giữ bảng cũ trong lúc tính lại; trả lời về trễ của cỡ mẻ trước thì bỏ qua. */
function useKitQuote(source: KitSource, grams: number | null, active: boolean) {
  const key = JSON.stringify(source)
  const [round, setRound] = useState(0)
  const want = `${key}|${grams}|${round}`
  const [got, setGot] = useState<{ want: string; result: Result<KitQuote> } | null>(null)
  const [kit, setKit] = useState<KitQuote | null>(null)
  const have = got?.want === want
  useEffect(() => {
    if (grams == null || !active || have) return
    let live = true
    quoteRecipeKit(JSON.parse(key) as KitSource, grams).catch((): Result<KitQuote> => ({ ok: false, error: OFFLINE })).then((result) => {
      if (!live) return
      setGot({ want, result })
      setKit(result.ok ? result.data : null)
    })
    return () => { live = false }
  }, [key, grams, want, active, have])
  const reload = useCallback(() => setRound((n) => n + 1), [])
  return { kit, loading: grams != null && !have, error: got && have && !got.result.ok ? got.result.error : null, reload }
}

function ItemRow({ item, on, onToggle }: { item: KitItem; on: boolean; onToggle: () => void }) {
  const ok = canBuy(item)
  const pack = shownPack(item)
  const batches = batchesText(pack)
  return (
    <li className={on ? undefined : 'off'}>
      <label>
        <input type="checkbox" checked={on} disabled={!ok} onChange={onToggle} />
        <span className="kit-item">
          <strong>{item.name_vi}</strong>
          <span className="small muted">Cần {needText(item.needed_gram)} <span aria-hidden="true">·</span> {item.sellable ? '' : 'quy cách lẻ '}<span className="kit-pack">{packText(pack)}</span></span>
          {batches && <span className="small kit-batches">{batches}</span>}
          {item.sellable && !ok && <span className="small kit-out">Không đủ hàng cho cỡ mẻ này</span>}
        </span>
        <span className="kit-price">
          {item.sellable ? formatVnd(Number(item.line_total_vnd)) : <span className="small muted">Chưa có giá</span>}
          {item.sellable && <span className="tiny muted">{formatVnd(Number(item.unit_price_vnd))}/g</span>}
        </span>
      </label>
    </li>
  )
}

export type KitProps = {
  source: KitSource
  title: string
  grams?: number
  /** Trang đi chợ để tự mua từng món */
  selfBuyHref?: string
}

/**
 * Đặt bộ kit trong một bước: cỡ mẻ, danh sách món quy ra gói lẻ, bộ mua kèm, nơi giao và mã VietQR.
 * Đóng ngăn kéo rồi mở lại thì cỡ mẻ, món đã bỏ và chữ đã gõ vẫn còn.
 */
export default function RecipeKitBuilder({ source, grams: first = KIT_DEFAULT_G, selfBuyHref, active = true, onPlaced }: Omit<KitProps, 'title'> & { /** đang mở: chưa mở thì chưa hỏi giá */ active?: boolean; onPlaced?: (placed: boolean) => void }) {
  const start = parseGrams(String(first)) ?? KIT_DEFAULT_G
  const [custom, setCustom] = useState<string | null>(KIT_SIZES.includes(start) ? null : String(start))
  const [grams, setGrams] = useState<number | null>(start)
  // Món người mua tự bỏ: giữ nguyên khi đổi cỡ mẻ
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set())
  const [extras, setExtras] = useState<ReadonlySet<KitAddonKey>>(new Set())
  const { kit, loading, error, reload } = useKitQuote(source, grams, active)

  const [info, setInfo] = useState<Result<CheckoutInfo> | null>(null)
  const [infoRound, setInfoRound] = useState(0)
  const [chosen, setChosen] = useState<Pay | null>(null)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<{ text: string; lost?: boolean; /** những gì người mua đã đồng ý ở lần gửi bị lỗi */ items: string[]; total: number } | null>(null)
  const [placed, setPlaced] = useState<PlacedOrder | null>(null)

  // Đang gõ cỡ mẻ khác: chờ gõ xong mới tính
  useEffect(() => {
    if (custom == null) return
    const t = setTimeout(() => setGrams(parseGrams(custom)), 500)
    return () => clearTimeout(t)
  }, [custom])

  const materials = kit?.items.filter((i) => i.kind === 'ingredient') ?? []
  const addons = kit ? kitAddons(kit) : []
  const picked = [...materials.filter((i) => canBuy(i) && !skipped.has(i.id)), ...addons.flatMap((a) => (a.ok && extras.has(a.key) ? a.items : []))]
  const missing = materials.filter((i) => !canBuy(i)).length
  const open = materials.some(canBuy)

  const needInfo = active && open && !info
  useEffect(() => {
    if (!needInfo) return
    let live = true
    loadCheckout().catch((): Result<CheckoutInfo> => ({ ok: false, error: OFFLINE })).then((x) => { if (live) setInfo(x) })
    return () => { live = false }
  }, [needInfo, infoRound])

  const last = info?.ok ? info.data.last : null
  const pay = chosen ?? PAYS.find((p) => p === last?.payment) ?? PAYS[0]
  const sums = kit && kitTotals(kit, picked, pay)
  const saved = kit && PAYS.length > 1 ? kitTotals(kit, picked, 'COD').total - kitTotals(kit, picked, 'VIETQR').total : 0
  // Lần gửi trước lỗi vì hết hàng hoặc đổi giá: nói rõ món nào mất và tổng mới trước khi người mua bấm lại
  const gone = failed ? failed.items.filter((n) => !picked.some((i) => i.name_vi === n)) : []
  const repriced = failed != null && sums != null && sums.total !== failed.total
  const flip = <T,>(old: ReadonlySet<T>, id: T) => {
    const next = new Set(old)
    if (!next.delete(id)) next.add(id)
    return next
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    // Gửi bằng tay thay vì <form action> để khi lỗi, mọi ô vẫn giữ nguyên chữ vừa gõ
    e.preventDefault()
    if (sending || loading || !kit || !sums || !picked.length) return
    const form = new FormData(e.currentTarget)
    const text = (k: string) => String(form.get(k) ?? '').trim()
    const agreed = { items: picked.map((i) => i.name_vi), total: sums.total }
    const lines = new Set(picked.map((i) => i.id))
    setSending(true)
    setFailed(null)
    try {
      const r = await placeKitOrder({
        source, grams: Number(kit.batch_size_gram), equipment: picked.some((i) => i.kind === 'equipment'), exclude: kit.items.filter((i) => !lines.has(i.id)).map((i) => i.id),
        total: sums.total, payment: pay, recipient: text('recipient'), phone: text('phone'), province: text('province'), address: text('address'), note: text('note'),
      })
      if (r.ok) { setPlaced(r.data); onPlaced?.(true) }
      else { setFailed({ text: r.error, ...agreed }); reload() }
    } catch {
      setFailed({ text: 'Mất kết nối khi đang gửi, nên chưa rõ đơn đã được tạo chưa', lost: true, ...agreed })
    }
    setSending(false)
  }

  if (placed) return <div className="kit-builder"><KitPlaced order={placed} /></div>

  return (
    <form className="kit-builder" onSubmit={submit}>
      <div className="kit-builder-body" aria-busy={loading}>
        <fieldset className="kit-sizes">
          <legend>Cỡ mẻ muốn mua</legend>
          <div className="chips">
            {KIT_SIZES.map((g) => <button key={g} type="button" className={`chip big${custom == null && grams === g ? ' active' : ''}`} aria-pressed={custom == null && grams === g} onClick={() => { setCustom(null); setGrams(g) }}>Mẻ {g}g</button>)}
            <button type="button" className={`chip big${custom != null ? ' active' : ''}`} aria-pressed={custom != null} onClick={() => setCustom((c) => c ?? '')}>Khác</button>
            {custom != null && (
              <label className="kit-custom">
                <input inputMode="decimal" autoFocus={custom === ''} value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }} aria-label="Cỡ mẻ khác, tính bằng gram" /> g
              </label>
            )}
          </div>
          {custom != null && custom !== '' && parseGrams(custom) == null && <p className="small kit-out m-0">Nhập từ {KIT_MIN_G} đến {KIT_MAX_G.toLocaleString('vi-VN')} g.</p>}
        </fieldset>

        {error ? (
          <div className="notice" role="alert"><p className="m-0">{error}.</p><button type="button" className="btn secondary pill small-btn mt-s" onClick={reload}>Thử lại</button></div>
        ) : !kit ? (
          loading && <Skeleton text="Đang tính bộ kit" />
        ) : (
          <div className={loading ? 'kit-stale' : undefined}>
            {!open && (
              <div className="notice mt-s">
                <p className="m-0"><strong>Bộ kit cho công thức này chưa mở bán.</strong> Chúng tôi chưa có đủ giá và hàng, nên chưa nhận đơn. Bảng dưới là quy cách lẻ nên tìm khi tự mua.</p>
                {selfBuyHref && <p className="m-0 mt-s"><Link className="btn pill small-btn" href={selfBuyHref} prefetch={false}><Icon name="shopping_cart" /> Tự đi chợ mua từng món</Link></p>}
              </div>
            )}
            <h3 className="kit-head">Nguyên liệu {open && <span className="small muted">Bỏ tick món bạn đã có ở nhà</span>}</h3>
            <ul className={`kit-items${open ? '' : ' kit-closed'}`}>{materials.map((i) => <ItemRow key={i.id} item={i} on={canBuy(i) && !skipped.has(i.id)} onToggle={() => setSkipped((s) => flip(s, i.id))} />)}</ul>
            {open && missing > 0 && <p className="small m-0">{missing} món chưa giao được nên không tính tiền. Bạn vẫn đặt được các món còn lại.</p>}
            {kit.self_prepared.map((w) => <p key={w.id} className="small muted m-0">{w.name_vi} ({fmtG(w.needed_gram)}) không có trong bộ kit, bạn tự chuẩn bị.</p>)}

            {open && (
              <fieldset className="kit-addons">
                <legend>Mua kèm</legend>
                {addons.map((a) => (
                  <label key={a.key} className="kit-tools">
                    <input type="checkbox" checked={a.ok && extras.has(a.key)} disabled={!a.ok} onChange={() => setExtras((s) => flip(s, a.key))} />
                    <span>
                      <strong>{a.label}{a.priced && <> <span className="nowrap">(+{formatVnd(a.price)})</span></>}</strong>
                      <span className="small muted">{a.ok ? a.items.map((i) => i.name_vi).join(', ') : a.priced ? 'Tạm hết hàng' : 'Chưa mở bán'}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </div>
        )}

        {open && (
          <fieldset className="kit-ship-form">
            <legend>Giao hàng</legend>
            {!info ? <Skeleton text="Đang tải" />
              : !info.ok ? <div className="notice" role="alert"><p className="m-0">{info.error}.</p><button type="button" className="btn secondary pill small-btn mt-s" onClick={() => { setInfo(null); setInfoRound((n) => n + 1) }}>Thử lại</button></div>
                : (
                  <>
                    <div className="kit-two">
                      <label className="field"><span>Họ tên</span><input name="recipient" required minLength={2} maxLength={80} autoComplete="name" defaultValue={last!.recipient} /></label>
                      <label className="field"><span>Số điện thoại / Zalo</span><input name="phone" type="tel" required maxLength={20} autoComplete="tel" pattern="[+]?[0-9 .\-]{9,20}" title="Số điện thoại Việt Nam, ví dụ 0912 345 678" defaultValue={last!.phone} /></label>
                    </div>
                    <div className="kit-two">
                      <label className="field"><span>Tỉnh, thành phố</span>
                        <select name="province" required defaultValue={last!.province}>
                          <option value="" disabled>Chọn</option>
                          {info.data.provinces.map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
                        </select>
                      </label>
                      <label className="field"><span>Địa chỉ nhận hàng</span><input name="address" required minLength={5} maxLength={300} autoComplete="street-address" placeholder="Số nhà, đường, phường hoặc xã" defaultValue={last!.address} /></label>
                    </div>
                    <details className="small"><summary>Thêm ghi chú</summary><label className="field"><span className="sr-only">Ghi chú</span><input name="note" maxLength={500} placeholder="Giờ nhận hàng" /></label></details>
                    <div className="kit-pays" role="radiogroup" aria-label="Thanh toán">
                      {PAYS.map((p) => <label key={p}><input type="radio" name="payment" value={p} checked={p === pay} onChange={() => setChosen(p)} /><span>{PAY_LABEL[p]}{p === 'VIETQR' && saved > 0 && <span className="small kit-save">Giảm {formatVnd(saved)} phí gửi</span>}</span></label>)}
                    </div>
                  </>
                )}
          </fieldset>
        )}
      </div>

      {open && sums && (
        <footer className="kit-foot kit-foot-order">
          <div aria-live="polite">
            <span className="small">Tổng tiền Bộ Kit</span>
            <strong className="kit-sum">{formatVnd(sums.total)}</strong>
            <span className="small muted">{picked.length > 0 ? <>{picked.length} món {formatVnd(sums.goods)}, {sums.ship ? `phí gửi ${formatVnd(sums.ship)}` : 'miễn phí gửi'}</> : 'Hãy chọn ít nhất một món'}</span>
          </div>
          {failed && !loading && (
            <p className="error m-0" role="alert">
              {gone.length > 0 ? `Vừa hết hàng: ${gone.join(', ')}. Tổng tiền mới là ${formatVnd(sums.total)}.` : repriced ? `Giá vừa thay đổi. Tổng tiền mới là ${formatVnd(sums.total)}.` : `${failed.text}.`}
              {failed.lost && <> Hãy xem <Link href="/cua-toi/don-hang">Đơn bộ kit</Link> trước khi đặt lại.</>}
            </p>
          )}
          <button type="submit" className="btn pill" disabled={sending || loading || !info?.ok || !picked.length}>
            {sending ? 'Đang đặt…' : loading ? 'Đang tính lại giá…' : pay === 'VIETQR' ? 'Đặt Bộ Kit & Hiện mã VietQR' : 'Đặt Bộ Kit, trả tiền khi nhận'}
          </button>
        </footer>
      )}
    </form>
  )
}

const Skeleton = ({ text }: { text: string }) => (
  <div className="kit-skeleton" role="status"><span className="sr-only">{text}</span>{[0, 1, 2, 3].map((n) => <span key={n} aria-hidden="true" />)}</div>
)
