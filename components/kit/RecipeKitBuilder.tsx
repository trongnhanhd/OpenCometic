'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { quoteRecipeKit, type Result } from '@/app/kits/shop-actions'
import Icon from '@/components/Icon'
import { KIT_MAX_G, KIT_MIN_G, KIT_SIZES, batchesText, canBuy, fmtG, kitTotals, needText, packText, type KitItem, type KitQuote, type KitSource } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import KitCheckoutDrawer, { PAYS } from './KitCheckoutDrawer'

const OFFLINE = 'Mất kết nối. Hãy kiểm tra mạng rồi thử lại'
const parseGrams = (s: string) => {
  const n = Math.round(Number(s.replace(',', '.')) * 100) / 100
  return n >= KIT_MIN_G && n <= KIT_MAX_G ? n : null
}

/** Báo giá theo cỡ mẻ. Giữ bảng cũ trong lúc tính lại; trả lời về trễ của cỡ mẻ trước thì bỏ qua. */
function useKitQuote(source: KitSource, grams: number | null) {
  const key = JSON.stringify(source)
  const [round, setRound] = useState(0)
  const want = `${key}|${grams}|${round}`
  const [got, setGot] = useState<{ want: string; result: Result<KitQuote> } | null>(null)
  const [kit, setKit] = useState<KitQuote | null>(null)
  useEffect(() => {
    if (grams == null) return
    let live = true
    quoteRecipeKit(JSON.parse(key) as KitSource, grams).catch((): Result<KitQuote> => ({ ok: false, error: OFFLINE })).then((result) => {
      if (!live) return
      setGot({ want, result })
      setKit(result.ok ? result.data : null)
    })
    return () => { live = false }
  }, [key, grams, want])
  const reload = useCallback(() => setRound((n) => n + 1), [])
  return { kit, loading: grams != null && got?.want !== want, error: got?.want === want && !got.result.ok ? got.result.error : null, reload }
}

function ItemRow({ item, on, onToggle }: { item: KitItem; on: boolean; onToggle: () => void }) {
  const ok = canBuy(item)
  return (
    <li className={on ? undefined : 'off'}>
      <label>
        <input type="checkbox" checked={on} disabled={!ok} onChange={onToggle} />
        <span className="kit-item">
          <strong>{item.name_vi}</strong>
          {item.kind === 'ingredient' && <span className="small muted">Cần {needText(item.needed_gram)}{item.sellable && <>, nhận {packText(item)}{batchesText(item) && ` (${batchesText(item)})`}, <span className="nowrap">{formatVnd(Number(item.unit_price_vnd))}/g</span></>}</span>}
          {!ok && <span className="small kit-out">{item.sellable ? 'Không đủ hàng cho cỡ mẻ này' : 'Chưa bán, bạn cần tự mua'}</span>}
        </span>
        <span className="kit-price">{item.sellable ? formatVnd(Number(item.line_total_vnd)) : '–'}</span>
      </label>
    </li>
  )
}

type Props = { source: KitSource; title: string; grams?: number }

