/**
 * Kiểm thử bản đồ tạo công thức (lib/journey.ts):
 *   node scripts/check-journey.mts
 */
import { draftJourney, editorJourney, nextDossierItem, openJourney, pickJourney, savedJourney, startJourney, stateText, STOPS, type EditorState, type Journey, type SavedState } from '../lib/journey.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const good = JSON.stringify(got) === JSON.stringify(want)
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)
}

console.log('Trong trình soạn')
const empty: EditorState = {
  step: 0, title: '', skinTypes: 0, items: 0, noPct: 0, total: 0, filler: null, hazards: 0, legal: 0, missing: [],
  steps: 0, suggesting: false, needsPh: false, noEquip: 0, processIssues: 0, unpriced: 0, badClaims: 0,
}
const full: EditorState = { ...empty, title: 'Gel da dầu', skinTypes: 1, items: 5, total: 100, filler: 'nước cất', steps: 4 }
const at = (e: Partial<EditorState>, base = empty) => editorJourney({ ...base, ...e }).task
eq(at({}).text, 'Đặt tên công thức', 'mở ra là đặt tên')
eq([at({ title: '1' }).text, at({ title: '1' }).cta], ['Viết tên dài hơn', 'Sửa tên'], 'đã gõ tên nhưng quá ngắn: nói rõ là cần dài hơn')
eq(at({ title: 'Gel' }).soft, true, 'chọn loại da bỏ qua được')
eq(editorJourney({ ...empty, title: 'Gel' }, ['Chọn loại da sẽ dùng']).task.act, { do: 'step', step: 1 }, 'đã bỏ qua thì không nhắc lại')
eq(at({ title: 'Gel', skinTypes: 1 }).act, { do: 'step', step: 1 }, 'xong yêu cầu thì mời sang thành phần')
eq(at({ step: 1 }).text, 'Thêm nguyên liệu đầu tiên', 'bám theo bước đang mở, không kéo về bước trước')
eq(at({ step: 1, missing: [{ fn: 'humectant', why: 'giữ ẩm cho da' }, { fn: 'preservative', why: 'có nước nên cần chất bảo quản' }] }, full).text, 'Thêm chất bảo quản', 'chất bảo quản trước các vai trò khác')
eq(at({ step: 1, missing: [{ fn: 'humectant', why: 'giữ ẩm cho da' }] }, full).soft, true, 'giữ ẩm chỉ là gợi ý')
eq(at({ step: 1, hazards: 1, noPct: 1 }, full).act, { do: 'show', at: 'ed-hazards' }, 'chất cấm được nhắc trước')
eq(at({ step: 1, total: 97.5 }, full).act, { do: 'fillRest' }, 'thiếu tổng, có nước vừa đủ thì tính giúp')
eq(at({ step: 1, total: 97.5, filler: 'dầu jojoba' }, full).text, 'Bù 2,5% dầu jojoba cho đủ 100%', 'công thức khan thì bù bằng dầu nền')
eq(at({ step: 1, total: 97.5, filler: null, dry: true }, full).why.includes('nước'), false, 'công thức khan không gợi ý thêm nước')
eq(at({ step: 1, total: 97.5, filler: null }, full).text, 'Còn 2,5% cho đủ 100%', 'không có nước thì nói còn thiếu bao nhiêu')
eq(at({ step: 1, total: 103 }, full).text, 'Bớt 3% để tổng đúng 100%', 'vượt 100%')
eq(at({ step: 2, steps: 0 }, full).act, { do: 'suggest' }, 'chưa có bước thì viết giúp')
eq(at({ step: 2, steps: 0, suggesting: true, needsPh: true }, full).act, { do: 'applySuggest' }, 'đang xem gợi ý thì mời dùng')
eq(at({ step: 2, noEquip: 3 }, full).act, { do: 'addEquip' }, 'thiếu dụng cụ thì thêm giúp')
eq(at({ step: 2 }).stop, 'formula', 'chưa có nguyên liệu thì quay lại bước 2')
eq(at({ step: 3, unpriced: 2 }, full).soft, true, 'giá không bắt buộc')
eq(at({ step: 2, noEquip: 3, total: 90 }, full).stop, 'formula', 'còn sót việc bắt buộc ở bước trước thì nhắc trước việc tuỳ chọn của bước này')
eq(at({ step: 4 }, full).act, { do: 'save' }, 'đủ hết thì lưu')
eq(at({ step: 4, title: '' }, full).text, 'Đặt tên công thức', 'bước cuối nhắc việc còn thiếu ở bước trước')
eq(editorJourney({ ...full, step: 1 }).stops.map((s) => s.done), [true, true, true, true, false, false, false, false, false], 'chặng đã xong')
eq(editorJourney({ ...empty, step: 0 }).stops[2].done, false, 'chưa có nguyên liệu thì cách làm chưa xong')

