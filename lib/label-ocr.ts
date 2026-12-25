/**
 * Chỉnh chữ đọc được từ ảnh nhãn: bỏ phần ngoài bảng thành phần và sửa tên đọc lệch một hai nét theo thư viện INCI.
 * Hàm thuần, chạy trên trình duyệt; kiểm thử ở scripts/check-label-ocr.mts. Mọi chỗ đã sửa đều trả về để người dùng so lại với nhãn.
 */
import { cleanLabel } from './clean-label.ts'
import { splitLabel } from './decode.ts'

export type OcrLabel = {
  text: string
  count: number
  /** số tên có trong thư viện */
  known: number
  fixed: { from: string; to: string }[]
  /** tên chưa có trong thư viện, nên so lại với nhãn */
  unsure: string[]
}
export type NameIndex = { names: Map<string, string>; byLength: Map<number, string[]> }

/** Chỉ giữ chữ và số: khoảng trắng, dấu gạch nối là chỗ máy đọc sai nhiều nhất */
const key = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

export function indexNames(list: { inci: string; name_en?: string | null }[]): NameIndex {
  const names = new Map<string, string>()
  // Tên INCI ghi sau để thắng khi trùng với tên tiếng Anh của chất khác
  for (const i of list) if (i.name_en && key(i.name_en).length > 3) names.set(key(i.name_en), i.name_en)
  for (const i of list) if (key(i.inci)) names.set(key(i.inci), i.inci)
  if (!names.has('water')) names.set('water', 'Water')
  const byLength = new Map<number, string[]>()
  for (const k of names.keys()) byLength.set(k.length, [...(byLength.get(k.length) ?? []), k])
  return { names, byLength }
}

/** Nhóm chữ máy hay đọc lẫn nhau: đổi trong nhóm chỉ tính nửa lỗi, đổi sang chữ khác hẳn thì tính nặng hơn vì dễ là chất khác */
const LOOKALIKE = ['il1tfj', 'oec0dqau', 'nhurm', 'b6h', 's5', 'gq9', 'vy', 'z2', 'b8']
const swapCost = (a: string, b: string) => (a === b ? 0 : LOOKALIKE.some((g) => g.includes(a) && g.includes(b)) ? 0.5 : 1.3)

/** Khoảng cách sửa chữ có trọng số, dừng sớm khi đã quá giới hạn */
function distance(a: string, b: string, max: number): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  let before: number[] = []
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let low = i
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + swapCost(a[i - 1], b[j - 1]))
      // "rn" và "m" nhìn giống nhau
      if (i > 1 && a[i - 2] === 'r' && a[i - 1] === 'n' && b[j - 1] === 'm') v = Math.min(v, before[j - 1] + 0.5)
      if (j > 1 && b[j - 2] === 'r' && b[j - 1] === 'n' && a[i - 1] === 'm') v = Math.min(v, prev[j - 2] + 0.5)
      row.push(v)
      low = Math.min(low, v)
    }
    if (low > max) return Infinity
    before = prev
    prev = row
  }
  return prev[b.length]
}
const digits = (s: string) => s.replace(/[^0-9]/g, '')

/** Tên gần nhất trong thư viện; hai tên cùng gần như nhau thì không đoán */
function nearest(k: string, idx: NameIndex): string | null {
  const max = Math.min(2, k.length * 0.08)
  if (max < 0.5) return null
  let best = Infinity
  let found: string | null = null
  for (let n = k.length - 2; n <= k.length + 2; n++) {
    for (const c of idx.byLength.get(n) ?? []) {
      const d = distance(k, c, max)
      // Số trong tên (PEG-40, Polysorbate 60) phân biệt hai chất khác nhau: chỉ chấp nhận khi trùng số
      if (d > max || digits(k) !== digits(c)) continue
      if (d === best && idx.names.get(c) !== found) found = null
      else if (d < best) { best = d; found = idx.names.get(c)! }
    }
  }
  return found
}

/** Mất dấu phẩy: "Glycerin Niacinamide" là hai chất, chỉ tách khi mọi mảnh đều có trong thư viện */
function segments(name: string, idx: NameIndex): string[] | null {
  const words = name.split(/\s+/)
  if (words.length < 2 || words.length > 24) return null
  const best: (string[] | null)[] = [[]]
  for (let end = 1; end <= words.length; end++) {
    best[end] = null
    for (let from = 0; from < end; from++) {
      const hit = best[from] && idx.names.get(key(words.slice(from, end).join('')))
      if (hit && (!best[end] || best[from]!.length + 1 < best[end]!.length)) best[end] = [...best[from]!, hit]
    }
  }
  return best[words.length]
}

