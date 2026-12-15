/**
 * Kiểm thử HLB và liều bảo quản (lib/hlb.ts):
 *   node scripts/check-hlb.mts
 */
import { blendHlb, pairRatio, preservativeDose, requiredHlb, suggestPairs, type HlbInfo, type HlbItem } from '../lib/hlb.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}
const info = (p: Partial<HlbInfo>): HlbInfo => ({ hlb: null, required_hlb: null, kind: 'oil', partition_k: null, source_url: null, note: null, ...p })
const it = (id: string, pct: number, fns: string[], i: Partial<HlbInfo> | null, phase: string | null = 'oil'): HlbItem => ({ id, name: id, pct, functions: fns, phase_hint: phase, info: i ? info(i) : null })

console.log('rHLB và HLB hỗn hợp')
const cream = [
  it('aqua', 70, ['solvent'], null, 'water'),
  it('shea', 10, ['emollient'], { required_hlb: 8 }),
  it('cct', 10, ['emollient'], { required_hlb: 10 }),
  it('cetyl', 2, ['co_emulsifier'], { required_hlb: 15.5 }),
  it('gs', 2, ['emulsifier'], { hlb: 3.8, kind: 'nonionic' }),
  it('ps20', 2, ['emulsifier'], { hlb: 16.7, kind: 'nonionic' }),
  it('olivem', 1, ['emulsifier'], { hlb: 9, kind: 'lc' }),
]
const r = requiredHlb(cream)
ok(r.value === 9.6 && r.oilPct === 22 && r.coverage === 1, `rHLB = (10·8 + 10·10 + 2·15,5)/22 = ${r.value}`)
const b = blendHlb(cream)
ok(b.value === 10.3 && b.pct === 4 && b.nonHlb.length === 1, `HLB hỗn hợp GS + PS20 = ${b.value}, olivem không tính theo HLB`)
ok(requiredHlb([it('x', 5, ['emollient'], null)]).value === null, 'thiếu dữ liệu thì không tính')
ok(requiredHlb([...cream, it('pe', 1, ['preservative'], { kind: 'preservative', partition_k: 14.5 }, 'cool_down')]).oilPct === 22, 'chất bảo quản không tính vào pha dầu')

console.log('Cặp chất nhũ hoá')
const f = pairRatio(9.7, 3.8, 16.7)!
ok(Math.abs(f - 0.4574) < 0.001, `phần PS20 = ${f.toFixed(4)}`)
ok(pairRatio(2, 3.8, 16.7) === null, 'mục tiêu ngoài khoảng: không có cặp')
const lib = [
  { id: 'gs', name: 'GS', info: info({ hlb: 3.8, kind: 'nonionic' }) },
  { id: 'lec', name: 'Lecithin', info: info({ hlb: 4, kind: 'nonionic' }) },
  { id: 'gsc', name: 'GSC', info: info({ hlb: 12, kind: 'anionic' }) },
  { id: 'ps20', name: 'PS20', info: info({ hlb: 16.7, kind: 'nonionic' }) },
  { id: 'olivem', name: 'Olivem', info: info({ hlb: 9, kind: 'lc' }) },
]
const pairs = suggestPairs(9.7, 5, lib, ['gs'])
ok(pairs.length === 3 && pairs[0].low.id === 'gs' && pairs[0].high.id === 'gsc', `cặp hẹp nhất có sẵn trước: ${pairs.map((p) => `${p.low.id}+${p.high.id}`).join(', ')}`)
ok(pairs.every((p) => Math.abs(p.low.pct + p.high.pct - 5) < 0.02), 'tổng mỗi cặp bằng lượng nhũ hoá')
ok(!pairs.some((p) => p.low.id === 'olivem' || p.high.id === 'olivem'), 'không gợi ý chất tinh thể lỏng')

console.log('Liều bảo quản')
const d = preservativeDose(0.8, 14.5, 25, 75, 1)!
ok(d.lostShare === 83 && d.inWater === 0.18, `phenoxyethanol 0,8% với 25% dầu, K 14,5: ${d.lostShare}% sang dầu, pha nước còn ${d.inWater}%`)
ok(d.atCap && d.capped === 1, 'liều cần vượt 1% thì chặn ở giới hạn')
ok(preservativeDose(0.8, 14.5, 0, 100, 1)!.inWater === 0.8, 'không có dầu: không mất')

if (failed) {
  console.log(`\n${failed} kiểm thử thất bại`)
  process.exit(1)
}
console.log('\nTất cả kiểm thử đạt')
