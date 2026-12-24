/** Mọi biểu tượng dùng trên trang phải có hình trong public/icons.svg: node scripts/check-icons.mts */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { ICON_SPRITE } from '../lib/icon-sprite.ts'

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const list = read('components/Icon.tsx').match(/ICON_NAMES = \[([\s\S]*?)\] as const/)![1]
const names = [...list.matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]).sort()
const svg = read('public/icons.svg')
const drawn = [...svg.matchAll(/<symbol id="([a-z0-9_]+)" viewBox="(?:0 -960 960 960|0 0 24 24)"><path style="display:var\(--icon-line,inline\)" d="[Mm][^"]+"\/><path style="display:var\(--icon-full,none\)" d="[Mm][^"]+"\/><\/symbol>/g)].map((m) => m[1])
const missing = names.filter((n) => !drawn.includes(n))
const extra = drawn.filter((n) => !names.includes(n))
const version = createHash('sha256').update(svg).digest('hex').slice(0, 10)
// Hình 24 × 24 mà có toạ độ lớn là gán nhầm khung: vẽ ra ngoài ô nên không thấy gì
const wrongBox = [...svg.matchAll(/id="([a-z0-9_]+)" viewBox="0 0 24 24">(.*)/g)].filter((m) => /\d{3}/.test(m[2].replace(/\.\d+/g, ''))).map((m) => m[1])
const problems = [
  wrongBox.length && `sai khung: ${wrongBox.join(', ')}`,
  missing.length && `thiếu hình: ${missing.join(', ')}`,
  extra.length && `hình không còn dùng: ${extra.join(', ')}`,
  !ICON_SPRITE.endsWith(`?v=${version}`) && 'mã phiên bản không khớp tệp icons.svg',
].filter(Boolean)
if (problems.length) { console.log(`  ✗ ${problems.join('\n  ✗ ')}\nChạy lại: node scripts/gen-icons.mts`); process.exit(1) }
console.log(`  ✓ ${names.length} biểu tượng đều có nét viền và bản tô đặc`)