/** Chọn cỡ mẻ, bỏ món đã có ở nhà, thêm dụng cụ, rồi mở form đặt hàng */
export default function RecipeKitBuilder({ source, title, grams: first = KIT_SIZES[0], onDone }: Props & { onDone?: () => void }) {
  const start = parseGrams(String(first)) ?? KIT_SIZES[0]
  const [custom, setCustom] = useState<string | null>(KIT_SIZES.includes(start) ? null : String(start))
  const [grams, setGrams] = useState<number | null>(start)
  // Món người mua tự bỏ: giữ nguyên khi đổi cỡ mẻ
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set())
  const [tools, setTools] = useState(false)
  const [checkout, setCheckout] = useState(false)
  const { kit, loading, error, reload } = useKitQuote(source, grams)

  // Đang gõ cỡ mẻ khác: chờ gõ xong mới tính
  useEffect(() => {
    if (custom == null) return
    const t = setTimeout(() => setGrams(parseGrams(custom)), 500)
    return () => clearTimeout(t)
  }, [custom])

  const toggle = (id: string) => setSkipped((old) => {
    const next = new Set(old)
    if (!next.delete(id)) next.add(id)
    return next
  })
  const isOn = (i: KitItem) => canBuy(i) && !skipped.has(i.id) && (i.kind === 'ingredient' || tools)
  const materials = kit?.items.filter((i) => i.kind === 'ingredient') ?? []
  const equipment = kit?.items.filter((i) => i.kind === 'equipment') ?? []
  const picked = kit?.items.filter(isOn) ?? []
  const missing = materials.filter((i) => !canBuy(i))
  const cod = kit && kitTotals(kit, picked, 'COD')
  const vietqr = kit && kitTotals(kit, picked, 'VIETQR')
  const saved = cod && vietqr && PAYS.includes('VIETQR') ? cod.total - vietqr.total : 0
  const row = (i: KitItem) => <ItemRow key={i.id} item={i} on={isOn(i)} onToggle={() => toggle(i.id)} />

  return (
    <div className="kit-builder">
      <div className="kit-builder-body" aria-busy={loading}>
        <fieldset className="kit-sizes">
          <legend>Cỡ mẻ muốn làm</legend>
          <div className="chips">
            {KIT_SIZES.map((g) => <button key={g} type="button" className={`chip big${custom == null && grams === g ? ' active' : ''}`} aria-pressed={custom == null && grams === g} onClick={() => { setCustom(null); setGrams(g) }}>{g} g</button>)}
            <button type="button" className={`chip big${custom != null ? ' active' : ''}`} aria-pressed={custom != null} onClick={() => setCustom((c) => c ?? '')}>Khác</button>
            {custom != null && <label className="kit-custom"><input inputMode="decimal" autoFocus={custom === ''} value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Cỡ mẻ khác, tính bằng gram" /> g</label>}
          </div>
          {custom != null && custom !== '' && parseGrams(custom) == null && <p className="small kit-out m-0">Nhập từ {KIT_MIN_G} đến {KIT_MAX_G.toLocaleString('vi-VN')} g.</p>}
        </fieldset>

        {error ? (
          <div className="notice" role="alert"><p className="m-0">{error}.</p><button type="button" className="btn secondary pill small-btn mt-s" onClick={reload}>Thử lại</button></div>
        ) : !kit ? (
          loading && <div className="kit-skeleton" role="status"><span className="sr-only">Đang tính bộ kit</span>{[0, 1, 2, 3].map((n) => <span key={n} aria-hidden="true" />)}</div>
        ) : (
          <div className={loading ? 'kit-stale' : undefined}>
            <h3 className="kit-head">Nguyên liệu <span className="small muted">Bỏ tick món bạn đã có ở nhà</span></h3>
            <ul className="kit-items">{materials.map(row)}</ul>
            {missing.length > 0 && <p className="small m-0">{missing.length} món chưa giao được nên không tính tiền. Bạn vẫn đặt được các món còn lại.</p>}
            {kit.self_prepared.map((w) => <p key={w.id} className="small muted m-0">{w.name_vi} ({fmtG(w.needed_gram)}) không có trong bộ kit, bạn tự chuẩn bị.</p>)}
            {equipment.length > 0 && (
              <>
                <label className="kit-tools">
                  <input type="checkbox" checked={tools} onChange={(e) => setTools(e.target.checked)} />
                  <span><strong>Mua kèm bộ dụng cụ cơ bản</strong><span className="small muted">{equipment.map((i) => i.name_vi).join(', ')}</span></span>
                </label>
                {tools && <ul className="kit-items">{equipment.map(row)}</ul>}
              </>
            )}
          </div>
        )}
      </div>

      <footer className="kit-foot">
        <div aria-live="polite">
          {cod && picked.length > 0 ? (
            <>
              <strong className="kit-sum">{formatVnd(cod.total)}</strong>
              <span className="small muted">{picked.length} món {formatVnd(cod.goods)}, {cod.ship ? `phí gửi ${formatVnd(cod.ship)}` : 'miễn phí gửi'}</span>
              {saved > 0 && <span className="small kit-save">Chuyển khoản trước giảm {formatVnd(saved)}</span>}
            </>
          ) : <span className="small muted">{kit ? 'Hãy chọn ít nhất một món' : ' '}</span>}
        </div>
        <button type="button" className="btn pill" disabled={loading || !picked.length} onClick={() => setCheckout(true)}><Icon name="shopping_cart" /> Đặt mua</button>
      </footer>

      {checkout && kit && cod && vietqr && (
        <KitCheckoutDrawer title={title} items={picked.map((i) => i.name_vi)} sums={{ COD: cod, VIETQR: vietqr }} loading={loading}
          order={{ source, grams: Number(kit.batch_size_gram), equipment: tools, exclude: kit.items.filter((i) => !isOn(i)).map((i) => i.id) }}
          onStale={reload} onClose={(done) => { setCheckout(false); if (done) { reload(); onDone?.() } }} />
      )}
    </div>
  )
}

/** Nút mở hộp chọn bộ kit. Khách được đưa tới trang đăng nhập rồi quay lại, vì lượng gam cho biết tỷ lệ của công thức. */
export function KitBuilderButton({ loggedIn, loginNext, className = 'btn pill small-btn', ...props }: Props & { loggedIn: boolean; loginNext: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (open) dialog.current?.showModal() }, [open])
  if (!loggedIn) return <Link className={className} href={`/login?next=${encodeURIComponent(loginNext)}`}>Mua bộ kit</Link>
  const close = () => dialog.current?.close()
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>Mua bộ kit</button>
      {open && (
        <dialog ref={dialog} className="kit-dialog" aria-label={`Bộ kit ${props.title}`} onClose={(e) => { if (e.target === e.currentTarget) setOpen(false) }}
          onClick={(e) => { if (e.target === e.currentTarget) close() }}>
          <div className="kit-dialog-in">
            <header><div><h2>Bộ kit nguyên liệu</h2><p className="small muted m-0">{props.title}</p></div><button type="button" className="icon-btn" onClick={close} aria-label="Đóng"><Icon name="close" /></button></header>
            <RecipeKitBuilder {...props} onDone={close} />
          </div>
        </dialog>
      )}
    </>
  )
}