const dot = (e: Partial<EditorState>, b = full, saved?: string) => { const n = editorJourney({ ...b, ...e }, [], saved).stops.flatMap((s, i) => (s.now ? [i + 1] : [])); return n.length === 1 ? n[0] : n }
eq(dot({}, empty), 1, 'chấm: mới mở thì ở chặng 1')
eq(dot({ title: 'Gel' }, empty), 2, 'chấm: có tên là sang chặng 2, dù còn mục tuỳ chọn và vẫn đang mở bước 1')
eq(dot({ steps: 0 }), 3, 'chấm: đủ 100% thì sang chặng 3')
eq(dot({ step: 1, unpriced: 3 }), 5, 'chấm: có cách làm thì sang chặng 5, giá là tuỳ chọn')
eq(dot({ step: 4, title: '' }), 1, 'chấm: quên tên thì quay về chặng 1')
eq(dot({}, full, 'gel'), 6, 'chấm: đã lưu, không sửa gì thêm thì ở chặng 6')
eq(draftJourney(editorJourney({ ...empty, title: 'Gel' }).stops).stops.findIndex((s) => s.now), 1, 'thẻ khác theo đúng chấm của bản đang soạn')

eq(editorJourney({ ...full, step: 2 }).stops[4].guide?.act, { do: 'save' }, 'soạn xong khi đang ở bước 3: chặng 5 có nút lưu')
/** n việc tiếp theo, d đã xong, t còn thiếu, o không nhắc nữa */
const tones = (j: Journey) => j.stops.map((s) => (s.now ? 'n' : s.done ? 'd' : j.idle || j.closed ? 'o' : 't')).join('')
eq(tones(editorJourney(empty)), 'ntttttttt', 'trạng thái: mới mở thì việc ở chặng 1')
eq(tones(editorJourney({ ...full, step: 2, steps: 0, unpriced: 2 })), 'ddntttttt', 'trạng thái: thiếu cách làm thì việc ở chặng 3, giá còn thiếu')
eq(tones(editorJourney({ ...full, title: '', noPct: 1 })), 'ntdtttttt', 'trạng thái: việc ở chặng thiếu đầu tiên')
eq(tones(editorJourney(full, [], 'gel')), 'dddddnttt', 'trạng thái: đã lưu và đủ thì việc ở gửi duyệt')
eq(tones(startJourney()), 'noooooooo', 'trạng thái: chưa có công thức')

