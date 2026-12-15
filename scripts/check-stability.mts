/**
 * Kiểm thử lịch và kết luận thử ổn định nhanh (lib/stability.ts):
 *   node scripts/check-stability.mts
 */
import { conclude, dueDays, nextDay, daysSince, type StabCheck, type StabSample } from '../lib/stability.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}
const chk = (day: number, p: Partial<StabCheck> = {}): StabCheck => ({
  day, separated: false, color_changed: false, smell_changed: false, mold: false, texture: 'same', ph: null, weight_g: null, ...p,
})
const levels = (s: StabSample[], ph0: number | null = 5.5, water = true) => conclude(s, ph0, water).map((f) => `${f.level}:${f.code ?? '-'}`)

console.log('Lịch kiểm tra')
ok(JSON.stringify(dueDays('H', [1], 8)) === JSON.stringify([3, 7]), 'lọ nóng ngày 8: còn mốc 3, 7')
ok(nextDay('F', [2, 4]) === 6 && nextDay('F', [2, 4, 6]) === null, 'đông–rã đông 3 chu kỳ')
ok(daysSince('2026-12-01', new Date('2026-12-15T23:00:00Z')) === 14, 'đếm ngày theo lịch')

console.log('Kết luận')
const good: StabSample[] = [
  { code: 'R', initial_weight_g: 30, checks: [chk(7, { ph: 5.5 }), chk(28, { ph: 5.4, weight_g: 29.9 })] },
  { code: 'H', initial_weight_g: 30, checks: [chk(7), chk(14), chk(28, { ph: 5.3 })] },
  { code: 'F', initial_weight_g: null, checks: [chk(2), chk(4), chk(6)] },
]
ok(JSON.stringify(levels(good)) === JSON.stringify(['pass:-']), `mẻ ổn định: đạt (${levels(good)})`)
ok(levels([{ code: 'R', initial_weight_g: null, checks: [chk(7)] }])[0] === 'info:-', 'mới 7 ngày: chưa kết luận')
const bad: StabSample[] = [
  { code: 'R', initial_weight_g: 30, checks: [chk(7), chk(28, { ph: 6.6 })] },
  { code: 'H', initial_weight_g: 30, checks: [chk(3, { separated: true }), chk(7, { mold: true })] },
  { code: 'L', initial_weight_g: null, checks: [chk(7, { color_changed: true })] },
  { code: 'F', initial_weight_g: 20, checks: [chk(2, { texture: 'grainy', weight_g: 19.2 })] },
]
const b = levels(bad)
ok(b[0] === 'fail:H', `mốc đứng đầu (${b.join(', ')})`)
ok(b.includes('warn:H') && b.includes('warn:F') && b.includes('warn:L'), 'tách khi nóng, không chịu đông, nhạy sáng')
ok(b.includes('fail:R'), 'pH trôi 1,1 là lỗi')
ok(b.includes('warn:F') && conclude(bad, 5.5, true).some((f) => f.title.startsWith('Hao 4')), 'hao 4% khối lượng')
ok(!b.some((x) => x.startsWith('pass')), 'có lỗi thì không đạt')
ok(!conclude(bad, 5.5, false).some((f) => f.title.startsWith('pH')), 'công thức khan không xét pH')

if (failed) {
  console.log(`\n${failed} kiểm thử thất bại`)
  process.exit(1)
}
console.log('\nTất cả kiểm thử đạt')
