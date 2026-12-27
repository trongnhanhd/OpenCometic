/**
 * Làm sạch bảng thành phần dán từ bao bì hoặc trang bán hàng, chạy được cả ở trình duyệt.
 * cleanText là bản TypeScript của clean_text trong python/opencosmetic/inci_analyzer.py (tests/test_parity.py so hai bản).
 */
import { splitLabel } from './decode.ts'

/** Số ký tự tối đa của một bảng thành phần, khớp với cột label_analyses.label_text */
export const MAX_LABEL = 6000

const INVISIBLE = /[\u00ad\u200b-\u200f\u2060\ufeff]/g
/** Bỏ trước khi chuẩn hoá NFKC, kẻo "™" thành "TM" và chỉ số chú thích "¹" thành "1" */
const MARKS = /[®™©℠*†‡§¹²³⁰⁴-⁹]/g
const FOOTNOTE = /^\s*[*†‡¹²³]/
const HEADER =
  /(?:^|(?<=[\n.;:]))\s*(?:(?:full|active|inactive|other|key)\s+)?(?:ingredients?(?:\s+list)?|bảng thành phần|thành phần(?:\s+đầy đủ)?|inci|composition)\s*(?:\([^()\n]{0,40}\))?\s*:/gi
const FOOTER =
  /[\n.]\s*(?:hướng dẫn sử dụng|hdsd|cách dùng|công dụng|cách bảo quản|bảo quản|lưu ý|cảnh báo|hsd|nsx|hạn sử dụng|ngày sản xuất|xuất xứ|số lô|directions?|how to use|warnings?|cautions?|made in|manufactured|storage)(?![\p{L}\p{N}_])[^,\n]{0,40}(?::|$)/imu
const MAY_CONTAIN = /[[(]?\s*(?:\+\s*\/\s*-|±|may contain|có thể chứa)\s*[\])]?\s*(?:\(?\s*(?:\+\s*\/\s*-|±)\s*\)?)?\s*:?/gi

/** Bỏ ký tự thừa, chữ khác trên bao bì trước và sau bảng thành phần. */
export function cleanText(text: string): string {
  let s = text.replace(INVISIBLE, '').replace(/\r\n?/g, '\n').replaceAll('、', ',')
  const lines = s.split('\n')
  const notes = lines.filter((x) => FOOTNOTE.test(x))
  // "*Từ nông nghiệp hữu cơ"; dòng nào cũng có dấu thì là gạch đầu dòng
  if (notes.length * 2 <= lines.length) s = lines.filter((x) => !FOOTNOTE.test(x)).join('\n')
  s = s.replace(MARKS, '').normalize('NFKC')
  const head = s.search(HEADER)
  if (head >= 0) {
    const [before, after] = [s.slice(0, head), s.slice(head)]
    const commas = (x: string) => x.split(',').length
    s = (commas(before) <= commas(after) ? after : s).replace(HEADER, '\n')
  }
  const foot = s.search(FOOTER)
  if (foot >= 0 && s.slice(0, foot).trim()) s = s.slice(0, foot)
  return s.trim()
}

const PCT = /^(.+?)(?:\s*\(\s*([0-9]{1,3}(?:[.,][0-9]+)?)\s*%\s*\)|[\s;:\t|=]+([0-9]{1,3}(?:[.,][0-9]+)?)\s*%|\s*[;:\t|=]\s*([0-9]{1,3}(?:[.,][0-9]+)?))$/

/** Đưa về một dòng INCI cách nhau bằng dấu phẩy, hoặc mỗi dòng "tên ; %" khi văn bản có ghi tỷ lệ. */
export function cleanLabel(text: string): string {
  const s = cleanText(text).replace(MAY_CONTAIN, ', ').replace(/[•·●▪]/g, ',')
  const lines = s.split('\n').map((x) => x.replace(/^\s*(?:\d{1,3}[.)]\s+|[-–]\s+)/, '').trim()).filter((x) => x && !x.startsWith('#'))
  if (!lines.length) return ''
  const commas = lines.reduce((n, x) => n + splitLabel(x).length - 1, 0)
  // Nhiều dấu phẩy thì xuống dòng chỉ là ngắt dòng của bao bì, có khi ngắt giữa tên
  const parts = lines.length > 1 && commas < lines.length - 1
    ? lines.flatMap(splitLabel)
    : splitLabel(lines.join('\n').replace(/-\n/g, '-').replace(/\s*\n\s*/g, ' ').replace(/[;|\t](?!\s*[0-9]{1,3}(?:[.,][0-9]+)?\s*%?\s*(?:$|[,;|]))/g, ','))
  const items = parts
    .map((p) => p.replace(/\s+/g, ' ').replace(/^["'“”‘’\s;,|.:_-]+|["'“”‘’\s;,|:=_-]+$/g, '').replace(/^(?:and|và|&)\s+/i, ''))
    .filter(Boolean)
    .map((p) => {
      const m = PCT.exec(p)
      return m ? { name: m[1].trim(), pct: m[2] ?? m[3] ?? m[4] } : { name: p, pct: null }
    })
  if (!items.some((i) => i.pct)) return items.map((i) => i.name).join(', ')
  return items.map((i) => (i.pct ? `${i.name} ; ${i.pct}` : i.name)).join('\n')
}