console.log('Sau khi lưu')
const today = new Date('2026-12-22T05:00:00Z')
const base: SavedState = { slug: 'gel', status: 'draft', errors: [], makes: [], dossier: null }
const go = (r: Partial<SavedState>) => savedJourney({ ...base, ...r }, today)
const make = { id: 7, made_on: '2026-12-20', weeks: [] as number[], stabDue: 0, stabDay: 0 }
eq(go({})?.task.href, '/recipes/gel#gui-duyet', 'nháp: gửi duyệt')
const bad = (...codes: string[]) => ({ errors: codes.map((code) => ({ code, message: `Lỗi ${code}` })) })
eq(go(bad('total', 'regulatory_limit', 'no_steps'))?.task, { stop: 'formula', text: 'Sửa 2 lỗi ở Thành phần', why: 'Lỗi total', cta: 'Mở trình soạn', href: '/recipes/gel/edit#ed-formula' }, 'nháp còn lỗi: tới đúng chặng có lỗi, không phải nút gửi duyệt')
eq(go(bad('total'))?.alt?.href, '/recipes/gel#gui-duyet', 'nháp còn lỗi: không mời làm mẻ')
eq(tones(go(bad('total', 'no_steps'))!), 'dntdttttt', 'trạng thái: nháp lỗi thành phần và cách làm')
eq(tones(go(bad('no_region'))!), 'ndddttttt', 'trạng thái: chưa chọn khu vực thì việc ở chặng 1')
eq(tones(go({ unpriced: 3 })!), 'dddtdnttt', 'trạng thái: nháp đủ, chưa có giá')
eq(go({ unpriced: 3 })?.stops[3].guide?.text, 'Còn 3 nguyên liệu chưa có giá', 'chặng giá nói còn thiếu bao nhiêu')
eq(tones(go({ status: 'pending_review' })!), 'dddddtntt', 'trạng thái: chờ duyệt, việc ở làm mẻ')
eq(stateText(go({ status: 'pending_review' })!.stops[5]), 'Đang chờ duyệt', 'chữ: chờ duyệt')
eq(go({ status: 'rejected' })?.task.href, '/recipes/gel/edit', 'bị trả về: sửa')
eq(go({ status: 'pending_review' })?.task.href, '/recipes/gel/make', 'chờ duyệt: sang làm mẻ thử, không phải đợi')
eq(go({ status: 'pending_review' })?.stops.filter((s) => s.wait).map((s) => s.key).join(), 'review', 'chờ duyệt: chặng 6 báo đang chờ')
eq(go({ status: 'pending_review', makes: [make] })?.task.stop, 'dossier', 'chờ duyệt và đã có mẻ: sang hồ sơ')
eq(go({ status: 'pending_review', makes: [make] })?.stops.filter((s) => s.wait).map((s) => s.wait).join(), 'Đang chờ duyệt,Kiểm tra 27/12', 'hai chặng đang chờ không chặn chặng sau')
eq(go({ makes: [make] })?.task.stop, 'review', 'nháp đã có mẻ: vẫn nhắc gửi duyệt')
eq(go({ status: 'published' })?.task.href, '/recipes/gel/make', 'đã xuất bản: làm mẻ')
eq(go({ status: 'published', makes: [make] })?.task.href, '/my/pif?recipe=gel#xem-truoc', 'chưa tới ngày kiểm tra: lập hồ sơ luôn')
eq(go({ status: 'published', makes: [{ ...make, stabNext: '2026-12-23' }] })?.stops[7].wait, 'Kiểm tra 23/12', 'hẹn theo mốc thử nhanh nếu sớm hơn')
eq(go({ status: 'published', makes: [make] })?.alt?.href, '/recipes/gel/hoan-thanh', 'chỉ để dùng: kết thúc được')
const pif = (x: object) => go({ status: 'published', makes: [make], dossier: { id: 'x', status: 'draft', ok: 5, total: 10, ...x } })
eq(pif({ next: 8 })?.task.href, '/my/pif/x#muc-8', 'hồ sơ thiếu nhãn: tới đúng mục')
eq(pif({ next: null })?.task.href, '/my/pif/x#danh-dau', 'hồ sơ đủ mục: tới nút đánh dấu')
eq(pif({})?.task.text, 'Điền tiếp hồ sơ', 'danh sách không chấm hồ sơ: lời chung')
eq(pif({ status: 'ready' })?.finished, true, 'hồ sơ sẵn sàng: xong dù mẻ còn hẹn')
eq(nextDossierItem([{ no: 9, status: 'missing' }, { no: 5, status: 'missing' }, { no: 8, status: 'ok' }]), 5, 'đánh giá an toàn để sau cùng')
eq(nextDossierItem([{ no: 5, status: 'missing' }, { no: 9, status: 'missing' }], false, [5]), 9, 'mục đã hẹn: sang mục kế')
eq(pif({ next: 9, reminders: { 5: '2027-01-05' } })?.task.href, '/my/pif/x#muc-9', 'còn mục chưa hẹn: làm mục đó')
const later = pif({ next: null, ok: 8, reminders: { 5: '2027-01-05', 9: '2027-01-12' } })
eq(later?.task.text, 'Chờ tới hẹn 5/1', 'mọi mục đã hẹn: không kẹt')
eq(later?.stops[8].wait, 'Hẹn 5/1', 'chặng hồ sơ báo ngày hẹn gần nhất')
eq(later?.dates?.map((d) => d.day).join(), '2026-12-27,2027-01-05,2027-01-12', 'lịch hẹn gồm mẻ và hồ sơ, gần trước')
eq(pif({ next: 5, reminders: { 5: '2026-12-20' } })?.task.text, 'Đến hẹn: thêm phiếu vi sinh', 'tới ngày hẹn: nhắc lại đúng mục')
eq(nextDossierItem([{ no: 8, status: 'missing' }, { no: 9, status: 'missing' }], true), 9, 'chỉ thiếu số tiếp nhận: không kẹt ở nhãn')
eq(pif({ next: 8, ok: 9, onlyNumber: true })?.task.text, 'Hồ sơ 9/10: điền số tiếp nhận công bố', 'số tiếp nhận là mục cuối')
eq(go({ status: 'published', makes: [{ ...make, made_on: '2026-12-10' }] })?.task.text, 'Đến ngày kiểm tra mẻ', 'tới hạn tuần 1')
eq(go({ status: 'published', makes: [{ ...make, stabDue: 1 }] })?.task.href, '/my/batches/7#thu-nhanh', 'tới hạn thử ổn định nhanh')
const old = { ...make, made_on: '2026-11-10', weeks: [1, 4] }
eq(go({ status: 'published', makes: [old] })?.task.stop, 'dossier', 'theo dõi đủ 4 tuần: sang hồ sơ')
eq(go({ status: 'published', makes: [old], dossier: { id: 'x', status: 'ready' } })?.task.text, 'Đã xong bản đồ', 'hồ sơ sẵn sàng: đi hết')
eq(go({ status: 'archived' }), null, 'bản cũ không có bản đồ')
const dots = (r: Partial<SavedState>) => go(r)!.stops.filter((s) => s.now).map((s) => s.key).join()
eq(dots({}), 'review', 'nháp: đúng một chấm, ở gửi duyệt')
eq(dots({ status: 'pending_review' }), 'make', 'đã gửi: chấm sang làm mẻ')
eq(dots({ status: 'pending_review', makes: [make] }), '', 'đã có mẻ, chưa lập hồ sơ: hết việc bắt buộc, không còn chấm')
eq(dots({ status: 'pending_review', makes: [make], dossier: { id: 'x', status: 'draft', next: 7 } }), 'dossier', 'đang làm hồ sơ: chấm ở hồ sơ')
eq(dots({ status: 'pending_review', makes: [make], dossier: { id: 'x', status: 'draft', next: 7 }, closed: true }), '', 'bấm kết thúc: không còn chấm dù hồ sơ dở')
eq(dots({ status: 'published', makes: [{ ...make, made_on: '2026-12-10' }], closed: true }), '', 'đã kết thúc: mẻ tới hạn cũng không bật chấm')
eq(go({ status: 'published', makes: [{ ...make, made_on: '2026-12-10' }], closed: true })!.stops[7].guide?.href, '/my/batches/7#nhat-ky', 'nhưng chặng 8 vẫn mời ghi kết quả')
eq(dots({ status: 'draft', makes: [make], closed: true }), 'review', 'sửa lại công thức đã kết thúc: nhắc tiếp')
eq(dots({ status: 'published', makes: [old], dossier: { id: 'x', status: 'ready' } }), '', 'hồ sơ sẵn sàng: không còn chấm')
eq(go({ status: 'pending_review', makes: [make] })?.alt?.end, 'gel', 'nút kết thúc ghi nhận đúng công thức')
eq(go({})?.stops.length, STOPS.length, 'đủ chín chặng')
const ended = go({ status: 'published', makes: [make], closed: true })!
eq(tones(ended), 'dddddddoo', 'trạng thái: đã kết thúc thì không nhắc chặng bỏ qua')
eq(stateText(ended.stops[8], ended), 'Đã bỏ qua', 'chữ: đã kết thúc')

