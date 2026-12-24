/** Đọc trang tính đầu tiên của tệp .xlsx ngay trong trình duyệt (tệp .xlsx là tệp zip chứa XML), không cần thư viện ngoài. */

export type Cell = string | number
/** Tệp nén độc hại có thể nở ra rất lớn: dừng ở mức này */
const MAX_UNZIPPED = 40_000_000

async function inflate(data: Uint8Array<ArrayBuffer>): Promise<string> {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const text = new TextDecoder()
  let out = ''
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return out + text.decode()
    size += value.length
    if (size > MAX_UNZIPPED) { await reader.cancel(); throw new Error('Tệp quá lớn') }
    out += text.decode(value, { stream: true })
  }
}

/** Danh sách tệp trong zip, đọc từ mục lục cuối tệp */
function zipFiles(buf: ArrayBuffer): Map<string, () => Promise<string>> {
  const v = new DataView(buf)
  let end = buf.byteLength - 22
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('Tệp không phải .xlsx')
  const files = new Map<string, () => Promise<string>>()
  let at = v.getUint32(end + 16, true)
  for (let n = v.getUint16(end + 10, true); n > 0 && v.getUint32(at, true) === 0x02014b50; n--) {
    const method = v.getUint16(at + 10, true)
    const size = v.getUint32(at + 20, true)
    const nameLen = v.getUint16(at + 28, true)
    const local = v.getUint32(at + 42, true)
    const name = new TextDecoder().decode(new Uint8Array(buf, at + 46, nameLen))
    files.set(name, async () => {
      const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true)
      const data = new Uint8Array(buf, start, size)
      return method === 0 ? new TextDecoder().decode(data) : inflate(data)
    })
    at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true)
  }
  return files
}

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const unescape = (s: string) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, e: string) => {
  if (e[0] !== '#') return ENTITY[e] ?? all
  const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all
})
/** Chữ của một ô: có thể chia nhiều đoạn <t> theo định dạng; bỏ phần phiên âm <rPh> */
const textOf = (xml: string) => [...xml.replace(/<(?:x:)?rPh[\s\S]*?<\/(?:x:)?rPh>/g, '').matchAll(/<(?:x:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:x:)?t>/g)].map((m) => unescape(m[1])).join('')
const column = (ref: string) => [...ref].reduce((n, c) => (c >= 'A' && c <= 'Z' ? n * 26 + c.charCodeAt(0) - 64 : n), 0) - 1

export async function readXlsx(buf: ArrayBuffer): Promise<Cell[][]> {
  const files = zipFiles(buf)
  const get = async (name: string) => (await files.get(name)?.()) ?? ''
  const book = await get('xl/workbook.xml')
  const rels = await get('xl/_rels/workbook.xml.rels')
  const rid = book.match(/<(?:x:)?sheet\s[^>]*r:id="([^"]+)"/)?.[1]
  const rel = [...rels.matchAll(/<Relationship\s[^>]*>/g)].map((m) => m[0]).find((r) => r.includes(`Id="${rid}"`))
  const target = rel?.match(/Target="([^"]+)"/)?.[1]
  const path = !target ? 'xl/worksheets/sheet1.xml' : target.startsWith('/') ? target.slice(1) : `xl/${target}`
  if (!files.has(path)) throw new Error('Tệp không có trang tính')
  const shared = [...(await get('xl/sharedStrings.xml')).matchAll(/<(?:x:)?si>([\s\S]*?)<\/(?:x:)?si>/g)].map((m) => textOf(m[1]))

  const rows: Cell[][] = []
  for (const r of (await get(path)).matchAll(/<(?:x:)?row(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:x:)?row>)/g)) {
    const no = Number(r[1]?.match(/\br="(\d+)"/)?.[1] ?? rows.length + 1)
    if (no > 100_000) break
    while (rows.length < no - 1) rows.push([])
    const row: Cell[] = []
    for (const c of (r[2] ?? '').matchAll(/<(?:x:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:x:)?c>)/g)) {
      const ref = c[1]?.match(/\br="([A-Z]+)\d+"/)?.[1]
      const type = c[1]?.match(/\bt="(\w+)"/)?.[1]
      const at = ref ? column(ref) : row.length
      if (at > 200) continue
      const raw = c[2]?.match(/<(?:x:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:x:)?v>/)?.[1]
      while (row.length < at) row.push('')
      row[at] = type === 's' ? shared[Number(raw)] ?? '' : type === 'inlineStr' ? textOf(c[2] ?? '')
        : raw == null || type === 'e' ? '' : type === 'str' || type === 'b' || type === 'd' ? unescape(raw) : Number(raw)
    }
    rows.push(row)
  }
  return rows
}
