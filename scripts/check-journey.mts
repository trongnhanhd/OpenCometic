/**
 * Kiểm thử bản đồ tạo công thức (lib/journey.ts):
 *   node scripts/check-journey.mts
 */
import { editorJourney, savedJourney, STOPS, type EditorState, type SavedState } from '../lib/journey.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const good = JSON.stringify(got) === JSON.stringify(want)
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)
}

console.log('Trong trình soạn')
const empty: EditorState = {
  step: 0, title: '', skinTypes: 0, items: 0, noPct: 0, total: 0, hasQsWater: false, hazards: 0, legal: 0, missing: [],
  steps: 0, suggesting: false, needsPh: false, noEquip: 0, processIssues: 0, unpriced: 0, badClaims: 0,
}
const full: EditorState = { ...empty, title: 'Gel da dầu', skinTypes: 1, items: 5, total: 100, hasQsWater: true, steps: 4 }
const at = (e: Partial<EditorState>, base = empty) => editorJourney({ ...base, ...e }).task
eq(at({}).text, 'Đặt tên công thức', 'mở ra là đặt tên')
eq(at({ title: 'Gel' }).soft, true, 'chọn loại da bỏ qua được')
eq(editorJourney({ ...empty, title: 'Gel' }, ['Chọn loại da sẽ dùng']).task.act, { do: 'step', step: 1 }, 'đã bỏ qua thì không nhắc lại')
eq(at({ title: 'Gel', skinTypes: 1 }).act, { do: 'step', step: 1 }, 'xong yêu cầu thì mời sang thành phần')
eq(at({ step: 1 }).text, 'Thêm nguyên liệu đầu tiên', 'bám theo bước đang mở, không kéo về bước trước')
eq(at({ step: 1, missing: [{ fn: 'humectant', why: 'giữ ẩm cho da' }, { fn: 'preservative', why: 'có nước nên cần chất bảo quản' }] }, full).text, 'Thêm chất bảo quản', 'chất bảo quản trước các vai trò khác')
eq(at({ step: 1, missing: [{ fn: 'humectant', why: 'giữ ẩm cho da' }] }, full).soft, true, 'giữ ẩm chỉ là gợi ý')
eq(at({ step: 1, hazards: 1, noPct: 1 }, full).act, { do: 'show', at: 'ed-hazards' }, 'chất cấm được nhắc trước')
eq(at({ step: 1, total: 97.5 }, full).act, { do: 'fillWater' }, 'thiếu tổng, có nước vừa đủ thì tính giúp')
eq(at({ step: 1, total: 97.5, hasQsWater: false }, full).text, 'Còn 2,5% cho đủ 100%', 'không có nước thì nói còn thiếu bao nhiêu')
eq(at({ step: 1, total: 103 }, full).text, 'Bớt 3% để tổng đúng 100%', 'vượt 100%')
eq(at({ step: 2, steps: 0 }, full).act, { do: 'suggest' }, 'chưa có bước thì viết giúp')
eq(at({ step: 2, steps: 0, suggesting: true, needsPh: true }, full).act, { do: 'applySuggest' }, 'đang xem gợi ý thì mời dùng')
eq(at({ step: 2, noEquip: 3 }, full).act, { do: 'addEquip' }, 'thiếu dụng cụ thì thêm giúp')
eq(at({ step: 2 }).text, 'Chặng 2 còn thiếu: thêm nguyên liệu đầu tiên', 'chưa có nguyên liệu thì quay lại chặng 2')
eq(at({ step: 3, unpriced: 2 }, full).soft, true, 'giá không bắt buộc')
eq(at({ step: 4 }, full).act, { do: 'save' }, 'đủ hết thì lưu')
eq(at({ step: 4, title: '' }, full).text, 'Chặng 1 còn thiếu: đặt tên công thức', 'bước cuối nhắc việc còn thiếu ở chặng trước')
eq(editorJourney({ ...full, step: 1 }).stops.map((s) => s.done), [true, true, true, true, false, false, false, false, false], 'chặng đã xong')
eq(editorJourney({ ...empty, step: 0 }).stops[2].done, false, 'chưa có nguyên liệu thì cách làm chưa xong')

console.log('Sau khi lưu')
const today = new Date('2026-12-22T05:00:00Z')
const base: SavedState = { slug: 'gel', status: 'draft', errors: 0, makes: [], dossier: null }
const go = (r: Partial<SavedState>) => savedJourney({ ...base, ...r }, today)
const make = { id: 7, made_on: '2026-12-20', weeks: [] as number[], stabDue: 0, stabDay: 0 }
eq(go({})?.task.href, '/recipes/gel#gui-duyet', 'nháp: gửi duyệt')
eq(go({ errors: 2 })?.task.text, 'Sửa 2 lỗi trước khi gửi duyệt', 'nháp còn lỗi')
eq(go({ status: 'rejected' })?.task.href, '/recipes/gel/edit', 'bị trả về: sửa')
eq(go({ status: 'pending_review' })?.task.href, '/recipes/gel/make', 'chờ duyệt: sang làm mẻ thử, không phải đợi')
eq(go({ status: 'pending_review' })?.stops.filter((s) => s.wait).map((s) => s.key).join(), 'review', 'chờ duyệt: chặng 6 báo đang chờ')
eq(go({ status: 'pending_review', makes: [make] })?.task.stop, 'watch', 'chờ duyệt và đã có mẻ: sang theo dõi')
eq(go({ makes: [make] })?.task.stop, 'review', 'nháp đã có mẻ: vẫn nhắc gửi duyệt')
eq(go({ status: 'published' })?.task.href, '/recipes/gel/make', 'đã xuất bản: làm mẻ')
eq(go({ status: 'published', makes: [make] })?.task.text, 'Kiểm tra mẻ vào ngày 27/12', 'có mẻ: hẹn ngày kiểm tra')
eq(go({ status: 'published', makes: [{ ...make, made_on: '2026-12-10' }] })?.task.text, 'Đến ngày kiểm tra mẻ', 'tới hạn tuần 1')
eq(go({ status: 'published', makes: [{ ...make, stabDue: 1 }] })?.task.href, '/my/batches/7#thu-nhanh', 'tới hạn thử ổn định nhanh')
const old = { ...make, made_on: '2026-11-10', weeks: [1, 4] }
eq(go({ status: 'published', makes: [old] })?.task.stop, 'dossier', 'theo dõi đủ 4 tuần: sang hồ sơ')
eq(go({ status: 'published', makes: [old], dossier: { id: 'x', status: 'ready' } })?.task.text, 'Bạn đã đi hết bản đồ', 'hồ sơ sẵn sàng: đi hết')
eq(go({ status: 'archived' }), null, 'bản cũ không có bản đồ')
eq(go({})?.stops.filter((s) => s.now).length, 1, 'luôn đúng một chặng hiện tại')
eq(go({})?.stops.length, STOPS.length, 'đủ chín chặng')

if (failed) { console.error(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
