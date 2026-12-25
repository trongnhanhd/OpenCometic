/** Bảng việc của bản đồ: đang làm, làm tiếp, chưa làm: node scripts/check-board.mts */
import { board, type Board } from '../lib/board.ts'
import { editorJourney, openJourney, savedJourney, startJourney, type EditorState, type Journey, type SavedState } from '../lib/journey.ts'
import { NEW_TRIP, readTrips, restart, visit, type Trips } from '../lib/trip.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  if (JSON.stringify(got) === JSON.stringify(want)) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`) }
}
const T = 1_800_000_000_000
const none = readTrips('')
const go = (t: Trips, key: string, ...stops: number[]) => stops.reduce((x, stop) => visit(x, key, { stop, url: `/${key}/${stop}` }, T), t)
/** n đang làm (đỏ), d xong (xanh), t còn thiếu (vàng), o chưa làm (xám), + làm tiếp */
const map = (x: Board) => x.rows.map((r) => (r.next ? '+' : r.tone[0])).join('')
const words = (x: Board) => [x.rows[x.at]?.text, x.next?.text, x.left]

console.log('Tạo mới')
const blank: EditorState = { step: 0, title: '', skinTypes: 0, items: 0, noPct: 0, total: 0, hasQsWater: false, hazards: 0, legal: 0, missing: [], steps: 0, suggesting: false, needsPh: false, noEquip: 0, processIssues: 0, unpriced: 0, badClaims: 0 }
const full: EditorState = { ...blank, title: 'Gel', skinTypes: 1, items: 5, total: 100, hasQsWater: true, steps: 4 }
const make = (e: Partial<EditorState>, trip = [0], base = blank) => { const s = { ...base, ...e }; return board(editorJourney(s), go(none, NEW_TRIP, ...trip, s.step).by[NEW_TRIP], s.step) }
eq(map(make({})), 'noooooooo', 'tờ trắng: đỏ ở bước 1, các bước khác chưa làm, không báo thiếu')
eq(words(make({})), ['Đang làm', 'Đặt tên công thức', 6], 'nói đủ ba điều: đang làm, làm tiếp, còn mấy việc')
eq(map(make({ title: 'Gel', skinTypes: 1 })), 'n+ooooooo', 'xong bước 1: làm tiếp ở bước 2')
eq(map(make({ step: 1 })), 'tnooooooo', 'bỏ trống tên mà sang bước 2: bước 1 còn thiếu')
eq(make({ step: 1 }).rows[0].text, 'Còn 1 việc', 'nói rõ thiếu mấy việc')
eq(map(make({ title: 'Gel', step: 1 })), 'dnooooooo', 'đã đặt tên: bước 1 xong')
eq(map(make({ step: 4 }, [0, 1, 2, 3], full)), 'ddddnoooo', 'đủ hết ở bước cuối')
eq(make({ step: 4 }, [0, 1, 2, 3], full).next?.act, { do: 'save' }, 'đủ hết thì mời lưu')
eq(make({ step: 1, missing: [{ fn: 'humectant', why: 'giữ ẩm' }] }, [0], full).extra, 1, 'việc tuỳ chọn đếm riêng, không tính vào việc chưa làm')
eq(make({}).rows.slice(4).flatMap((r) => r.tasks).filter((t) => t.cta).length, 0, 'việc phải đợi việc khác xong thì không có nút')

console.log('Sửa công thức đã lưu')
const edit = (e: Partial<EditorState>, info: Parameters<typeof editorJourney>[3] = {}, saved?: string) => { const s = { ...full, step: 1, ...e }; return board(editorJourney(s, [], saved, info), go(none, 'gel', s.step).by.gel, s.step) }
eq(edit({}, { changed: ['formula'] }).next?.act, { do: 'save' }, 'đã sửa và đủ: lưu luôn, không bắt đi qua từng bước')
eq(edit({}, {}, 'gel').next?.href, '/recipes/gel#gui-duyet', 'chưa sửa gì mà đã đủ: gửi duyệt')
eq(edit({}, { rejected: true }, 'gel').next?.href, '/recipes/gel#ghi-chu-duyet', 'bị trả về: đọc ghi chú trước')
eq(edit({ steps: 0 }, { changed: ['formula'] }).next?.act, { do: 'suggest' }, 'thiếu ở bước khác: chỉ thẳng tới đó')
eq(map(edit({ steps: 0 }, { changed: ['formula'] })), 'dn+dooooo', 'bước thiếu được đánh dấu làm tiếp')
eq(map(edit({ title: '', steps: 0 })), '+ntdooooo', 'còn thiếu ở hai bước: một bước làm tiếp, một bước vàng')
eq(map(edit({}, { done: ['make', 'watch'] })).slice(6, 8), 'dd', 'mẻ đã làm từ trước vẫn tính là xong')
eq(editorJourney(full, [], undefined, { changed: ['formula'] }).stops.filter((s) => s.changed).map((s) => s.key), ['formula'], 'biết bước nào đã sửa mà chưa lưu')

