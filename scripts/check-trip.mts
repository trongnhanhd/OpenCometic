/** Đường đi của một lần làm việc trên bản đồ: node scripts/check-trip.mts */
import { editorJourney, openJourney, savedJourney, startJourney, type EditorState, type Journey } from '../lib/journey.ts'
import { marks, NEW_TRIP, readTrips, restart, TRIP_IDLE_MS, visit, type Trips } from '../lib/trip.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  if (JSON.stringify(got) === JSON.stringify(want)) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`) }
}
const T = 1_800_000_000_000
const MIN = 60_000
const none = readTrips('')
const go = (t: Trips, key: string, stop: number, at = T, more: object = {}) => visit(t, key, { stop, url: `/${key}/${stop}`, ...more }, at)
/** n đang ở đây (đỏ), d đã qua (xanh), t còn thiếu (vàng), o chưa tới, + tiếp theo */
const look = (j: Journey, t: Trips, key: string, here: number) => marks(j, t.by[key] ?? null, here).marks.map((m) => (m.next ? '+' : m.tone[0])).join('')
const gel = openJourney('gel')
const priceless = savedJourney({ slug: 'gel', status: 'published', foreign: true, errors: null, unpriced: 3, makes: [], dossier: null })!

console.log('Đỏ đi theo trang đang mở')
let t = go(none, 'gel', 1)
eq(look(gel, t, 'gel', 1), 'dn+oooooo', 'mở công thức: đỏ ở Thành phần, Yêu cầu coi như đã qua, Cách làm là tiếp theo')
t = go(t, 'gel', 2)
t = go(t, 'gel', 3, T, { sub: 'Đi chợ nguyên liệu' })
eq(look(priceless, t, 'gel', 3), 'dddn+oooo', 'sang đi chợ: đỏ theo sang chặng 4')
t = go(t, 'gel', 3, T, { sub: 'Bảng giá' })
eq(t.by.gel.seen, ['1', '2', '3', '3/Đi chợ nguyên liệu', '3/Bảng giá'], 'nhớ cả trang con đã mở')
eq(look(priceless, visit(t, '', null, T), 'gel', -1), 'dddn+oooo', 'sang trang ngoài luồng: đỏ giữ ở nơi vừa dừng')
eq([marks(gel, t.by.gel, -1).marks[3].text, marks(gel, t.by.gel, 3).marks[3].text], ['Đang dừng ở đây', 'Bạn đang ở đây'], 'chữ nói rõ đang ở hay vừa dừng')
eq(look(priceless, go(t, 'gel', 4), 'gel', 4), 'dddtnoooo'.replace('noooo', 'no+oo'), 'qua chặng giá còn thiếu giá: vàng; bỏ qua gửi duyệt vì đã đăng')
eq(look(priceless, go(t, 'gel', 6), 'gel', 6), 'dddto' + 'dn+o', 'tới làm mẻ: chặng kiểm tra chưa xem thì vẫn xám')
eq(marks(gel, go(t, 'gel', 6).by.gel, 6).passed, 6, 'đếm số bước đã qua')

console.log('Bắt đầu lại')
const two = go(t, 'kem', 1)
eq(look(gel, two, 'kem', 1), 'dn+oooooo', 'công thức khác: đường đi mới')
eq(look(gel, go(two, 'gel', 1, T + MIN), 'gel', 1), 'dndd+oooo', 'quay lại công thức cũ trong cùng lần làm: đường đi còn nguyên')
eq(readTrips(JSON.stringify(t), T + TRIP_IDLE_MS + 1), { cur: '', by: {} }, 'nghỉ quá 4 giờ: lần làm khác')
eq(readTrips(JSON.stringify(visit(t, '', null, T + TRIP_IDLE_MS - 1)), T + TRIP_IDLE_MS + MIN).cur, 'gel', 'vẫn đang xem trang khác thì chưa tính là nghỉ')
const over = go(t, 'gel', 8, T, { over: true })
eq(go(over, 'gel', 8, T, { over: true }).by.gel.seen.length > 1, true, 'trang hoàn thành: còn nguyên đường đi')
eq(go(over, 'gel', 6).by.gel.seen, ['6'], 'làm lại sau khi hoàn thành: bắt đầu lại')
eq(look(gel, go(restart(t, 'gel'), 'gel', 3), 'gel', 3), 'doon+oooo', 'bấm Đi lại từ đầu')

console.log('Công thức mới')
const blank: EditorState = { step: 0, title: '', skinTypes: 0, items: 0, noPct: 0, total: 0, hasQsWater: false, hazards: 0, legal: 0, missing: [], steps: 0, suggesting: false, needsPh: false, noEquip: 0, processIssues: 0, unpriced: 0, badClaims: 0 }
let n = go(none, NEW_TRIP, 0)
eq(look(editorJourney(blank), n, NEW_TRIP, 0), 'n+ooooooo', 'mở trình soạn: đỏ ở chặng 1')
n = go(n, NEW_TRIP, 1)
eq(look(editorJourney({ ...blank, step: 1 }), n, NEW_TRIP, 1), 'tn+oooooo', 'bỏ trống tên mà sang bước 2: chặng 1 vàng')
eq(look(editorJourney({ ...blank, title: 'Gel', step: 1 }), n, NEW_TRIP, 1), 'dn+oooooo', 'đã đặt tên: chặng 1 xanh')
const saved = go({ ...n, saved: T }, 'gel-moi', 1, T + 3000)
eq([Object.keys(saved.by), saved.by['gel-moi'].seen], [['gel-moi'], ['0', '1']], 'lưu xong: đường đi chuyển sang công thức vừa lưu')
eq(Object.keys(go({ ...n, saved: T }, 'gel-cu', 1, T + 5 * MIN).by).sort(), [NEW_TRIP, 'gel-cu'].sort(), 'mở công thức khác lúc lâu sau: không nhận nhầm')

console.log('Chưa theo công thức nào')
eq(look(startJourney(), none, '', -1), 'n+ooooooo', 'mới vào web: đỏ ở chặng 1')
eq(marks(startJourney(), null, -1).marks[0].text, 'Bắt đầu từ đây', 'chữ mời bắt đầu')
eq(look(startJourney(), go(none, '', 1), '', 2), 'odn+ooooo', 'xem nguyên liệu rồi dụng cụ: vẫn vẽ đường đi')
eq(look(startJourney({ rest: true }), none, '', -1), 'ooooooooo', 'vừa làm xong hết: không nhắc gì')
eq(readTrips('{hỏng').cur, '', 'dữ liệu hỏng: bỏ qua')
eq(Object.keys(Array.from({ length: 20 }, (_, i) => i).reduce((x, i) => go(x, `ct-${i}`, 1, T + i), none).by).length, 12, 'chỉ giữ 12 công thức gần nhất')

if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
