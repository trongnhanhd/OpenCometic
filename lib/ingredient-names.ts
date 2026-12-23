/** Gõ tên nguyên liệu tự do: tách danh sách tên, khớp với thư viện. Dùng được cả ở client lẫn server. */

export const MAX_NAMES = 60

/** Nhãn hiển thị của nguyên liệu: “Tên (INCI)”, bỏ phần INCI nếu trùng tên (nguyên liệu tự nhập). */
export const ingLabel = (nameVi: string, inci: string | null | undefined) =>
  !inci || inci.trim().toLowerCase() === nameVi.trim().toLowerCase() ? nameVi : `${nameVi} (${inci})`

/** Chuẩn hoá để so khớp: chữ thường, gộp khoảng trắng */
export const normName = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase()
/** Bỏ dấu tiếng Việt, để “dau dua” khớp “Dầu dừa” */
export const foldName = (s: string) => normName(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')

export type NameEntry = { name: string; pct: string }

/**
 * Tách văn bản dán vào thành từng tên nguyên liệu.
 * Ngăn cách: xuống dòng, dấu chấm phẩy, hoặc dấu phẩy (trừ dấu phẩy giữa hai chữ số như 1,2-Hexanediol).
 * Tỷ lệ tuỳ chọn ở cuối: “Glycerin 3%”, “Glycerin: 3”, “Glycerin<Tab>3”.
 */
export function splitNames(text: string): NameEntry[] {
  const out: NameEntry[] = []
  const seen = new Set<string>()
  for (const raw of text.split(/\r?\n|;|,(?!\d)/)) {
    let s = raw.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, '').trim()
    if (!s) continue
    let pct = ''
    const m = s.match(/^(.*?)\s*(?:[:=\t]\s*(\d+(?:[.,]\d+)?)\s*%?|\s+(\d+(?:[.,]\d+)?)\s*%)$/)
    if (m && m[1].trim()) {
      s = m[1].trim()
      pct = (m[2] ?? m[3]).replace(',', '.')
    }
    s = s.replace(/\s+/g, ' ')
    const k = normName(s)
    if (s.length < 2 || seen.has(k)) continue
    seen.add(k)
    out.push({ name: s.slice(0, 120), pct })
  }
  return out
}

/** Một dòng của danh sách thư viện tải về trình duyệt (/lab/ingredients), ở dạng khớp tên được */
export const toMatchable = (i: { id: string; name_vi: string; name_en: string | null; inci: string }): Matchable => ({
  id: i.id, label: ingLabel(i.name_vi, i.inci), inci: i.inci, names: [i.name_vi, i.name_en ?? ''].filter(Boolean),
})

export type Matchable = { id: string; label: string; inci?: string; names?: string[]; custom?: boolean }

/**
 * Khớp tên gõ vào với thư viện: trùng nhãn, tên tiếng Việt, tên tiếng Anh hoặc INCI. Không khớp thì trả null.
 * Ưu tiên nguyên liệu trong thư viện, sau đó mới tới nguyên liệu tự nhập của chính người dùng.
 */
export function makeMatcher<T extends Matchable>(options: T[]) {
  const lib = matcher(options.filter((o) => !o.custom))
  const own = matcher(options.filter((o) => o.custom))
  return (text: string): T | null => lib(text) ?? own(text)
}

function matcher<T extends Matchable>(options: T[]) {
  const exact = new Map<string, T>()
  const folded = new Map<string, T | null>()
  for (const o of options) {
    const keys = [o.label, o.inci ?? '', ...(o.names ?? [])].filter(Boolean)
    // “Vitamin E (tocopherol)” cũng khớp “Vitamin E”
    const short = keys.flatMap((k) => [k.replace(/\s*\([^)]*\)\s*$/, ''), ...k.split(/\s+\/\s+/)])
      .map((k) => k.trim()).filter((k) => k.length >= 2 && !keys.includes(k))
    for (const k of keys) {
      const n = normName(k)
      if (!exact.has(n)) exact.set(n, o)
    }
    for (const k of [...keys, ...short]) {
      const f = foldName(k)
      // Bỏ dấu mà trùng nhiều nguyên liệu khác nhau thì không đoán
      folded.set(f, folded.has(f) && folded.get(f)?.id !== o.id ? null : o)
    }
  }
  return (text: string): T | null => {
    if (!text.trim()) return null
    return exact.get(normName(text)) ?? folded.get(foldName(text)) ?? null
  }
}