/** Đầu bảng thành phần, cả khi máy đọc mất dấu tiếng Việt */
const HEAD = /(?:ingr[eéè]d[il1]ent[se]?|th[aàáâ]nh\s*ph[aàáâầăä]n|composition|[il1]nc[il1](?=\s*[:;]))[^\S\n]*(?:\([^()\n]{0,40}\))?[^\S\n]*[:;.]?/giu
/** Nhãn thường ghi tiếp cách dùng, nơi sản xuất ngay sau bảng thành phần; máy đọc mất dấu nên so theo chữ không dấu */
const TAIL = /(?:^|[\n.,;])\s*(?:h[uư]\S{0,3}ng d\S{1,2}n|c\S{1,2}ch d\S{1,3}(?=\s*[:.])|c[oô]ng d[uụ]ng|b[aả]o qu[aả]n|l[uư]u [yý]|c[aả]nh b[aá]o|h[aạ]n s\S{1,2} d|ng[aà]y s[aả]n|xu\S{1,2}t x|s\S{1,2}n xu\S{1,2}t|s[oố] l[oô]|directions?|how to use|warnings?|cautions?|made in|manufactured|distributed|storage|store in|exp\b|mfg\b|lot\b)/iu

export function readOcr(raw: string, idx: NameIndex): OcrLabel {
  let s = raw.replace(/[|¦]/g, 'l').replace(/(?<=[a-z])\](?=[\s,]|[a-z])/g, 'l').replace(/[“”„"`~]/g, '')
  const heads = [...s.matchAll(HEAD)]
  // Chữ "thành phần" có thể xuất hiện nhiều chỗ: lấy chỗ có nhiều dấu phẩy nhất ngay phía sau
  const start = heads.map((m) => ({ at: m.index + m[0].length, commas: s.slice(m.index, m.index + 400).split(',').length })).sort((a, b) => b.commas - a.commas)[0]
  if (start && start.commas > 2) {
    s = s.slice(start.at)
    // Nhãn hai thứ tiếng: "Thành phần / Ingredients:"
    const again = s.slice(0, 60).match(HEAD)
    if (again) { const at = s.indexOf(again[0]); if (/^[^\p{L}]*$/u.test(s.slice(0, at))) s = s.slice(at + again[0].length) }
  }
  const tail = s.search(TAIL)
  if (tail > 20) s = s.slice(0, tail)
  s = s
    .replace(/(\d)\s*[,.]\s*(\d)(?=[\s-]*[A-Za-z])/g, '$1,$2')
    // Dấu phẩy hay bị đọc thành dấu chấm, chấm phẩy
    .replace(/(?<=[\p{L})\d])\s*[.;:]\s+(?=[\p{Lu}(]|\d+,\d+-)/gu, ', ')

  const fixed: OcrLabel['fixed'] = []
  const rows: { name: string; known: boolean }[] = []
  for (const line of cleanLabel(s).split('\n')) for (const part of splitLabel(line)) {
    const [, name, pct] = part.match(/^(.*?)(\s*;\s*[\d.,]+)?$/)!
    const k = key(name)
    if (k.length < 2) continue
    const add = (to: string, known: boolean) => rows.push({ name: to + (pct ?? ''), known })
    const same = idx.names.get(k)
    if (same) add(same, true)
    else {
      const many = segments(name, idx)
      if (many) many.forEach((x) => add(x, true))
      else {
        const near = nearest(k, idx)
        if (near) { fixed.push({ from: name, to: near }); add(near, true) } else add(name, false)
      }
    }
  }
  // Chữ thừa trên bao bì nằm trước chất đầu tiên hoặc sau chất cuối cùng nhận ra được
  const first = rows.findIndex((r) => r.known)
  const last = rows.findLastIndex((r) => r.known)
  const junk = (n: string) => n.split(/\s+/).length > 4 || n.length < 4 || /[^\p{L}\d\s,/()&'.;+-]/u.test(n)
  const kept = first < 0 ? rows : rows.filter((r, i) => (i >= first && i <= last) || !junk(r.name))
  return {
    text: kept.map((r) => r.name).join(kept.some((r) => / ; [\d.,]+$/.test(r.name)) ? '\n' : ', '),
    count: kept.length, known: kept.filter((r) => r.known).length, fixed,
    unsure: kept.filter((r) => !r.known).map((r) => r.name),
  }
}