console.log('Sau khi lưu')
const saved = (r: Partial<SavedState>) => savedJourney({ slug: 'gel', status: 'draft', errors: [], makes: [], dossier: null, ...r }, new Date('2026-12-22T05:00:00Z'))!
const err = (...codes: string[]) => codes.map((code) => ({ code, message: `Lỗi ${code}` }))
const at = (j: Journey, here: number, ...trip: number[]) => board(j, go(none, 'gel', ...trip, ...(here < 0 ? [] : [here])).by.gel ?? null, here)
const bad = at(saved({ errors: err('total', 'regulatory_limit', 'no_steps') }), 3)
eq(map(bad), 'd+tnooooo', 'nháp còn lỗi: báo cả hai bước thiếu dù lần này chưa mở lại')
eq(bad.rows[1].tasks.map((t) => t.text), ['Lỗi total', 'Lỗi regulatory_limit'], 'liệt kê từng lỗi ở đúng bước')
eq([bad.next?.text, bad.left], ['Sửa 2 lỗi ở Thành phần', 4], 'việc gộp không bị đếm hai lần')
eq(bad.rows[4].text, 'Chờ sửa hết lỗi', 'bước kiểm tra chờ sửa lỗi')
eq([5, 6].some((i) => bad.rows[i].tasks.some((t) => t.cta)), false, 'còn lỗi thì không mời gửi duyệt hay làm mẻ')
eq([5, 6].some((i) => edit({ hazards: 1 }, {}, 'gel').rows[i].tasks.some((t) => t.cta)), false, 'trong trình soạn cũng vậy')
eq(at(saved({ errors: err('no_items') }), 1).rows[3].text, 'Tuỳ chọn', 'chưa có nguyên liệu: bước giá chưa phải là xong')
const wait = at(saved({ status: 'pending_review' }), 1)
eq([wait.rows[5].text, wait.rows[5].tone, map(wait)], ['Đang chờ duyệt', 'off', 'dndddo+oo'], 'chờ duyệt: không tính là việc của mình')
eq(board(saved({ status: 'published' }), null, 6, true).next?.text, 'Xem lại mẻ sau 1, 4, 12 tuần', 'đang ở trang làm mẻ: làm tiếp là việc sau đó')
const off = at(saved({}), -1, 1, 2)
eq([off.at, off.here, off.rows[2].text], [2, false, 'Đang dừng ở đây'], 'sang trang ngoài luồng: giữ nơi vừa dừng')
const mk = { id: 7, made_on: '2026-12-20', weeks: [], stabDue: 0, stabDay: 0 }
const calm = at(saved({ status: 'published', makes: [mk] }), 1)
eq([calm.left, calm.next?.soft ?? false, calm.rows[8].text], [0, false, 'Làm tiếp'], 'chỉ còn việc tuỳ chọn: không còn việc chưa làm')
const end = at(saved({ status: 'published', makes: [mk], closed: true }), 8)
eq([end.left, end.extra, end.rows[7].tasks.length], [0, 0, 0], 'đã kết thúc: không nhắc việc nào')
eq(calm.rows.map((r) => r.seen).join(), 'true,true,false,false,false,false,false,false,false', 'bước xong từ trước mà lần này chưa mở lại thì vẽ nhạt')

console.log('Làm theo công thức của người khác')
const gel = openJourney('gel')
const see = (here: number, ...trip: number[]) => board(gel, go(none, 'gel', ...trip, here).by.gel, here)
eq(map(see(1)), 'dn+oodooo', 'mở công thức: làm tiếp là đọc cách làm')
eq(map(see(3, 1, 2)), 'dddn+dooo', 'sang đi chợ: đỏ đi theo, phần đã xem thành xanh')
eq(see(3, 1, 2).next?.text, 'Đọc cảnh báo an toàn', 'chỉ sang phần kế tiếp')
eq(see(4, 1, 2, 3).next?.href, '/recipes/gel/make', 'xem đủ rồi: làm mẻ')
eq(see(1).rows[1].text, 'Đang xem', 'người khác soạn thì là đang xem')
eq(map(board(gel, go(restart(go(none, 'gel', 1, 2, 3), 'gel'), 'gel', 3).by.gel, 3)), 'doon+dooo', 'bấm Đi lại từ đầu')

console.log('Chưa theo công thức nào')
eq(board(startJourney(), null, 1).next?.href, '/recipes/new', 'mời tạo công thức')

if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
