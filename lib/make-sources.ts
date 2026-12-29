/**
 * Nguồn nguyên liệu của một mẻ (bảng make_ingredient_sources): nơi lấy, số lô, hạn dùng của từng nguyên liệu.
 * Bảng chỉ có một cột chữ (lot_note), nên các ô riêng trên màn hình được gói thành "Mua ở Chợ A · Lô 12 · HSD 01/02/2027 · ghi chú" rồi đọc ngược lại.
 * Hàm thuần, chạy cả trên trình duyệt lẫn máy chủ; kiểm thử ở scripts/check-make-sources.mts.
 */

/** place: '' chưa ghi, 't' trong tủ, 'o' nơi khác (tên ở `other`), 's:<id>' nguồn riêng trong sổ, 'p:<id>' cửa hàng trong danh bạ */
export type SrcRow = { place: string; other: string; lot: string; expires: string; note: string }
export type SavedSource = { ingredient_id: string; source_id: number | null; supplier_id: number | null; lot_note: string | null }
export type PantryLot = { expires_on: string | null; note: string | null }

export const EMPTY_SRC: SrcRow = { place: '', other: '', lot: '', expires: '', note: '' }
export const SRC_MAX = { other: 60, lot: 40, note: 60 } as const
const PANTRY = 'Từ tủ nguyên liệu'
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/

/** Ngày có thật, năm 2000–2099 */
export const isDay = (s: string) => {
  const m = DAY.exec(s)
  return !!m && m[1] >= '2000' && m[1] <= '2099' && !Number.isNaN(Date.parse(s)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s
}
export const vnDay = (s: string) => s.split('-').reverse().join('/')
const fromVn = (s: string) => s.split('/').reverse().join('-')
const days = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000)
const tidy = (s: string, max: number) => s.replaceAll('·', '-').replace(/\s+/g, ' ').trim().slice(0, max).trim()
/** So tên không kể hoa thường */
export const sameName = (a: string, b: string) => tidy(a, 200).toLocaleLowerCase('vi') === tidy(b, 200).toLocaleLowerCase('vi')

/** Bỏ khoảng trắng thừa, bỏ giá trị không dùng được */
export function cleanRow(r: SrcRow): SrcRow {
  const other = r.place === 'o' ? tidy(r.other, SRC_MAX.other) : ''
  const place = r.place === 'o' ? (other ? 'o' : '') : /^(t|[sp]:\d{1,12})$/.test(r.place) ? r.place : ''
  return { place, other, lot: tidy(r.lot, SRC_MAX.lot), expires: isDay(r.expires) ? r.expires : '', note: tidy(r.note, SRC_MAX.note) }
}
export const isBlank = (r: SrcRow) => Object.values(cleanRow(r)).every((v) => !v)
export const sameRow = (a: SrcRow, b: SrcRow) => JSON.stringify(cleanRow(a)) === JSON.stringify(cleanRow(b))

/** Gói các ô thành một dòng chữ (dưới 200 ký tự của cột lot_note) */
export function packNote(row: SrcRow): string | null {
  const r = cleanRow(row)
  return [
    r.place === 't' ? PANTRY : r.place === 'o' ? `Mua ở ${r.other}` : '',
    r.lot && `Lô ${r.lot}`,
    r.expires && `HSD ${vnDay(r.expires)}`,
    r.note,
  ].filter(Boolean).join(' · ') || null
}

