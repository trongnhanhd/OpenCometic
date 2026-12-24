/**
 * Dựng public/icons.svg từ Material Symbols Outlined của Google (Apache 2.0) cho các tên trong ICON_NAMES.
 * Thêm hoặc bớt tên trong components/Icon.tsx thì chạy lại: node scripts/gen-icons.mts
 */
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const FROM = 'https://raw.githubusercontent.com/google/material-design-icons/master/symbols/web'
/** Tên cũ mà kho của Google đã gộp vào tên khác */
const ALIAS: Record<string, string> = { chat_bubble_outline: 'chat_bubble', remove_circle: 'do_not_disturb_on' }

const list = readFileSync(new URL('components/Icon.tsx', root), 'utf8').match(/ICON_NAMES = \[([\s\S]*?)\] as const/)![1]
const names = [...list.matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]).sort()

async function shape(name: string, fill: boolean) {
  const n = ALIAS[name] ?? name
  const res = await fetch(`${FROM}/${n}/materialsymbolsoutlined/${n}_${fill ? 'fill1_' : ''}24px.svg`)
  if (!res.ok) throw new Error(`${name}${fill ? ' (tô đặc)' : ''}: HTTP ${res.status}`)
  const svg = await res.text()
  // Vài hình cũ của Google vẽ trên khung 24 × 24, còn lại trên khung 960
  const box = svg.match(/viewBox="([-0-9 ]+)"/)?.[1] ?? '0 0 24 24'
  const d = svg.match(/^<svg [^>]*><path d="([-MmLlHhVvCcSsQqTtAaZz0-9., ]+)"\/><\/svg>$/)?.[1]
  if (!d) throw new Error(`${name}: tệp không đúng dạng`)
  return { d, box }
}

const symbols: string[] = []
for (let i = 0; i < names.length; i += 12) {
  symbols.push(...await Promise.all(names.slice(i, i + 12).map(async (name) => {
    const [line, full] = await Promise.all([shape(name, false), shape(name, true)])
    if (line.box !== full.box) throw new Error(`${name}: hai bản khác khung`)
    // CSS của trang chọn nét viền hay tô đặc qua hai biến này (lớp .icon trong globals.css)
    return `<symbol id="${name}" viewBox="${line.box}"><path style="display:var(--icon-line,inline)" d="${line.d}"/><path style="display:var(--icon-full,none)" d="${full.d}"/></symbol>`
  })))
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join('\n')}\n</svg>\n`
const version = createHash('sha256').update(svg).digest('hex').slice(0, 10)
writeFileSync(new URL('public/icons.svg', root), svg)
writeFileSync(new URL('lib/icon-sprite.ts', root), `/** Tạo bởi scripts/gen-icons.mts, không sửa tay. Đổi biểu tượng thì mã phiên bản đổi theo, trình duyệt tải lại tệp. */\nexport const ICON_SPRITE = '/icons.svg?v=${version}'\n`)
console.log(`${names.length} biểu tượng, ${(svg.length / 1024).toFixed(0)} KB`)
