'use client'

import Link from '@/components/Link'
import { useSearchParams } from 'next/navigation'
import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Icon from '@/components/Icon'
import { TRAY_MAX, draftFromTray, labParam, readTray, trayString, type TrayIngredient } from '@/lib/tray'

type Tray = { items: TrayIngredient[]; set: (items: TrayIngredient[]) => void; toggle: (item: TrayIngredient) => void }
const TrayContext = createContext<Tray>({ items: [], set: () => {}, toggle: () => {} })

/** Khay nhớ trong thẻ trình duyệt này, để mở trang khác rồi quay lại vẫn còn */
const KEY = 'oc-khay'
const withTray = (href: string, q: string) => (q ? `${href}${href.includes('?') ? '&' : '?'}tray=${encodeURIComponent(q)}` : href)

/**
 * Giữ khay công thức của trang thư viện. Bấm "+ Khay" đổi ngay trên trình duyệt, không tải lại trang;
 * địa chỉ trang được ghi kèm ?tray= để lưu hoặc gửi được. Mở trang bằng địa chỉ có ?tray= thì lấy khay trong địa chỉ.
 */
export function TrayProvider({ initial, children }: { initial: TrayIngredient[]; children: ReactNode }) {
  const [items, setItems] = useState(initial)
  const [ready, setReady] = useState(false)
  const params = useSearchParams()

  useEffect(() => {
    try {
      const saved = initial.length ? [] : readTray(sessionStorage.getItem(KEY))
      // Chỉ trình duyệt mới biết khay đã nhớ, nên đọc sau lần vẽ đầu
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved.length) setItems(saved)
    } catch { /* chế độ riêng tư */ }
    setReady(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ đọc một lần khi mở trang
  }, [])
  useEffect(() => {
    if (!ready) return
    try { sessionStorage.setItem(KEY, JSON.stringify(items)) } catch { /* hết chỗ hoặc chế độ riêng tư */ }
    // Chuyển tab, sang trang hay tìm kiếm đều mở địa chỉ không có khay, nên ghi lại sau mỗi lần đổi địa chỉ
    const url = new URL(window.location.href)
    const q = trayString(items.map((i) => i.id))
    // #khay chỉ để mở sẵn ngăn kéo lúc vào trang (TrayDock đọc trước), giữ lại thì tải lại trang sẽ mở lần nữa
    const opened = url.hash === '#khay'
    if (opened) url.hash = ''
    if (!opened && (url.searchParams.get('tray') ?? '') === q) return
    if (q) url.searchParams.set('tray', q)
    else url.searchParams.delete('tray')
    window.history.replaceState(null, '', url)
  }, [ready, items, params])

  const value = useMemo<Tray>(() => ({
    items,
    set: setItems,
    toggle: (item) => setItems((list) => (list.some((i) => i.id === item.id) ? list.filter((i) => i.id !== item.id) : list.length < TRAY_MAX ? [...list, item] : list)),
  }), [items])
  return <TrayContext value={value}>{children}</TrayContext>
}

/** Liên kết sang trang nguyên liệu, mang theo khay để trang đó biết nguyên liệu nào đã nhặt */
export function TrayLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const { items } = use(TrayContext)
  return <Link className={className} href={withTray(href, trayString(items.map((i) => i.id)))} prefetch={false}>{children}</Link>
}

export function TrayButton({ item }: { item: TrayIngredient }) {
  const { items, toggle } = use(TrayContext)
  const on = items.some((i) => i.id === item.id)
  const full = !on && items.length >= TRAY_MAX
  return (
    <button type="button" className={`btn pill small-btn tray-btn${on ? '' : ' secondary'}`} aria-pressed={on} disabled={full} onClick={() => toggle(item)}
      aria-label={on ? `Đã thêm ${item.name_vi} vào khay, bấm để bỏ ra` : `Thêm ${item.name_vi} vào khay công thức`}
      title={full ? `Khay đã đủ ${TRAY_MAX} nguyên liệu` : on ? 'Bấm để bỏ khỏi khay' : 'Thêm vào khay công thức'}>
      {on ? '✓ Đã thêm' : '+ Khay'}
    </button>
  )
}

const fmtPct = (n: number) => `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} %`

