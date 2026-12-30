/** Đọc bảng nguyên liệu từ tệp CSV hoặc Excel cho hàm bulk_upsert_ingredients. Dùng chung cho trình duyệt và máy chủ. */
import { readShopUrl, type StoredLink } from './buy-links.ts'
import { ING_FUNCTION, ING_PHASE } from './ingredients.ts'
import type { Cell } from './xlsx-read.ts'

export const MAX_IMPORT_ROWS = 5000
/** Dưới mức này gần như chắc chắn là gõ nhầm "1.500" (máy hiểu là 1,5) */
export const MIN_PRICE_PER_G = 10

export type ImportLimit = { jurisdiction: 'VN' | 'ASEAN' | 'EU'; product_type: 'all' | 'leave_on' | 'rinse_off'; max_pct: number }
export type ImportItem = {
  row: number; inci_name: string; name_vi?: string
  price_per_gram?: number; min_pack_gram?: number; stock_gram?: number; stock_seen?: number
  limits?: ImportLimit[]; affiliate_links?: Omit<StoredLink, 'active'>[]
  functions?: string[]; phase_hint?: string; typical_use_min?: number; typical_use_max?: number
}
export type ImportError = { row: number; inci_name: string; message: string }
/** Dòng trả về từ export_ingredient_catalog() */
export type CatalogRow = {
  inci_name: string; name_vi: string; price_per_gram: number | null; min_pack_gram: number | null; stock_gram: number
  limits: ImportLimit[]; affiliate_links: StoredLink[]; functions: string[]; phase_hint: string | null; typical_use_min: number | null; typical_use_max: number | null
}

type Key = 'inci' | 'name' | 'price' | 'pack' | 'stock' | 'seen' | 'VN' | 'ASEAN' | 'EU' | 'links' | 'functions' | 'phase' | 'min' | 'max'
/** Tiêu đề ghi ra tệp mẫu, bề rộng cột, và các tên cột khác cũng nhận (đã bỏ dấu) */
const COLUMNS: { key: Key; title: string; width: number; also: string[] }[] = [
  { key: 'inci', title: 'INCI', width: 34, also: ['inci name', 'ten inci'] },
  { key: 'name', title: 'Tên tiếng Việt', width: 30, also: ['name vi', 'ten'] },
  { key: 'price', title: 'Giá mỗi gram (đ)', width: 16, also: ['price per gram', 'gia moi gram'] },
  { key: 'pack', title: 'Cỡ gói (g)', width: 11, also: ['min pack gram', 'co goi'] },
  { key: 'stock', title: 'Tồn kho (g)', width: 12, also: ['stock gram', 'ton kho'] },
  { key: 'seen', title: 'Tồn kho lúc tải tệp (không sửa)', width: 28, also: ['stock seen'] },
  { key: 'VN', title: 'Giới hạn VN (%)', width: 20, also: ['limit vn', 'gioi han vn', 'vn'] },
  { key: 'ASEAN', title: 'Giới hạn ASEAN (%)', width: 20, also: ['limit asean', 'gioi han asean', 'asean'] },
  { key: 'EU', title: 'Giới hạn EU (%)', width: 20, also: ['limit eu', 'gioi han eu', 'eu'] },
  { key: 'links', title: 'Link mua (Tên shop | link)', width: 40, also: ['affiliate links', 'link mua'] },
  { key: 'functions', title: 'Nhóm chức năng', width: 26, also: ['functions'] },
  { key: 'phase', title: 'Pha', width: 14, also: ['phase hint'] },
  { key: 'min', title: 'Mức dùng tối thiểu (%)', width: 22, also: ['typical use min', 'muc dung toi thieu'] },
  { key: 'max', title: 'Mức dùng tối đa (%)', width: 20, also: ['typical use max', 'muc dung toi da'] },
]
export const COLUMN_WIDTHS = COLUMNS.map((c) => c.width)

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const HEADERS = new Map(COLUMNS.flatMap((c) => [c.title, ...c.also].map((t) => [fold(t), c.key] as const)))
const lookup = (labels: Record<string, string>) => new Map(Object.entries(labels).flatMap(([code, label]) => [[fold(code), code], [fold(label), code], [fold(label.split('(')[0]), code]]))
const FUNCTIONS = lookup(ING_FUNCTION)
const PHASES = lookup(ING_PHASE)

