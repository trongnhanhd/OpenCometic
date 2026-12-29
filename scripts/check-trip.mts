/** Đường đi của một lần làm việc với một công thức: node scripts/check-trip.mts */
import { fileAway, NEW_TRIP, readTrips, restart, TRIP_IDLE_MS, visit, type Trips } from '../lib/trip.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  if (JSON.stringify(got) === JSON.stringify(want)) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`) }
}
const T = 1_800_000_000_000
const MIN = 60_000
const none = readTrips('')
const go = (t: Trips, key: string, stop: number, at = T, more: object = {}) => visit(t, key, { stop, url: `/${key}/${stop}`, ...more }, at)

console.log('Nhớ đường đã đi')
let t = go(none, 'gel', 1)
t = go(t, 'gel', 2)
t = go(t, 'gel', 3, T, { sub: 'Đi chợ nguyên liệu' })
t = go(t, 'gel', 3, T, { sub: 'Bảng giá' })
eq(t.by.gel.seen, ['1', '2', '3', '3/Đi chợ nguyên liệu', '3/Bảng giá'], 'nhớ cả trang con đã mở')
eq(visit(t, '', null, T).by.gel.at, 3, 'sang trang ngoài luồng: giữ nơi vừa dừng')

console.log('Bắt đầu lại')
const two = go(t, 'kem', 1)
eq([two.cur, two.by.kem.seen], ['kem', ['1']], 'công thức khác: đường đi mới')
eq(go(two, 'gel', 1, T + MIN).by.gel.seen.length, 5, 'quay lại công thức cũ trong cùng lần làm: đường đi còn nguyên')
eq(readTrips(JSON.stringify(t), T + TRIP_IDLE_MS + 1), { cur: '', by: {} }, 'nghỉ quá 4 giờ: lần làm khác')
eq(readTrips(JSON.stringify(visit(t, '', null, T + TRIP_IDLE_MS - 1)), T + TRIP_IDLE_MS + MIN).cur, 'gel', 'vẫn đang xem trang khác thì chưa tính là nghỉ')
const over = go(t, 'gel', 8, T, { over: true })
eq(go(over, 'gel', 8, T, { over: true }).by.gel.seen.length > 1, true, 'trang hoàn thành: còn nguyên đường đi')
eq(go(over, 'gel', 6).by.gel.seen, ['6'], 'làm lại sau khi hoàn thành: bắt đầu lại')
eq(restart(t, 'gel'), { cur: '', by: {} }, 'bấm Đi lại từ đầu')

eq(fileAway(two, 'gel'), { cur: '', by: { kem: two.by.kem } }, 'lưu hồ sơ: quên công thức đó, thôi bám theo, giữ đường đi của công thức khác')

console.log('Công thức mới')
const n = go(go(none, NEW_TRIP, 0), NEW_TRIP, 1)
const saved = go({ ...n, saved: T }, 'gel-moi', 1, T + 3000)
eq([Object.keys(saved.by), saved.by['gel-moi'].seen], [['gel-moi'], ['0', '1']], 'lưu xong: đường đi chuyển sang công thức vừa lưu')
eq(Object.keys(go({ ...n, saved: T }, 'gel-cu', 1, T + 5 * MIN).by).sort(), [NEW_TRIP, 'gel-cu'].sort(), 'mở công thức khác lúc lâu sau: không nhận nhầm')
eq(readTrips('{hỏng').cur, '', 'dữ liệu hỏng: bỏ qua')
eq(Object.keys(Array.from({ length: 20 }, (_, i) => i).reduce((x, i) => go(x, `ct-${i}`, 1, T + i), none).by).length, 12, 'chỉ giữ 12 công thức gần nhất')

if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