console.log('Làm theo công thức của người khác')
const other = (r: Partial<SavedState> = {}) => go({ status: 'published', foreign: true, ...r })!
const hrefs = (j: Journey) => [j.task.href, j.alt?.href, ...j.stops.flatMap((x) => [x.href, x.guide?.href])].join(' ')
eq(/edit|optimize|hoan-thanh/.test([other(), other({ makes: [make] }), other({ makes: [make], dossier: { id: 'x', status: 'ready' } })].map(hrefs).join(' ')), false, 'không dẫn tới chỗ chỉ dành cho người soạn')
eq(other({ makes: [make] }).alt, undefined, 'không có nút kết thúc của người soạn')
eq(tones(openJourney('gel')), 'ddddddntt', 'khách: công thức đã đăng thì sáu chặng đầu đã xong')
eq(openJourney('gel').stops.filter((x) => x.auto).map((x) => x.key).join(), 'brief,review', 'không phải mở trang riêng cho chọn sản phẩm và gửi duyệt')

console.log('Bấm từng chặng')
const guides = (r: Partial<SavedState>) => go(r)!.stops.map((s) => s.guide)
for (const status of ['draft', 'rejected', 'pending_review', 'published']) {
  eq(guides({ status }).every((g) => g?.text && g.why && g.cta && g.href), true, `${status}: chặng nào cũng có việc và nút đi tới`)
  eq(guides({ status, makes: [make], dossier: { id: 'x', status: 'draft' } }).every((g) => g?.cta && g.href), true, `${status}, đã có mẻ và hồ sơ: cũng vậy`)
}
eq(go({})!.stops[5].guide?.text, go({})!.task.text, 'chặng đang làm: đúng là việc tiếp theo')
eq(guides({ status: 'published' })[7]?.href, '/recipes/gel/make', 'chưa có mẻ: theo dõi dẫn về làm mẻ')
eq(guides({ status: 'draft' })[2]?.href, '/recipes/gel/edit#ed-steps', 'nháp: mở đúng bước trong trình soạn')
eq(editorJourney(full).stops.slice(5).every((s) => s.guide?.act?.do === 'save'), true, 'trong trình soạn: chặng sau cần lưu trước')
eq(startJourney().stops.every((s) => s.guide?.href === '/recipes/new'), true, 'chưa có công thức: chặng nào cũng mời tạo')