/** Đọc cả tệp CSV, kể cả ô có xuống dòng trong ngoặc kép. Tự nhận dấu ngăn: Excel tiếng Việt dùng dấu chấm phẩy. */
export function parseCsv(text: string): string[][] {
  const s = text.replace(/^\uFEFF/, '')
  const first = s.slice(0, s.search(/[\r\n]|$/))
  const sep = ['\t', ';', ','].map((c) => [c, first.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0]
  const rows: string[][] = []
  let row: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c !== '"') cur += c
      else if (s[i + 1] === '"') { cur += '"'; i++ }
      else quoted = false
    } else if (c === '"' && !cur) quoted = true
    else if (c === sep) { row.push(cur); cur = '' }
    else if (c === '\n') { rows.push([...row, cur]); row = []; cur = '' }
    else if (c !== '\r') cur += c
  }
  if (cur || row.length) rows.push([...row, cur])
  return rows
}

/** Số có thể ghi 1.200, 1,200, 1.200,5 hoặc 1200.5. thousands: "1.200" là một nghìn hai trăm; phần trăm thì là 1,2. */
export function readNumber(cell: Cell, thousands: boolean): number | null {
  if (typeof cell === 'number') return Number.isFinite(cell) ? cell : null
  let s = cell.toLowerCase().replace(/\s|%|đ|vnd|(?<=\d)g(ram)?$/g, '')
  const last = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','))
  if (last >= 0) {
    const mark = s[last]
    const other = mark === '.' ? ',' : '.'
    const groups = thousands && /^[1-9]\d{0,2}([.,]\d{3})+$/.test(s) && !s.includes(other)
    // Hai loại dấu: dấu đứng sau là dấu thập phân
    s = groups ? s.replaceAll(mark, '') : s.replaceAll(other, '').replace(mark, '.')
  }
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null
}

/** "0,5" là mọi sản phẩm; "lưu 0,5; rửa 2,5" là tách theo loại */
function readLimits(cell: Cell, jurisdiction: ImportLimit['jurisdiction']): ImportLimit[] | null {
  if (typeof cell === 'number') return [{ jurisdiction, product_type: 'all', max_pct: cell }]
  const out: ImportLimit[] = []
  for (const part of cell.split(/[;\n]/).map((p) => p.trim()).filter(Boolean)) {
    const word = fold(part.replace(/[\d.,%].*$/, ''))
    const type = word === '' || word === 'all' ? 'all' : /^(luu|leave)/.test(word) ? 'leave_on' : /^(rua|rinse)/.test(word) ? 'rinse_off' : null
    const n = readNumber(part.replace(/^[^\d]*/, ''), false)
    if (!type || n == null) return null
    out.push({ jurisdiction, product_type: type, max_pct: n })
  }
  return out
}