/** Đọc ngược dòng chữ; phần không nhận ra được giữ nguyên ở ghi chú, không bỏ mất */
export function readNote(text: string | null | undefined): Omit<SrcRow, 'place'> & { pantry: boolean } {
  const out = { pantry: false, other: '', lot: '', expires: '', note: '' }
  const rest: string[] = []
  for (const part of (text ?? '').split(/\s*·\s*/).map((s) => s.trim()).filter(Boolean)) {
    const shop = /^mua\s+(?:ở|tại)\s+(.+)$/i.exec(part)
    const lot = /^(?:số\s+)?lô(?:\s+số)?(?:\s*[:#]\s*|\s+)(\S.*)$/i.exec(part)
    const exp = /^(?:hsd|hạn(?:\s+dùng)?)\s*:?\s*(\d{2}\/\d{2}\/\d{4})$/i.exec(part)
    if (part === PANTRY) out.pantry = true
    else if (shop && !out.other) out.other = shop[1]
    else if (lot && !out.lot) out.lot = lot[1]
    else if (exp && !out.expires && isDay(fromVn(exp[1]))) out.expires = fromVn(exp[1])
    else rest.push(part)
  }
  return { ...out, note: rest.join(', ') }
}

export function readRow(s: Omit<SavedSource, 'ingredient_id'>): SrcRow {
  const { pantry, ...n } = readNote(s.lot_note)
  const place = s.source_id ? `s:${s.source_id}` : s.supplier_id ? `p:${s.supplier_id}` : n.other ? 'o' : pantry ? 't' : ''
  return { ...n, place }
}

/** Dòng điền sẵn từ một món trong tủ. Ghi chú của tủ viết tự do ("Lô A1, mua ở chợ B") nên tách thêm theo dấu phẩy */
export function fromPantry(p: PantryLot): SrcRow {
  const n = readNote((p.note ?? '').replace(/\s*[,;\n]\s*/g, ' · '))
  return cleanRow({ place: n.other ? 'o' : 't', other: n.other, lot: n.lot, expires: p.expires_on ?? '', note: n.note })
}

export type SrcItem = { id: string; name: string }
/** Gợi ý dùng được ngay cho dòng còn trống: có nội dung và còn hạn vào ngày làm mẻ */
export const usable = (hint: SrcRow | undefined, madeOn: string) => !!hint && !isBlank(hint) && !(hint.expires && hint.expires < madeOn)
/** Điền các dòng còn trống từ nguồn gợi ý (tủ hoặc mẻ trước). Món hết hạn trước ngày làm thì để người dùng tự xem lại. */
export function fillBlank(rows: Record<string, SrcRow>, items: SrcItem[], from: Record<string, SrcRow | undefined>, madeOn: string) {
  const next = { ...rows }
  const filled: string[] = []
  const expired: string[] = []
  for (const { id, name } of items) {
    const hint = from[id]
    if (!hint || isBlank(hint) || !isBlank(rows[id])) continue
    if (!usable(hint, madeOn)) { expired.push(name); continue }
    next[id] = hint
    filled.push(name)
  }
  return { rows: next, filled, expired }
}

/**
 * Đọc hạn dùng gõ tay theo thứ tự ngày, tháng, năm như in trên bao bì: 12/3/2027, 12.03.27, 12032027; chỉ có tháng (03/2027, 3/27) thì tính tới ngày cuối tháng.
 * Nhận cả kiểu năm đứng trước của hàng nhập (2027-03-12, 20270312). Không đọc được thì null, không đoán.
 */
export function readExpiry(text: string): string | null {
  const s = text.trim().replace(/^(hsd|exp|hạn(\s+dùng)?)\s*[:.]?\s*/i, '')
  const iso = (y: string, m: string, d: string) => {
    const day = `${y.length === 2 ? `20${y}` : y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
    return isDay(day) ? day : null
  }
  const month = (y: string, m: string) => {
    const first = iso(y, m, '1')
    return first && new Date(Date.UTC(Number(first.slice(0, 4)), Number(m), 0)).toISOString().slice(0, 10)
  }
  let m = /^(\d{1,2})[\s/.\-]+(\d{1,2})[\s/.\-]+(\d{4}|\d{2})$/.exec(s)
  if (m) return iso(m[3], m[2], m[1])
  if ((m = /^(\d{4})[\s/.\-]+(\d{1,2})[\s/.\-]+(\d{1,2})$/.exec(s))) return iso(m[1], m[2], m[3])
  if ((m = /^(\d{1,2})[\s/.\-]+(\d{4}|\d{2})$/.exec(s))) return month(m[2], m[1])
  if ((m = /^(\d{2})(\d{2})(\d{4})$/.exec(s))) return iso(m[3], m[2], m[1]) ?? iso(s.slice(0, 4), s.slice(4, 6), s.slice(6))
  if ((m = /^(\d{2})(\d{2})(\d{2})$/.exec(s))) return iso(m[3], m[2], m[1]) ?? month(s.slice(2), m[1])
  if ((m = /^(\d{2})(\d{2})$/.exec(s))) return month(m[2], m[1])
  return null
}

export type SrcIssue = { level: 'bad' | 'warn'; text: string; /** thiếu hoặc sai tới mức không lưu được, phải sửa trước */ stop?: true; /** số lô thật ra là ngày: chuyển sang ô hạn dùng */ move?: string }

/** Chỗ dễ nhầm của từng dòng, báo ngay khi nhập */
export function srcIssues(rows: Record<string, SrcRow>, items: SrcItem[], madeOn: string): Record<string, SrcIssue[]> {
  const out: Record<string, SrcIssue[]> = {}
  for (const { id } of items) {
    const raw = rows[id]
    const r = cleanRow(raw)
    const list: SrcIssue[] = []
    if (raw.place === 'o' && !r.other) list.push({ level: 'bad', stop: true, text: 'Gõ tên nơi mua, hoặc chọn lại nơi lấy.' })
    if (!raw.place && (r.lot || r.expires)) list.push({ level: 'warn', text: 'Chưa chọn nơi lấy.' })
    if (r.expires) {
      const left = days(madeOn, r.expires)
      if (left < 0) list.push({ level: 'bad', text: `Hết hạn ${vnDay(r.expires)}, trước ngày làm mẻ ${vnDay(madeOn)}. Kiểm tra lại ngày hoặc đổi gói khác.` })
      else if (left <= 30) list.push({ level: 'warn', text: `Lúc làm mẻ chỉ còn ${left} ngày là hết hạn.` })
      else if (left > 3650) list.push({ level: 'warn', text: 'Hạn dùng xa hơn 10 năm, kiểm tra lại năm.' })
    }
    const day = /^\d+[/.\-]\d+[/.\-]\d+$/.test(r.lot) ? readExpiry(r.lot) : null
    if (day) list.push({ level: 'warn', text: 'Số lô trông giống ngày tháng.', ...(!r.expires && { move: day }) })
    const twin = r.lot && !day ? items.find((x) => x.id !== id && sameName(cleanRow(rows[x.id]).lot, r.lot)) : undefined
    if (twin) list.push({ level: 'warn', text: `Trùng số lô với ${twin.name}.` })
    if (list.length) out[id] = list
  }
  return out
}

const toSaved = (ingredient_id: string, row: SrcRow): SavedSource | null => {
  const r = cleanRow(row)
  const m = /^([sp]):(\d+)$/.exec(r.place)
  const lot_note = packNote(r)
  return !m && !lot_note ? null : { ingredient_id, source_id: m?.[1] === 's' ? Number(m[2]) : null, supplier_id: m?.[1] === 'p' ? Number(m[2]) : null, lot_note }
}
/** Chỉ động vào dòng thật sự đổi, để lỗi giữa chừng không làm mất những gì đã ghi */
export function sourceChanges(saved: SavedSource[], rows: Record<string, SrcRow>) {
  const old = new Map(saved.map((s) => [s.ingredient_id, s]))
  const insert: SavedSource[] = [], update: SavedSource[] = [], remove: string[] = []
  for (const [id, row] of Object.entries(rows)) {
    const now = toSaved(id, row), was = old.get(id)
    if (!now) { if (was) remove.push(id) }
    else if (!was) insert.push(now)
    else if (now.source_id !== was.source_id || now.supplier_id !== was.supplier_id || now.lot_note !== was.lot_note) update.push(now)
  }
  return { insert, update, remove }
}

/**
 * Ghi ngược vào tủ để mẻ sau chỉ cần bấm một nút: món chọn "Trong tủ" mà tủ chưa có thì thêm;
 * `remember`: tủ còn trống số lô hoặc hạn dùng thì điền vào, chỗ đã có chữ thì giữ nguyên.
 */
export function pantryChanges(pantry: ({ ingredient_id: string } & PantryLot)[], rows: Record<string, SrcRow>, remember: boolean) {
  const have = new Map(pantry.map((p) => [p.ingredient_id, p]))
  const insert: ({ ingredient_id: string } & PantryLot)[] = [], update: ({ ingredient_id: string } & PantryLot)[] = []
  for (const [ingredient_id, row] of Object.entries(rows)) {
    const r = cleanRow(row), p = have.get(ingredient_id)
    if (!p) {
      if (r.place === 't') insert.push({ ingredient_id, expires_on: r.expires || null, note: r.lot ? `Lô ${r.lot}` : null })
      continue
    }
    if (!remember || r.place.startsWith('s:')) continue
    const lot = r.lot && !fromPantry(p).lot ? `Lô ${r.lot}` : ''
    const note = lot ? [p.note?.trim(), lot].filter(Boolean).join(', ') : p.note
    const next = { ingredient_id, expires_on: p.expires_on ?? (r.expires || null), note: (note ?? '').length > 200 ? p.note : note }
    if (next.expires_on !== p.expires_on || next.note !== p.note) update.push(next)
  }
  return { insert, update }
}
