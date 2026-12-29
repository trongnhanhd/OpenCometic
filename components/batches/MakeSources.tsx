'use client'

import Link from '@/components/Link'
import { useEffect, useMemo, useRef, useState, useTransition, type KeyboardEvent } from 'react'
import Icon from '@/components/Icon'
import { IconFace } from '@/components/recipes/IconTool'
import { EMPTY_SRC, SRC_MAX, cleanRow, fillBlank, fromPantry, isBlank, readExpiry, sameName, sameRow, srcIssues, usable, vnDay, type PantryLot, type SrcRow } from '@/lib/make-sources'

export type MakeSourceItem = {
  id: string
  name: string
  pct: number
  row: SrcRow
  /** món này trong tủ; null khi tủ không có */
  pantry: PantryLot | null
  /** nguồn đã ghi ở mẻ gần nhất có dùng món này */
  prev: { row: SrcRow; madeOn: string } | null
  own: { id: number; name: string }[]
  shops: { id: number; name: string }[]
}

const num = (n: number, d = 2) => n.toLocaleString('vi-VN', { maximumFractionDigits: d })

/** Nơi lấy, số lô, hạn dùng của từng nguyên liệu trong mẻ: điền nhanh từ tủ hoặc như mẻ trước, nhắc ngay chỗ dễ nhầm */
export default function MakeSources({ makeId, madeOn, batchG, items, names, action }: {
  makeId: number
  madeOn: string
  batchG: number | null
  items: MakeSourceItem[]
  /** Nơi mua đã từng ghi, để chọn lại thay vì gõ lại */
  names: string[]
  action: (form: FormData) => Promise<void>
}) {
  const first = useMemo(() => Object.fromEntries(items.map((i) => [i.id, i.row])), [items])
  const [rows, setRows] = useState<Record<string, SrcRow>>(first)
  const [undo, setUndo] = useState<{ before: Record<string, SrcRow>; after: Record<string, SrcRow>; text: string } | null>(null)
  /** Dòng đang gõ tên nơi mua mới, và dòng đang mở ô ghi chú */
  const [typing, setTyping] = useState<string | null>(null)
  const [noting, setNoting] = useState<string | null>(null)
  /** Hạn dùng đang gõ dở, hoặc gõ xong mà không đọc được */
  const [dates, setDates] = useState<Record<string, { text: string; left?: true }>>({})
  const [sending, start] = useTransition()
  const list = useRef<HTMLUListElement>(null)

  const at = (id: string) => rows[id] ?? EMPTY_SRC
  const all = Object.fromEntries(items.map((i) => [i.id, at(i.id)]))
  const issues = srcIssues(all, items, madeOn)
  for (const i of items) {
    if (dates[i.id]?.left) issues[i.id] = [{ level: 'bad', stop: true, text: 'Chưa đọc được hạn dùng. Gõ ngày, tháng, năm như 12/3/2027 hoặc 12032027; bao bì chỉ ghi tháng thì gõ 032027.' }, ...(issues[i.id] ?? [])]
  }
  const done = items.filter((i) => !isBlank(at(i.id)))
  const noLot = done.filter((i) => !cleanRow(at(i.id)).lot).length
  const dirty = items.some((i) => !sameRow(at(i.id), i.row) || dates[i.id])
  const fromTu = Object.fromEntries(items.map((i) => [i.id, i.pantry ? fromPantry(i.pantry) : undefined]))
  const fromPrev = Object.fromEntries(items.map((i) => [i.id, i.prev?.row]))
  const blanks = items.filter((i) => isBlank(at(i.id)))
  const inTu = blanks.filter((i) => usable(fromTu[i.id], madeOn)).length
  const inPrev = blanks.filter((i) => usable(fromPrev[i.id], madeOn)).length
  // Tên nơi mua chọn lại được: đã ghi ở mẻ khác, trong sổ giá, và vừa gõ ở dòng khác
  const places = [...names, ...items.filter((i) => i.id !== typing).map((i) => cleanRow(at(i.id)).other)]
    .filter((n, k, a) => n && a.findIndex((x) => sameName(x, n)) === k)

  useEffect(() => {
    if (!dirty || sending) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, sending])

  const set = (id: string, patch: Partial<SrcRow>) => setRows((r) => ({ ...r, [id]: { ...(r[id] ?? EMPTY_SRC), ...patch } }))
  const swap = (after: Record<string, SrcRow>, text: string) => { setUndo({ before: all, after, text }); setRows(after); setDates({}); setNoting(null) }
  const fill = (from: Record<string, SrcRow | undefined>, where: string) => {
    const f = fillBlank(all, items, from, madeOn)
    swap(f.rows, `Đã điền ${f.filled.length === 1 ? f.filled[0] : `${f.filled.length} món`} ${where}.${f.expired.length ? ` Chưa điền ${f.expired.join(', ')} vì đã hết hạn trước ngày làm mẻ.` : ''}`)
  }
  const pick = (id: string, value: string) => {
    if (value === 'o') { setTyping(id); set(id, { place: 'o', other: '' }); return }
    if (typing === id) setTyping(null)
    set(id, value.startsWith('o:') ? { place: 'o', other: value.slice(2) } : { place: value, other: '' })
  }
  /** Gõ xong: trùng tên đã có thì lấy đúng cách viết cũ, để khỏi thành hai nơi khác nhau */
  const named = (id: string) => {
    const name = cleanRow(at(id)).other
    if (name) set(id, { other: places.find((p) => sameName(p, name)) ?? name })
    setTyping(null)
  }
  const stuck = items.some((i) => issues[i.id]?.some((x) => x.stop))
  const typeDate = (id: string, text: string) => { setDates((d) => ({ ...d, [id]: { text } })); set(id, { expires: readExpiry(text) ?? '' }) }
  const leaveDate = (id: string) => setDates(({ [id]: d, ...rest }) => (d && d.text.trim() && !readExpiry(d.text) ? { ...rest, [id]: { text: d.text, left: true } } : rest))
  /** Enter sang ô kế tiếp thay vì lưu khi mới gõ dở */
  const next = (e: KeyboardEvent<HTMLFormElement>) => {
    const from = e.target as HTMLElement
    if (e.key !== 'Enter' || from.tagName !== 'INPUT') return
    e.preventDefault()
    const boxes = [...e.currentTarget.querySelectorAll<HTMLElement>('.make-src-list :is(input:not([type=hidden]), select), .make-src-save button')]
    boxes[boxes.indexOf(from) + 1]?.focus()
  }
  const showNext = () => {
    const el = list.current?.querySelector<HTMLElement>('[data-stop] [aria-invalid=true]') ?? list.current?.querySelector<HTMLElement>('[aria-invalid=true]')
    el?.scrollIntoView({ block: 'center' })
    el?.focus({ preventScroll: true })
  }
  const bad = Object.values(issues).filter((l) => l.some((x) => x.level === 'bad')).length

  return (
    <form action={action} onSubmit={(e) => {
      e.preventDefault()
      // iOS bấm nút lưu mà ô đang gõ chưa mất con trỏ, nên soát lại hạn dùng ở đây
      const unread = Object.keys(dates).filter((id) => dates[id].text.trim() && !readExpiry(dates[id].text))
      setDates(Object.fromEntries(unread.map((id) => [id, { text: dates[id].text, left: true }])))
      if (stuck || unread.length) { requestAnimationFrame(showNext); return }
      const form = new FormData(e.currentTarget)
      start(() => action(form))
    }} onKeyDown={next} className="card make-src">
      <input type="hidden" name="make_id" value={makeId} />
      <div className="make-src-top">
        {inTu > 0 && <button type="button" className="btn pill small-btn" onClick={() => fill(fromTu, 'từ tủ')}><Icon name="inventory_2" /> Điền từ tủ ({inTu} món)</button>}
        {inPrev > 0 && <button type="button" className={`btn pill small-btn${inTu ? ' secondary' : ''}`} onClick={() => fill(fromPrev, 'như mẻ trước')}><Icon name="history" /> Như mẻ trước ({inPrev} món)</button>}
        {!items.some((i) => i.pantry) && <p className="small muted m-0">Tủ chưa có món nào của mẻ. <Link href="/my/pantry#them-theo-ten">Mở tủ nguyên liệu</Link></p>}
      </div>
      {undo && sameAll(undo.after, all) && (
        <p className="small fix-done m-0" role="status">{undo.text} <button type="button" className="link-btn" onClick={() => { setRows(undo.before); setDates({}); setUndo(null) }}>Hoàn tác</button></p>
      )}
      <ul className="make-src-list" ref={list}>
        <li className="make-src-head small muted" aria-hidden="true"><span>Nguyên liệu</span><span>Nơi lấy</span><span>Số lô</span><span>Hạn dùng</span></li>
        {items.map((i) => {
          const r = at(i.id), mine = (issues[i.id] ?? []).filter((x) => !(x.stop && typing === i.id)), blank = isBlank(r) && r.place !== 'o' && !dates[i.id]
          const open = noting === i.id || !!r.note
          const known = r.place === 'o' && typing !== i.id ? places.find((p) => sameName(p, r.other)) : undefined
          return (
            <li key={i.id} data-bad={mine.some((x) => x.level === 'bad') || undefined} data-stop={mine.some((x) => x.stop) || undefined} className={blank ? undefined : 'on'}>
              <input type="hidden" name="ing" value={i.id} />
              <div className="make-src-name">
                <Link prefetch={false} href={`/ingredients/${i.id}`}>{i.name}</Link>
                <span className="small muted">{num(i.pct)}%{batchG ? ` · ${num((i.pct * batchG) / 100)} g` : ''}</span>
              </div>
              <div className="make-src-place">
                <label><span className="make-src-lb">Nơi lấy</span>
                  <select value={known ? `o:${known}` : r.place} onChange={(e) => pick(i.id, e.target.value)} aria-label={`Nơi lấy ${i.name}`}>
                    <option value="">Chưa ghi</option>
                    <option value="t">{i.pantry ? 'Trong tủ nguyên liệu' : 'Trong tủ (lưu sẽ thêm vào tủ)'}</option>
                    {places.length > 0 && <optgroup label="Nơi mua đã ghi">{places.map((n) => <option key={n} value={`o:${n}`}>{n}</option>)}</optgroup>}
                    {i.own.length > 0 && <optgroup label="Nguồn riêng của tôi">{i.own.map((x) => <option key={x.id} value={`s:${x.id}`}>{x.name}</option>)}</optgroup>}
                    {i.shops.length > 0 && <optgroup label="Cửa hàng">{i.shops.map((x) => <option key={x.id} value={`p:${x.id}`}>{x.name}</option>)}</optgroup>}
                    <option value="o">Nơi khác, gõ tên…</option>
                  </select>
                </label>
                {r.place === 'o' && !known && (
                  <input value={r.other} maxLength={SRC_MAX.other} autoFocus={typing === i.id} autoComplete="off" placeholder="Tên cửa hàng, chợ, người bán" aria-label={`Tên nơi mua ${i.name}`} aria-invalid={(typing !== i.id && !r.other.trim()) || undefined}
                    onChange={(e) => set(i.id, { other: e.target.value })} onFocus={() => setTyping(i.id)} onBlur={() => named(i.id)} enterKeyHint="next" />
                )}
              </div>
              <label><span className="make-src-lb">Số lô</span>
                <input value={r.lot} maxLength={SRC_MAX.lot} autoComplete="off" enterKeyHint="next" placeholder="In trên bao bì" aria-label={`Số lô ${i.name}`} onChange={(e) => set(i.id, { lot: e.target.value })} />
              </label>
              <label><span className="make-src-lb">Hạn dùng</span>
                <input value={dates[i.id]?.text ?? (r.expires && vnDay(r.expires))} maxLength={20} autoComplete="off" inputMode="numeric" enterKeyHint="next" placeholder="ngày/tháng/năm" aria-label={`Hạn dùng ${i.name}, ngày tháng năm`} aria-invalid={mine.some((x) => x.level === 'bad' && !x.stop) || dates[i.id]?.left}
                  onChange={(e) => typeDate(i.id, e.target.value)} onBlur={() => leaveDate(i.id)} />
              </label>
              <div className="make-src-act">
                {blank ? <>
                  {i.pantry && <button type="button" className="ico-tool" aria-label={`Lấy từ tủ: ${i.name}`} onClick={() => swap({ ...all, [i.id]: fromTu[i.id]! }, `Đã lấy ${i.name} từ tủ.`)}><IconFace icon="inventory_2" text="Lấy từ tủ" /></button>}
                  {i.prev && <button type="button" className="ico-tool" aria-label={`Như mẻ ${vnDay(i.prev.madeOn)}: ${i.name}`} onClick={() => swap({ ...all, [i.id]: i.prev!.row }, `Đã điền ${i.name} như mẻ ${vnDay(i.prev!.madeOn)}.`)}><IconFace icon="history" text={`Như mẻ ${vnDay(i.prev.madeOn)}`} /></button>}
                </> : <>
                  {!r.note && <button type="button" className="ico-tool" aria-label={`Ghi chú: ${i.name}`} aria-expanded={open} onClick={() => setNoting(open ? null : i.id)}><IconFace icon="edit" text="Ghi chú" /></button>}
                  <button type="button" className="ico-tool" aria-label={`Xoá dòng ${i.name}`} onClick={() => swap({ ...all, [i.id]: EMPTY_SRC }, `Đã xoá nguồn của ${i.name}.`)}><IconFace icon="close" text="Xoá dòng" /></button>
                </>}
              </div>
              {open && (
                <label className="make-src-note"><span className="make-src-lb">Ghi chú</span>
                  <input value={r.note} maxLength={SRC_MAX.note} autoComplete="off" autoFocus={noting === i.id && !r.note} placeholder="Ví dụ: hũ to, để ngăn mát" aria-label={`Ghi chú ${i.name}`} onFocus={() => setNoting(i.id)} onChange={(e) => set(i.id, { note: e.target.value })} />
                </label>
              )}
              {mine.map((x) => (
                <p key={x.text} className={`small m-0 make-src-warn ${x.level === 'bad' ? 'error-text' : 'warn-text'}`} role="status">
                  <Icon name="warning" /> {x.text}
                  {x.move && <> <button type="button" className="link-btn" onClick={() => set(i.id, { lot: '', expires: x.move })}>Chuyển sang hạn dùng {vnDay(x.move)}</button></>}
                </p>
              ))}
              {/* Gửi giá trị đã sắp xếp lại; các ô nhìn thấy không có name */}
              {(['place', 'other', 'lot', 'expires', 'note'] as const).map((k) => <input key={k} type="hidden" name={`${k === 'expires' ? 'exp' : k}_${i.id}`} value={r[k]} />)}
            </li>
          )
        })}
      </ul>
      <label className="small make-src-keep"><input type="checkbox" name="remember" defaultChecked /> Nhớ số lô và hạn dùng vào tủ, mẻ sau khỏi gõ lại. Chỗ tủ đã ghi thì giữ nguyên.</label>
      <div className={`make-src-save${dirty ? ' dirty' : ''}`}>
        <p className="small m-0" role="status">
          Đã ghi {done.length}/{items.length} món{noLot > 0 && <span className="make-src-long">, {noLot} món chưa có số lô</span>}.
          {bad > 0 && <> <button type="button" className="link-btn error-text" onClick={showNext}>{bad} chỗ cần xem lại</button></>}
          {dirty && !sending && <strong className="make-src-long"> Có thay đổi chưa lưu.</strong>}
        </p>
        <button className="btn pill" type="submit" disabled={sending || !dirty}>{sending ? 'Đang lưu…' : dirty ? <>Lưu<span className="make-src-long"> nguồn nguyên liệu</span></> : 'Đã lưu'}</button>
      </div>
    </form>
  )
}

const sameAll = (a: Record<string, SrcRow>, b: Record<string, SrcRow>) => Object.keys(b).every((id) => sameRow(a[id] ?? EMPTY_SRC, b[id]))