export function readImport(table: Cell[][]): { items: ImportItem[]; errors: ImportError[] } {
  const items: ImportItem[] = []
  const errors: ImportError[] = []
  const head = table.findIndex((r) => r.some((c) => HEADERS.get(fold(String(c))) === 'inci'))
  if (head < 0) return { items, errors: [{ row: 1, inci_name: '', message: 'Không thấy cột INCI. Hãy dùng dòng tiêu đề của tệp mẫu; nếu là CSV thì lưu dạng "CSV UTF-8"' }] }
  const at = new Map<Key, number>()
  table[head].forEach((c, i) => { const k = HEADERS.get(fold(String(c))); if (k && !at.has(k)) at.set(k, i) })

  table.slice(head + 1).forEach((cells, i) => {
    const row = head + i + 2
    const raw = (k: Key): Cell => { const c = cells[at.get(k) ?? -1] ?? ''; return typeof c === 'string' ? c.trim().replace(/^'(?=[=+\-@])/, '') : c }
    if (cells.every((c) => String(c).trim() === '')) return
    const item: ImportItem = { row, inci_name: String(raw('inci')).replace(/\s+/g, ' ') }
    const bad = (message: string) => errors.push({ row, inci_name: item.inci_name, message })
    if (!item.inci_name) return bad('Thiếu tên INCI')

    const num = (k: Key, label: string, thousands = true) => {
      const c = raw(k)
      if (c === '') return undefined
      const n = readNumber(c, thousands)
      if (n == null) { bad(`${label} không đọc được: ${c}`); return undefined }
      return n
    }
    const name = String(raw('name')).replace(/\s+/g, ' ')
    if (name) item.name_vi = name
    item.price_per_gram = num('price', 'Giá mỗi gram')
    if (item.price_per_gram != null && item.price_per_gram < MIN_PRICE_PER_G) bad(`Giá ${item.price_per_gram} đ mỗi gram quá thấp, có thể gõ nhầm dấu chấm`)
    item.min_pack_gram = num('pack', 'Cỡ gói')
    item.stock_gram = num('stock', 'Tồn kho')
    item.stock_seen = num('seen', 'Tồn kho lúc tải tệp')
    item.typical_use_min = num('min', 'Mức dùng tối thiểu', false)
    item.typical_use_max = num('max', 'Mức dùng tối đa', false)

    const limits: ImportLimit[] = []
    for (const j of ['VN', 'ASEAN', 'EU'] as const) {
      const got = raw(j) === '' ? [] : readLimits(raw(j), j)
      if (got) limits.push(...got)
      else bad(`Giới hạn ${j} không đọc được: ${raw(j)}. Ghi 0,5 hoặc "lưu 0,5; rửa 2,5"`)
    }
    if (limits.length) item.limits = limits

    const links: NonNullable<ImportItem['affiliate_links']> = []
    for (const part of String(raw('links')).split(/\n|;(?=[^;|]*\|)/).map((p) => p.trim()).filter(Boolean)) {
      const cut = part.indexOf('|')
      const shop = readShopUrl(cut < 0 ? part : part.slice(cut + 1))
      const seller = cut < 0 ? '' : part.slice(0, cut).trim().replace(/\s+/g, ' ')
      if (!shop) bad('Link mua phải là trang sản phẩm https trên Shopee, Lazada hoặc website của shop')
      else if (seller.length < 2 || seller.length > 80) bad('Link mua cần tên nhà bán đứng trước, dạng: Tên shop | link')
      else links.push({ ...shop, seller })
    }
    if (links.length) item.affiliate_links = links

    const functions = String(raw('functions')).split(/[;\n]|,(?![^(]*\))/).map((f) => f.trim()).filter(Boolean)
    const codes = functions.map((f) => FUNCTIONS.get(fold(f)))
    if (codes.includes(undefined)) bad(`Nhóm chức năng không có trong danh sách: ${functions[codes.indexOf(undefined)]}`)
    else if (codes.length) item.functions = [...new Set(codes as string[])]
    const phase = String(raw('phase'))
    if (phase) {
      item.phase_hint = PHASES.get(fold(phase))
      if (!item.phase_hint) bad(`Pha không có trong danh sách: ${phase}`)
    }
    items.push(item)
  })
  if (!items.length && !errors.length) errors.push({ row: head + 1, inci_name: '', message: 'Tệp chưa có dòng nguyên liệu nào' })
  if (items.length > MAX_IMPORT_ROWS) errors.push({ row: 1, inci_name: '', message: `Tệp có ${items.length} dòng, mỗi lần nhập tối đa ${MAX_IMPORT_ROWS}` })
  return { items, errors }
}

const TYPE_WORD = { all: '', leave_on: 'lưu ', rinse_off: 'rửa ' }
/** Bảng để ghi ra tệp mẫu; nhập lại nguyên vẹn thì không đổi gì */
export function catalogTable(rows: CatalogRow[]): (string | number | null)[][] {
  const n = (v: number | null) => (v == null ? null : Number(v))
  const limit = (r: CatalogRow, j: string) => {
    const l = r.limits.filter((x) => x.jurisdiction === j)
    return l.length === 1 && l[0].product_type === 'all' ? Number(l[0].max_pct) : l.map((x) => `${TYPE_WORD[x.product_type]}${String(Number(x.max_pct)).replace('.', ',')}`).join('; ')
  }
  return [COLUMNS.map((c) => c.title), ...rows.map((r) => [
    r.inci_name, r.name_vi, n(r.price_per_gram), n(r.min_pack_gram), n(r.stock_gram), n(r.stock_gram), limit(r, 'VN'), limit(r, 'ASEAN'), limit(r, 'EU'),
    r.affiliate_links.map((l) => `${l.seller} | ${l.url}`).join('; '), r.functions.map((f) => ING_FUNCTION[f] ?? f).join('; '), r.phase_hint ? ING_PHASE[r.phase_hint] : null,
    n(r.typical_use_min), n(r.typical_use_max),
  ])]
}