console.log('Nơi của từng chặng')
const places = (r: Partial<SavedState>) => go(r)!.stops.map((s) => s.href)
for (const status of ['draft', 'rejected', 'pending_review', 'published']) eq(new Set(places({ status })).size, 9, `${status}: mỗi chặng tới một nơi riêng`)
eq(places({ status: 'published' })[1], '/recipes/gel#muc-thanh-phan', 'không sửa được nữa: tới phần đó trên trang công thức')
eq(editorJourney(full, [], 'gel').stops.slice(5).every((s) => !!s.href), true, 'trình soạn chưa sửa gì thêm: chặng sau mở được ngay')
eq(editorJourney(full).stops.slice(5).some((s) => s.href), false, 'trình soạn còn thay đổi: chặng sau chờ lưu')

console.log('Bản đồ ở mọi trang')
const list = [{ id: 'a', slug: 'xong', status: 'published' }, { id: 'b', slug: 'de-dung', status: 'published' }, { id: 'c', slug: 'nhap', status: 'draft' }, { id: 'd', slug: 'cho', status: 'pending_review' }]
const js = new Map([
  ['a', go({ status: 'published', makes: [old], dossier: { id: 'x', status: 'ready' } })!], ['b', go({ status: 'published', makes: [old] })!],
  ['c', go({})!], ['d', go({ status: 'pending_review' })!],
])
const pick = (l: typeof list, open: string, last: string) => { const p = pickJourney(l, js, open, last); return `${p.follow?.slug ?? '-'}/${p.resume?.slug ?? '-'}` }
eq(pick(list, '', ''), 'nhap/-', 'máy mới: công thức còn dở sửa gần nhất')
eq(pick(list, '', 'cho'), 'cho/-', 'ưu tiên công thức làm gần nhất')
eq(pick(list, 'xong', 'cho'), 'xong/-', 'đang mở trang của công thức nào thì theo công thức đó')
eq(pick(list, '', 'xong'), '-/nhap', 'vừa xong: không nhảy sang công thức khác, chỉ gợi ý')
eq(pick(list.slice(0, 2), '', 'xong'), '-/-', 'không còn gì dở thì không gợi ý')
eq(startJourney({ rest: true }).stops.some((s) => s.now), false, 'vừa xong: bản đồ mời tạo mới, không có chấm')
eq(startJourney().stops.filter((s) => s.now).length, 1, 'chưa có công thức nào: chấm ở chặng 1')

if (failed) { console.error(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
