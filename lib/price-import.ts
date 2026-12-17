/** Nhập bảng giá nguyên liệu hàng loạt: dán nhiều dòng hoặc tải tệp CSV / TXT. Dùng được cả ở client lẫn server. */

export const MAX_PRICE_ROWS = 200

export type PriceLine = {
  line: number
  name: string
  price_vnd: number | null
  pack_g: number | null
  supplier: string
  error: string
}

/** Tách một dòng CSV có ngoặc kép (“Dầu dừa, ép lạnh”) theo ký tự ngăn cách. */
function splitCsv(line: string, sep: string): string[] {
  const out: string[] = []
  let cur = ''
  let q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++ }
      else if (c === '"') q = false
      else cur += c
    } else if (c === '"' && !cur.trim()) q = true
    else if (c === sep) { out.push(cur); cur = '' }
    else cur += c
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

/** Đọc giá: “120000”, “120.000”, “120,000 đ”, “120k”, “1,2tr”. Trả null nếu không đọc được. */
export function parseVnd(raw: string): number | null {
  let s = raw.toLowerCase().replace(/\s+/g, '').replace(/(vnđ|vnd|đồng|dong|đ|d)$/, '')
  if (!s) return null
  let mult = 1
  const unit = s.match(/(k|nghìn|ngàn|tr|triệu|m)$/)
  if (unit) {
    mult = unit[1] === 'k' || unit[1] === 'nghìn' || unit[1] === 'ngàn' ? 1000 : 1_000_000
    s = s.slice(0, -unit[1].length)
    // 1,2tr hoặc 1.5k: dấu thập phân
    s = s.replace(',', '.')
  } else {
    // 120.000 hoặc 120,000: dấu ngăn nghìn
    s = /^\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, '') : s.replace(',', '.')
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  const n = Math.round(Number(s) * mult)
  return n > 0 && n <= 1e9 ? n : null
}

/** Đọc khối lượng gói ra gam: “500”, “500g”, “1kg”, “1,5 kg”, “250 ml” (coi 1 ml ≈ 1 g). */
export function parseGrams(raw: string): number | null {
  const m = raw.toLowerCase().replace(/\s+/g, '').match(/^(\d+(?:[.,]\d+)?)(kg|g|gr|gram|gam|ml|l|lít|lit)?$/)
  if (!m) return null
  const n = Number(m[1].replace(',', '.')) * (m[2] === 'kg' || m[2] === 'l' || m[2] === 'lít' || m[2] === 'lit' ? 1000 : 1)
  return n > 0 && n <= 1e6 ? Math.round(n * 100) / 100 : null
}

const HEADER = /^(tên|ten|nguyên liệu|nguyen lieu|ingredient|name|inci)\b/i

/**
 * Tách văn bản thành các dòng giá. Mỗi dòng: tên ; giá gói ; khối lượng gói ; nơi mua (không bắt buộc).
 * Ngăn cách bằng Tab (dán từ bảng tính), dấu chấm phẩy, dấu | hoặc dấu phẩy (tệp CSV). Bỏ dòng tiêu đề.
 */
export function parsePriceLines(text: string): PriceLine[] {
  const out: PriceLine[] = []
  const lines = text.replace(/^﻿/, '').split(/\r?\n/)
  lines.forEach((raw, i) => {
    if (!raw.trim()) return
    const sep = raw.includes('\t') ? '\t' : raw.includes(';') ? ';' : raw.includes('|') ? '|' : ','
    const cells = splitCsv(raw, sep)
    if (out.length === 0 && HEADER.test(cells[0] ?? '') && parseVnd(cells[1] ?? '') == null) return
    const name = (cells[0] ?? '').replace(/\s+/g, ' ').trim().slice(0, 120)
    const price_vnd = parseVnd(cells[1] ?? '')
    const pack_g = parseGrams(cells[2] ?? '')
    const supplier = (cells.slice(3).filter(Boolean).join(', ')).slice(0, 120)
    const error = name.length < 2 ? 'thiếu tên nguyên liệu'
      : price_vnd == null ? 'giá không đọc được'
      : pack_g == null ? 'khối lượng gói không đọc được'
      : ''
    out.push({ line: i + 1, name, price_vnd, pack_g, supplier, error })
  })
  return out
}