/** Nút nổi ở góc dưới bên phải và ngăn kéo chứa khay. pantry: nguyên liệu trong tủ, để dựng nhanh khi khay trống. */
export function TrayDock({ pantry }: { pantry: TrayIngredient[] }) {
  const { items, set, toggle } = use(TrayContext)
  const dialog = useRef<HTMLDialogElement>(null)
  const draft = useMemo(() => draftFromTray(items), [items])
  const names = new Map(items.map((i) => [i.id, i.name_vi]))
  const n = items.length

  // Các trang khác dẫn tới /ingredients?tray=…#khay: mở sẵn ngăn kéo
  useEffect(() => {
    if (window.location.hash === '#khay' && !dialog.current?.open) dialog.current?.showModal()
  }, [])

  const f = encodeURIComponent(labParam(draft))
  const close = () => dialog.current?.close()
  return (
    <>
      <button type="button" className={`tray-fab${n ? ' has' : ''}`} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        {/* Đổi key để chạy lại nhịp nháy mỗi khi số lượng thay đổi */}
        <span key={n} className="tray-fab-in"><Icon name="science" /> Khay công thức <span className="tray-fab-n">({n} nguyên liệu)</span></span>
      </button>
      <span className="sr-only" role="status">{n ? `Khay có ${n} nguyên liệu` : ''}</span>
      <dialog ref={dialog} className="tray-drawer" aria-labelledby="khay-tieu-de" onClick={(e) => { if (e.target === e.currentTarget) close() }}>
        <div className="tray-drawer-in">
          <header>
            <div>
              <h2 id="khay-tieu-de">Khay công thức</h2>
              <p className="small muted m-0">{n ? `${n}/${TRAY_MAX} nguyên liệu · tỷ lệ khởi điểm` : 'Nhặt nguyên liệu để dựng bản nháp'}</p>
            </div>
            <button type="button" className="icon-btn" onClick={close} aria-label="Đóng khay"><Icon name="close" /></button>
          </header>
          {n === 0 ? (
            <div className="tray-body">
              <p className="small">
                Bấm <strong>+ Khay</strong> ở nguyên liệu bạn muốn dùng. Khay dựng tỷ lệ khởi điểm theo liều thường dùng, thêm nước nếu cần,
                rồi bạn mở trong Phòng pha chế để chỉnh và xem cảnh báo.
              </p>
              {pantry.length > 0 && <button type="button" className="btn secondary pill block" onClick={() => set(pantry)}><Icon name="inventory_2" /> Bắt đầu từ tủ nguyên liệu</button>}
            </div>
          ) : (
            <>
              <div className="tray-body">
                <table className="tray-table">
                  <tbody>
                    {draft.water > 0 && <tr><td>Nước cất <span className="muted small">(phần còn lại)</span></td><td className="num mono">{fmtPct(draft.water)}</td><td /></tr>}
                    {draft.rows.map((r) => (
                      <tr key={r.id}>
                        <td><TrayLink href={`/ingredients/${r.id}`}>{names.get(r.id)}</TrayLink></td>
                        <td className="num mono">{fmtPct(r.pct)}</td>
                        <td className="right"><button type="button" className="tray-x" onClick={() => toggle(items.find((i) => i.id === r.id)!)} aria-label={`Bỏ ${names.get(r.id)} khỏi khay`}><Icon name="close" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {draft.notes.length > 0 && <ul className="tray-notes small">{draft.notes.map((x) => <li key={x.text} className={x.level === 'warn' ? 'warn-text' : 'muted'}>{x.text}</li>)}</ul>}
              </div>
              <footer>
                {draft.rows.length > 0 && <Link className="btn pill block" href={`/lab?pt=leave_on&f=${f}&src=tray`}><Icon name="science" /> Mở trong Phòng pha chế</Link>}
                <div className="row">
                  {n >= 2 && <Link className="btn secondary pill small-btn" href={`/ingredients/compare?${items.slice(0, 4).map((i) => `id=${encodeURIComponent(i.id)}`).join('&')}`}><Icon name="compare_arrows" /> So sánh</Link>}
                  {draft.rows.length > 0 && <Link className="btn secondary pill small-btn" href={`/shopping?d=${f}&dg=50&dn=${encodeURIComponent('Bản nháp từ khay')}`}><Icon name="shopping_cart" /> Đi chợ cho bản nháp</Link>}
                  <button type="button" className="btn secondary pill small-btn" onClick={() => set([])}><Icon name="delete" /> Xoá khay</button>
                </div>
                <p className="tiny muted m-0">Tỷ lệ chỉ là điểm xuất phát. Khay nằm trong đường dẫn nên bạn có thể lưu hoặc gửi trang này.</p>
              </footer>
            </>
          )}
        </div>
      </dialog>
    </>
  )
}
