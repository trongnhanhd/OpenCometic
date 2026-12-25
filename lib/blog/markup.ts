/**
 * Bài blog viết bằng chữ thuần với vài ký hiệu, để sau này có thể chuyển sang ô soạn trong trang quản trị mà không phải viết lại.
 *
 *   ## Mục lớn          ### Mục nhỏ
 *   - gạch đầu dòng     1. danh sách đánh số
 *   | ô | ô |           dòng đầu của bảng là tiêu đề cột
 *   > ghi chú           >! cảnh báo
 *   **đậm**             [chữ](đường dẫn)
 *   ::chat ing_a ing_b      thẻ nguyên liệu, liều đọc từ thư viện
 *   ::cong-thuc slug slug   thẻ công thức mở
 *   ::mau slug slug         thẻ mẫu công thức
 *   ::cot Tiêu đề           các dòng sau là "nhãn | số": biểu đồ cột ngang, đơn vị %
 *   ::top                   các dòng sau là "ing_a | tên | mức | tự pha | hợp với | nhận xét": bảng xếp hạng.
 *                           Mức 3, 2, 1 là nhiều, vài, ít thử nghiệm trên người; thêm "+" khi chất có trong đồng thuận bác sĩ da liễu 2025
 *
 * Các khối cách nhau bằng một dòng trống. Không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-blog.mts).
 */
export type Ranked = { id: string; name: string; anchor: string; level: 1 | 2 | 3; doctors: boolean; diy: string; fits: string; text: string }

export type Block =
  | { kind: 'h2' | 'h3'; text: string; id: string }
  | { kind: 'p' | 'note' | 'warn'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'bars'; title: string; bars: { label: string; value: number }[] }
  | { kind: 'ingredients' | 'recipes' | 'templates'; ids: string[] }
  | { kind: 'top'; rows: Ranked[] }

export type Inline = { text: string; bold?: boolean; href?: string }

/** Mã neo không dấu của một mục: “Liều dùng” thành “lieu-dung” */
export const anchor = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

const CARDS = { chat: 'ingredients', 'cong-thuc': 'recipes', mau: 'templates' } as const
const cells = (line: string) => line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())

export function parse(body: string): Block[] {
  return body.trim().split(/\n\s*\n/).map((chunk): Block => {
    const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean)
    const first = lines[0]
    const all = lines.join(' ')
    if (first.startsWith('### ')) return { kind: 'h3', text: first.slice(4), id: anchor(first.slice(4)) }
    if (first.startsWith('## ')) return { kind: 'h2', text: first.slice(3), id: anchor(first.slice(3)) }
    if (first.startsWith('>!')) return { kind: 'warn', text: all.replace(/^>!\s*/, '') }
    if (first.startsWith('>')) return { kind: 'note', text: all.replace(/^>\s*/, '') }
    if (first.startsWith('- ')) return { kind: 'ul', items: lines.map((l) => l.replace(/^- /, '')) }
    if (/^1\. /.test(first)) return { kind: 'ol', items: lines.map((l) => l.replace(/^\d+\. /, '')) }
    if (first.startsWith('|')) return { kind: 'table', head: cells(first), rows: lines.slice(1).map(cells) }
    if (first.startsWith('::cot ')) {
      return { kind: 'bars', title: first.slice(6), bars: lines.slice(1).map((l) => { const [label, value] = l.split('|'); return { label: label.trim(), value: Number(value.trim().replace(',', '.')) } }) }
    }
    if (first === '::top') {
      return { kind: 'top', rows: lines.slice(1).map((l) => {
        const [id, name, level, diy, fits, text] = cells(l)
        return { id, name, anchor: anchor(name), level: Number(level[0]) as Ranked['level'], doctors: level.endsWith('+'), diy, fits, text }
      }) }
    }
    const card = /^::([a-z-]+) (.+)$/.exec(first)
    if (card) {
      if (!(card[1] in CARDS)) throw new Error(`Bài blog: không có khối ::${card[1]}`)
      return { kind: CARDS[card[1] as keyof typeof CARDS], ids: card[2].split(/\s+/) }
    }
    return { kind: 'p', text: all }
  })
}

/** Tách chữ đậm và liên kết trong một dòng */
export function inline(text: string): Inline[] {
  const out: Inline[] = []
  let at = 0
  for (const m of text.matchAll(/\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) })
    out.push(m[1] !== undefined ? { text: m[1], bold: true } : { text: m[2], href: m[3] })
    at = m.index + m[0].length
  }
  if (at < text.length) out.push({ text: text.slice(at) })
  return out
}

/** Mọi đoạn chữ của một khối, để đếm chữ và dò liên kết */
export const texts = (b: Block): string[] =>
  'text' in b ? [b.text] : b.kind === 'ul' || b.kind === 'ol' ? b.items : b.kind === 'table' ? [...b.head, ...b.rows.flat()] : b.kind === 'bars' ? [b.title] : b.kind === 'top' ? b.rows.flatMap((r) => [r.name, r.fits, r.text]) : []

export const plain = (text: string) => inline(text).map((i) => i.text).join('')

export const words = (body: string) => parse(body).flatMap(texts).map(plain).join(' ').split(/\s+/).length
/** Người lớn đọc khoảng 230 tiếng mỗi phút */
export const minutes = (body: string) => Math.max(1, Math.round(words(body) / 230))
