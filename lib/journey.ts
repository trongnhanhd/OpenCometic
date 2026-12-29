/**
 * Bản đồ tạo công thức: 9 chặng từ yêu cầu tới hồ sơ, và một việc nên làm tiếp theo ở mỗi thời điểm.
 * Hàm thuần, dùng ở trình soạn (theo nội dung đang gõ) và ở các trang sau khi lưu; kiểm thử ở scripts/check-journey.mts.
 */
import { pendingReminders, shortDay, vnToday, type Reminders } from './reminders.ts'
import { CHECK_WEEKS, dueWeeks } from './batches.ts'
import { fnLabel } from './ingredients.ts'

export type StopKey = 'brief' | 'formula' | 'steps' | 'cost' | 'check' | 'review' | 'make' | 'watch' | 'dossier'
export const STOPS: { key: StopKey; title: string; hint: string; optional?: boolean }[] = [
  { key: 'brief', title: 'Yêu cầu', hint: 'Sản phẩm gì, cho ai' },
  { key: 'formula', title: 'Thành phần', hint: 'Chọn nguyên liệu, tỷ lệ đủ 100%' },
  { key: 'steps', title: 'Cách làm', hint: 'Các bước pha, pH mục tiêu' },
  { key: 'cost', title: 'Giá và nơi mua', hint: 'Giá vốn, nơi mua', optional: true },
  { key: 'check', title: 'Kiểm tra', hint: 'Xem lại rồi lưu nháp' },
  { key: 'review', title: 'Gửi duyệt', hint: 'Điều hành viên xem độ an toàn' },
  { key: 'make', title: 'Làm mẻ thử', hint: 'Đi chợ, làm từng bước, ghi mẻ' },
  { key: 'watch', title: 'Theo dõi mẻ', hint: 'Kiểm tra sau 1, 4, 12 tuần' },
  { key: 'dossier', title: 'Hồ sơ', hint: 'Chỉ cần khi muốn bán', optional: true },
]
/** Mỗi chặng làm gì, cho người chưa có công thức nào */
const ABOUT: Record<StopKey, string> = {
  brief: 'Đặt tên, chọn loại sản phẩm và loại da sẽ dùng.',
  formula: 'Chọn nguyên liệu. Trang gợi ý chất còn thiếu, tỷ lệ và báo chất không an toàn.',
  steps: 'Trang viết sẵn các bước pha từ danh sách nguyên liệu, bạn đọc và sửa.',
  cost: 'Nhập giá để biết giá vốn mỗi chai và nơi mua rẻ hơn.',
  check: 'Xem lại những mục còn thiếu rồi lưu nháp.',
  review: 'Gửi điều hành viên xem độ an toàn. Trong lúc chờ vẫn làm mẻ thử được.',
  make: 'Đi chợ, cân và làm theo từng bước, rồi ghi lại mẻ.',
  watch: 'Xem mẻ có tách lớp, đổi mùi hay mốc không sau 1, 4, 12 tuần.',
  dossier: 'Gom giấy tờ cần có để bán. Chỉ làm để dùng thì bỏ qua.',
}
/** Năm chặng đầu khi làm theo công thức của người khác */
const READ: Partial<Record<StopKey, [text: string, why: string, cta: string]>> = {
  brief: ['Sản phẩm gì, cho ai', 'Xem công thức hợp loại da nào trước khi làm.', 'Xem loại da'],
  formula: ['Xem nguyên liệu và tỷ lệ', 'Đổi cỡ mẻ thì số gam tự tính lại.', 'Xem bảng'],
  steps: ['Đọc các bước trước khi làm', 'Để ý nhiệt độ của từng pha và lúc cho chất nhạy nhiệt.', 'Xem cách làm'],
  cost: ['Mua nguyên liệu', 'Trang trừ phần đã có trong tủ và tính lượng cần mua.', 'Đi chợ'],
  check: ['Đọc cảnh báo an toàn', 'Chất cần tránh khi mang thai, dị ứng, da nhạy cảm.', 'Xem cảnh báo'],
}
/** Năm chặng đầu là năm bước của trình soạn */
export const EDITOR_STOPS = 5
/** Ô mở đầu mỗi bước trong trình soạn */
export const EDITOR_AT = ['ed-info', 'ed-formula', 'ed-steps', 'ed-cost', 'ed-about']
/** Phần tương ứng trên trang công thức khi không sửa được nữa */
const PAGE_AT = ['#loai-da', '#muc-thanh-phan', '#muc-cach-lam', '/mua', '#an-toan']
const recipeBase = (slug: string) => `/recipes/${encodeURIComponent(slug)}`
/** Nhật ký mẻ khi công thức này chưa có mẻ: điền sẵn công thức vào ô thêm mẻ */
const batchesOf = (slug: string) => `/my/batches?recipe=${encodeURIComponent(slug)}`
/** Bảng giá mở sẵn các nguyên liệu của công thức còn thiếu giá */
export const pricesOf = (slug: string) => `/my/prices?recipe=${encodeURIComponent(slug)}`
/** Nơi của chặng 6 tới 9 khi chỉ biết công thức; các trang đó tự mở đúng mẻ, đúng hồ sơ */
const laterHref = (k: StopKey, slug: string): string | undefined => ({
  review: `${recipeBase(slug)}#gui-duyet`, make: `${recipeBase(slug)}/make`, watch: batchesOf(slug), dossier: `/my/pif?recipe=${encodeURIComponent(slug)}#xem-truoc`,
} as Partial<Record<StopKey, string>>)[k]
export const stopIndex = (k: StopKey) => STOPS.findIndex((s) => s.key === k)

/** Việc mà nút bấm trong trình soạn làm thay người dùng */
export type Act =
  | { do: 'show'; at: string }
  | { do: 'compare'; fn: string }
  | { do: 'fillRest' | 'suggest' | 'applySuggest' | 'addEquip' | 'save' }
  | { do: 'step'; step: number }
export type Task = {
  stop: StopKey
  text: string
  why: string
  /** chữ trên nút; bỏ trống khi chỉ cần chờ */
  cta?: string
  /** nên làm nhưng bỏ qua được */
  soft?: boolean
  act?: Act
  /** id của biểu mẫu trong trang mà nút sẽ gửi */
  form?: string
  href?: string
}
export type Stop = { key: StopKey; done: boolean; now: boolean; /** số việc bắt buộc còn lại */ left: number; /** đang chờ (người duyệt, ngày kiểm tra), không chặn chặng sau: chữ hiện dưới tên chặng */ wait?: string; /** không cần mở trang nào cũng coi như đã qua, khi đã tới một chặng sau nó */ auto?: boolean; /** nơi của chặng: bấm biểu tượng là tới đó */ href?: string; /** việc cần làm ở chặng này */ guide?: Task; /** mọi việc chưa làm ở chặng này, việc bắt buộc đứng trước; việc không có nút là phải đợi việc khác xong đã */ tasks?: Task[]; /** đã sửa mà chưa lưu */ changed?: boolean; /** chưa có nơi để mở: cần làm gì trước, hiện khi bấm vào chặng */ lock?: string }
/** Một chặng đã xong chưa, cho trang tổng kết. Màu trên bản đồ còn tuỳ đã đi qua hay chưa: lib/trip.ts. */
export function stateText(s: Stop, j: Pick<Journey, 'closed'> = {}): string {
  if (s.done) return 'Đã xong'
  if (j.closed) return 'Đã bỏ qua'
  return s.now ? 'Việc tiếp theo' : s.wait ?? (s.left ? `Còn ${s.left} việc` : STOPS[stopIndex(s.key)].optional ? 'Chưa làm, bỏ qua được' : 'Chưa làm')
}
/** Việc của chặng 6 tới 9 khi chưa có gì để nói cụ thể hơn. Không có nút: phải xong chặng trước đã. */
const LATER = {
  review: { stop: 'review', text: 'Gửi điều hành viên xem', why: 'Điều hành viên xem độ an toàn. Muốn sửa gì thêm thì bấm bước đó trên bản đồ.' },
  make: { stop: 'make', text: 'Pha một mẻ nhỏ và ghi lại', why: ABOUT.make },
  watch: { stop: 'watch', text: 'Xem lại mẻ sau 1, 4, 12 tuần', why: 'Ghi mẻ xong, trang tự hẹn ngày kiểm tra sau 1, 4, 12 tuần.' },
  dossier: { stop: 'dossier', text: 'Lập hồ sơ khi muốn bán', why: ABOUT.dossier, soft: true },
} satisfies Partial<Record<StopKey, Task>>
/** Bước giá khi bảng thành phần còn trống */
const NO_COST: Task = { stop: 'cost', text: 'Xem giá vốn', why: 'Có nguyên liệu rồi thì trang tính giá mỗi chai.', soft: true }
const laterTask = (k: StopKey): Task | undefined => (LATER as Partial<Record<StopKey, Task>>)[k]

/** Một ngày hẹn sắp tới: kiểm tra mẻ hoặc bổ sung mục hồ sơ */
export type Appointment = { day: string; text: string; href: string }
export type Journey = { /** new: công thức chưa lưu; saved: công thức của mình; follow: làm theo công thức của người khác */ mode?: 'new' | 'saved' | 'follow'; /** chữ ngắn cho biết đang tạo, đang sửa hay làm theo */ label?: string; /** lối vào phần sửa công thức, tuỳ trạng thái */ fix?: { text: string; href: string }; /** chưa theo công thức nào: bản đồ chỉ mời bắt đầu */ idle?: boolean; /** hồ sơ đang dùng của công thức */ dossier?: { id: string; status: string }; /** lịch hẹn sắp tới, gần trước */ dates?: Appointment[]; stops: Stop[]; /** đã đi hết: hồ sơ sẵn sàng, hoặc người dùng đã bấm kết thúc */ finished?: boolean; /** người dùng đã bấm kết thúc */ closed?: boolean; /** không còn việc bắt buộc (đã xong, chỉ còn việc tuỳ chọn, hoặc đang chờ hẹn): không chặng nào có chấm */ rest?: boolean; task: Task; alt?: { text: string; href: string; /** mã công thức: nút này ghi nhận kết thúc */ end?: string } }

export type EditorState = {
  step: number
  title: string
  skinTypes: number
  items: number
  /** số dòng chưa có tỷ lệ (không tính nước vừa đủ) */
  noPct: number
  total: number
  /** tên dòng “vừa đủ” đang bù phần còn lại, ví dụ nước cất hoặc dầu nền */
  filler: string | null
  /** công thức khan (chỉ dầu, bơ, sáp): không gợi ý thêm nước */
  dry?: boolean
  hazards: number
  legal: number
  missing: { fn: string; why: string }[]
  steps: number
  /** đang mở cách làm gợi ý, chờ người dùng chọn */
  suggesting: boolean
  needsPh: boolean
  /** dụng cụ các bước cần mà danh sách chưa có */
  noEquip: number
  /** lưu ý quy trình khác */
  processIssues: number
  unpriced: number
  badClaims: number
}

const vn = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 3 })
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** Mọi việc còn lại trong trình soạn, việc bắt buộc đứng trước trong từng chặng */
export function editorTasks(e: EditorState): Task[] {
  const out: Task[] = []
  const name = e.title.trim()
  if (name.length < 3) out.push({ stop: 'brief', text: name ? 'Viết tên dài hơn' : 'Đặt tên công thức', why: 'Tên từ 3 chữ cái, nói rõ sản phẩm và người dùng, ví dụ “Gel dưỡng ẩm cho da dầu”.', cta: name ? 'Sửa tên' : 'Đến ô tên', act: { do: 'show', at: 'ed-ten' } })
  if (!e.skinTypes) out.push({ stop: 'brief', text: 'Chọn loại da sẽ dùng', why: 'Trang dựa vào đây để xếp hạng nguyên liệu hợp da.', cta: 'Chọn loại da', soft: true, act: { do: 'show', at: 'ed-more' } })

  const show = (text: string, why: string, cta: string, at = 'ed-formula'): Task => ({ stop: 'formula', text, why, cta, act: { do: 'show', at } })
  if (!e.items) out.push(show('Thêm nguyên liệu đầu tiên', 'Gõ tên vào ô tìm, hoặc bấm “Nước cất” nếu sản phẩm có nước. Trang tự xếp pha và gợi ý tỷ lệ.', 'Đến ô tìm'))
  else {
    if (e.hazards) out.push(show(`Xử lý ${e.hazards} cảnh báo an toàn`, 'Đọc lý do bên dưới bảng, rồi đổi nguyên liệu hoặc giảm tỷ lệ.', 'Xem lý do', 'ed-hazards'))
    if (e.legal) out.push(show(`Giảm tỷ lệ ${e.legal} nguyên liệu vượt quy định`, 'Dòng vượt có nhãn “Pháp lý” màu đỏ, kèm mức tối đa được dùng.', 'Xem bảng'))
    const role = (r: { fn: string; why: string }, soft: boolean): Task => ({ stop: 'formula', text: `Thêm chất ${fnLabel(r.fn).toLowerCase().replace(/ph$/, 'pH')}`, why: `${cap(r.why)}.`, cta: 'Chọn giúp tôi', soft, act: { do: 'compare', fn: r.fn } })
    const must = (r: { fn: string }) => r.fn === 'preservative'
    out.push(...e.missing.filter(must).map((r) => role(r, false)))
    if (e.noPct) out.push(show(`Điền tỷ lệ cho ${e.noPct} nguyên liệu`, 'Dưới mỗi tên có mức thường dùng để bạn tham khảo.', 'Xem bảng'))
    const gap = Math.round((100 - e.total) * 1000) / 1000
    if (gap !== 0 && !e.noPct) {
      out.push(gap < 0
        ? show(`Bớt ${vn(-gap)}% để tổng đúng 100%`, `Tổng đang là ${vn(e.total)}%.`, 'Xem bảng')
        : e.filler
          ? { stop: 'formula', text: `Bù ${vn(gap)}% ${e.filler} cho đủ 100%`, why: `Tổng đang là ${vn(e.total)}%.`, cta: 'Tính giúp tôi', act: { do: 'fillRest' } }
          : show(`Còn ${vn(gap)}% cho đủ 100%`, e.dry ? 'Thêm nguyên liệu tiếp theo, hoặc bấm “Dầu nền (vừa đủ)” để tự bù.' : 'Thêm nguyên liệu tiếp theo, tăng nguyên liệu nền, hoặc thêm nước cất để tự bù.', 'Thêm tiếp'))
    }
    out.push(...e.missing.filter((r) => !must(r)).map((r) => role(r, true)))
  }

  if (e.suggesting) out.push({ stop: 'steps', text: 'Đọc cách làm gợi ý', why: 'Thấy hợp thì dùng, sau đó bạn vẫn sửa được từng bước.', cta: 'Dùng cách làm này', act: { do: 'applySuggest' } })
  else if (!e.steps) out.push({ stop: 'steps', text: 'Viết các bước làm', why: 'Trang viết sẵn các bước từ danh sách nguyên liệu, bạn chỉ cần đọc và sửa.', cta: 'Viết giúp tôi', act: { do: 'suggest' } })
  if (e.needsPh && !e.suggesting) out.push({ stop: 'steps', text: 'Điền khoảng pH mục tiêu', why: 'Sản phẩm có nước cần pH đúng để chất bảo quản hoạt động.', cta: 'Đến ô pH', act: { do: 'show', at: 'ed-ph' } })
  if (e.steps && e.processIssues) out.push({ stop: 'steps', text: `Xem ${e.processIssues} lưu ý về quy trình`, why: 'Các lưu ý giúp mẻ ổn định hơn.', cta: 'Xem lưu ý', soft: true, act: { do: 'show', at: 'ed-proc' } })
  if (e.steps && e.noEquip) out.push({ stop: 'steps', text: `Thêm ${e.noEquip} dụng cụ các bước cần dùng`, why: 'Người làm theo sẽ biết cần chuẩn bị gì.', cta: 'Thêm giúp tôi', soft: true, act: { do: 'addEquip' } })

  if (e.items && e.unpriced) out.push({ stop: 'cost', text: `Điền giá cho ${e.unpriced} nguyên liệu`, why: 'Để biết giá vốn mỗi chai. Chưa có giá thì bỏ qua cũng được.', cta: 'Đến ô giá', soft: true, act: { do: 'show', at: 'ed-buy' } })
  if (e.badClaims) out.push({ stop: 'check', text: `Sửa ${e.badClaims} lời quảng cáo không được dùng`, why: 'Mỹ phẩm không được ghi công dụng chữa bệnh.', cta: 'Xem lời quảng cáo', act: { do: 'show', at: 'ed-use' } })
  return out
}

/** Sửa một công thức đã lưu. rejected: bị trả về mà chưa sửa gì; changed: các chặng đã sửa, chưa lưu; done: chặng 6 tới 9 đã xong từ trước */
export type EditInfo = { rejected?: boolean; changed?: StopKey[]; done?: StopKey[] }

/** Việc tiếp theo trong trình soạn. Tạo mới thì đi lần lượt từng bước; sửa công thức cũ thì tới thẳng việc còn thiếu, đủ rồi thì lưu. */
export function editorJourney(e: EditorState, skipped: string[] = [], /** công thức đã lưu và chưa sửa gì thêm: các chặng sau mở được ngay */ saved?: string, edit?: EditInfo): Journey {
  const tasks = editorTasks(e).filter((t) => !t.soft || !skipped.includes(t.text))
  const here = STOPS[e.step].key
  const hard = tasks.filter((t) => !t.soft)
  const save: Task = { stop: 'check', text: 'Lưu công thức', why: 'Sau khi lưu, bản đồ dẫn bạn sang bước gửi duyệt và làm mẻ thử.', cta: 'Lưu nháp', act: { do: 'save' } }
  // Việc bắt buộc của bước đang mở, rồi việc bắt buộc còn sót ở các bước trước, sau cùng mới tới việc tuỳ chọn của bước này
  let task = hard.find((t) => t.stop === here) ?? (edit ? hard[0] : hard.find((t) => stopIndex(t.stop) < e.step) ?? tasks.find((t) => t.stop === here))
  if (edit && !task && saved) task = edit.rejected
    ? { stop: 'review', text: 'Sửa theo ghi chú của người duyệt', why: 'Đọc ghi chú, rồi bấm bước cần sửa trên bản đồ.', cta: 'Đọc ghi chú', href: `${recipeBase(saved)}#ghi-chu-duyet` }
    : { ...LATER.review, cta: 'Đến nút gửi', href: laterHref('review', saved) }
  // Cách làm và giá đều dựa vào thành phần: chưa có nguyên liệu thì quay lại trước đã
  if (!e.items && e.step > 1) task = hard.find((t) => t.stop === 'formula')!
  if (!edit && !task && e.step < EDITOR_STOPS - 1) {
    const next = STOPS[e.step + 1]
    task = { stop: next.key, text: next.title, why: `${next.hint}${next.optional ? ', không bắt buộc' : ''}.`, cta: `Sang bước ${e.step + 2}`, act: { do: 'step', step: e.step + 1 } }
  }
  task ??= hard[0] ?? save
  // Chấm nằm ở chặng đầu tiên còn việc bắt buộc, không phụ thuộc bước đang mở: xong chặng nào là chấm sang chặng sau
  const dot: StopKey = hard[0]?.stop ?? (saved ? 'review' : 'check')
  const left = (k: StopKey) => hard.filter((t) => t.stop === k).length
  const done: Partial<Record<StopKey, boolean>> = {
    brief: !left('brief'),
    formula: !left('formula'),
    steps: !!e.items && !left('steps'),
    cost: !!e.items && !left('formula') && !e.unpriced,
    check: !!saved && !hard.length,
    ...Object.fromEntries((edit?.done ?? []).map((k) => [k, true])),
  }
  /** Mọi việc chưa làm của một chặng, để bản đồ liệt kê */
  const todo = (k: StopKey): Task[] => {
    if (done[k]) return tasks.filter((t) => t.stop === k)
    const after = laterTask(k)
    // Còn lỗi (có thể là chất cấm hoặc vượt giới hạn) thì chưa mời gửi duyệt hay làm mẻ
    if (after) return [saved && !hard.length && k !== 'watch' ? { ...after, cta: k === 'review' ? 'Đến nút gửi' : 'Mở', href: laterHref(k, saved) } : after]
    const own = tasks.filter((t) => t.stop === k)
    if (k === 'check') return [...own, hard.length ? { ...save, cta: undefined, act: undefined, why: 'Làm hết các việc trên rồi lưu.' } : save]
    return own.length || k !== 'cost' ? own : [NO_COST]
  }
  // Các chặng sau cần công thức đã lưu
  const later = (k: StopKey): Task => saved ? { stop: k, text: STOPS[stopIndex(k)].hint, why: ABOUT[k], cta: 'Mở', href: laterHref(k, saved) } : ({ stop: k, text: 'Lưu công thức trước', why: `${ABOUT[k]} Bước này mở sau khi lưu.`, cta: 'Lưu nháp', act: { do: 'save' } })
  return { mode: edit ? 'saved' : 'new', label: edit ? 'Đang sửa' : 'Tạo mới', task, stops: STOPS.map((s, i) => ({ key: s.key, done: !!done[s.key], tasks: todo(s.key), changed: edit?.changed?.includes(s.key) || undefined, auto: s.key === 'brief' || undefined, now: s.key === dot, left: left(s.key), href: saved && laterHref(s.key, saved), lock: saved || i < EDITOR_STOPS ? undefined : 'Lưu công thức trước, rồi bước này mới mở.', guide: i < EDITOR_STOPS ? tasks.find((t) => t.stop === s.key && !t.soft) ?? tasks.find((t) => t.stop === s.key) ?? (s.key === 'check' && !hard.length ? save : undefined) : later(s.key) })) }
}

/** Bản đồ khi chưa có công thức nào đang làm. rest: vừa làm xong một công thức, nên không nhắc gì; resume: công thức khác còn dở */
export function startJourney({ rest = false, resume }: { rest?: boolean; resume?: { slug: string; title: string } } = {}): Journey {
  const start = (k: StopKey): Task => ({ stop: k, text: STOPS[stopIndex(k)].hint, why: ABOUT[k], cta: 'Tạo công thức', href: '/recipes/new' })
  const task = { ...start('brief'), text: rest ? 'Tạo công thức mới' : 'Tạo công thức đầu tiên' }
  return { idle: true, rest, task, alt: resume && { text: `Làm tiếp ${resume.title}`, href: recipeBase(resume.slug) }, stops: STOPS.map((s, i) => ({ key: s.key, done: false, now: i === 0 && !rest, left: 0, href: i < EDITOR_STOPS ? `/recipes/new#${EDITOR_AT[i]}` : undefined, lock: i < EDITOR_STOPS ? undefined : 'Bước này mở khi bạn đã có một công thức. Bấm Tạo công thức, hoặc mở một công thức có sẵn để làm theo.', guide: i ? start(s.key) : task })) }
}

/** Bản đồ khi mới chỉ biết đường dẫn công thức: khách chưa đăng nhập, hoặc đang chờ tiến độ từ máy chủ */
export const openJourney = (slug: string): Journey => savedJourney({ slug, status: 'published', foreign: true, errors: null, makes: [], dossier: null })!

/** Bản đồ của công thức mới đang soạn ở một thẻ trình duyệt khác: chỉ để xem đã tới đâu, muốn làm tiếp thì quay lại thẻ đó */
export function draftJourney(stops: Pick<Stop, 'key' | 'done' | 'now'>[]): Journey {
  const task = (k: StopKey): Task => ({ stop: k, text: 'Đang soạn ở thẻ khác', why: 'Quay lại thẻ trình soạn để làm tiếp.' })
  const now = stops.find((s) => s.now)?.key ?? 'brief'
  return { mode: 'new', label: 'Tạo mới', task: task(now), stops: STOPS.map((s) => ({ key: s.key, done: !!stops.find((x) => x.key === s.key)?.done, now: s.key === now, left: 0, lock: 'Công thức này đang soạn ở một thẻ trình duyệt khác. Quay lại thẻ đó để làm tiếp.', guide: s.key === now ? task(now) : undefined })) }
}

/**
 * Công thức mà bản đồ chung nên bám theo: công thức của trang đang mở, rồi công thức làm gần nhất trên máy này, rồi công thức còn dở sửa gần nhất.
 * Công thức làm gần nhất đã xong thì không tự nhảy sang công thức khác: follow là null, công thức còn dở chỉ được gợi ý qua resume.
 */
export function pickJourney<R extends { id: string; slug: string }>(recipes: R[], journeys: Map<string, Journey>, open: string, last: string): { follow: R | null; resume: R | null } {
  const mine = recipes.filter((r) => journeys.has(r.id))
  const resume = mine.find((r) => !journeys.get(r.id)!.rest) ?? null
  const here = mine.find((r) => r.slug === open)
  if (here) return { follow: here, resume: null }
  const recent = mine.find((r) => r.slug === last)
  if (recent) return journeys.get(recent.id)!.finished ? { follow: null, resume } : { follow: recent, resume: null }
  return { follow: resume, resume: null }
}

export type SavedMake = { id: number; made_on: string; /** tuần đã ghi */ weeks: number[]; /** số mốc thử ổn định nhanh tới hạn */ stabDue: number; /** ngày xa nhất đã ghi trong bộ thử nhanh */ stabDay: number; /** ngày kiểm tra kế tiếp của bộ thử nhanh (YYYY-MM-DD) */ stabNext?: string | null }
export type SavedState = {
  slug: string
  status: string
  /** công thức của người khác: chỉ làm theo, không sửa hay gửi duyệt */
  foreign?: boolean
  /** người soạn đã bấm kết thúc; sửa lại công thức thì bản đồ nhắc tiếp */
  closed?: boolean
  /** lỗi kiểm tra tự động (validate_recipe); null khi chưa tính */
  errors: { code: string; message: string }[] | null
  /** số nguyên liệu chưa có giá; bỏ trống khi chưa tính */
  unpriced?: number
  makes: SavedMake[]
  /** next: mục nên bổ sung trước; null khi mọi mục đạt; bỏ trống khi chưa chấm hồ sơ */
  dossier: { id: string; status: string; ok?: number; total?: number; next?: number | null; /** nhãn chỉ còn thiếu số tiếp nhận, thứ có sau khi công bố */ onlyNumber?: boolean; reminders?: Reminders | null } | null
}

/** Lỗi kiểm tra tự động sửa ở chặng nào; mã không có ở đây là lỗi của bảng thành phần */
const ERROR_STOP: Record<string, StopKey> = { no_region: 'brief', no_steps: 'steps', no_ph: 'steps', ph_range: 'steps', acid_preservative_ph: 'steps' }

/** Thứ tự bổ sung hồ sơ: mục tự điền được trước, giấy tờ xin nơi bán, phiếu kiểm nghiệm, sau cùng là đánh giá an toàn (cần đủ các mục kia) */
export const DOSSIER_ORDER = [8, 10, 1, 2, 3, 7, 5, 4, 6, 9]
const DOSSIER_TASK: Record<number, { text: string; why: string }> = {
  1: { text: 'thêm tên INCI còn thiếu', why: 'Sửa ở công thức rồi lập hồ sơ từ bản mới.' },
  2: { text: 'giảm chất vượt giới hạn', why: 'Sửa ở công thức rồi lập hồ sơ từ bản mới.' },
  3: { text: 'ghi % chất có giới hạn', why: 'Phiếu công bố cần tỷ lệ của các chất này.' },
  4: { text: 'thêm phiếu kim loại nặng', why: 'Gửi mẫu tới phòng thí nghiệm, nhận phiếu rồi nhập kết quả.' },
  5: { text: 'thêm phiếu vi sinh', why: 'Gửi mẫu tới phòng thí nghiệm, nhận phiếu rồi nhập kết quả.' },
  6: { text: 'thêm báo cáo ổn định', why: 'Cần báo cáo của phòng thí nghiệm khi hạn dùng dưới 30 tháng.' },
  7: { text: 'tải COA, SDS nguyên liệu', why: 'Xin nơi bán khi mua. Nhận PDF hoặc ảnh.' },
  8: { text: 'điền các mục trên nhãn', why: 'Chỉ hiện những ô còn thiếu, điền được ngay.' },
  9: { text: 'thêm báo cáo an toàn đã ký', why: 'Người đánh giá an toàn xem các mục trên rồi ký.' },
  10: { text: 'sửa lời quảng cáo', why: 'Mỗi công dụng cần căn cứ, không dùng lời của thuốc.' },
}
/** onlyNumber: nhãn chỉ còn thiếu số tiếp nhận phiếu công bố, thứ có sau khi nộp, nên để mục 8 sau cùng cho khỏi kẹt */
export function nextDossierItem(rules: { no: number; status: string }[], onlyNumber = false, /** mục đã hẹn ngày sau */ later: number[] = []): number | null {
  const order = onlyNumber ? [...DOSSIER_ORDER.filter((no) => no !== 8), 8] : DOSSIER_ORDER
  return order.find((no) => rules.some((r) => r.no === no && r.status !== 'ok' && !later.includes(no))) ?? null
}
const NUMBER_TASK = { text: 'điền số tiếp nhận công bố', why: 'Mục cuối: nộp phiếu công bố, được cấp số thì điền vào.' }

/** Ngày kiểm tra kế tiếp của các mẻ đang theo dõi: mốc tuần 1, 4, 12 hoặc mốc thử ổn định nhanh, lấy ngày sớm nhất */
export function nextCheckDay(makes: SavedMake[]): string | null {
  const days = makes.flatMap((m) => {
    const week = CHECK_WEEKS.find((w) => !m.weeks.includes(w))
    return [week ? new Date(Date.parse(`${m.made_on}T00:00:00Z`) + week * 7 * 86400000).toISOString().slice(0, 10) : null, m.stabNext ?? null]
  }).filter((d): d is string => !!d)
  return days.sort()[0] ?? null
}

/** Bản đồ của công thức đã lưu. Trả về null khi công thức không còn đi tiếp (bản cũ đã lưu trữ). */
export function savedJourney(r: SavedState, today = new Date()): Journey | null {
  if (!['draft', 'rejected', 'pending_review', 'published'].includes(r.status)) return null
  const base = recipeBase(r.slug)
  const editable = r.status === 'draft' || r.status === 'rejected'
  const published = r.status === 'published'
  const review = `${base}#gui-duyet`
  const pif = r.dossier ? `/my/pif/${r.dossier.id}#san-sang` : `/my/pif?recipe=${encodeURIComponent(r.slug)}#xem-truoc`
  const errors = r.errors ?? []
  const faults = (k: StopKey) => errors.filter((x) => (ERROR_STOP[x.code] ?? 'formula') === k)
  const broken = STOPS.find((s) => faults(s.key).length)
  const toEdit = (k: StopKey) => `${base}/edit#${EDITOR_AT[stopIndex(k)]}`
  const makes = [...r.makes].sort((a, b) => b.made_on.localeCompare(a.made_on) || b.id - a.id)
  const due = makes.find((m) => m.stabDue > 0 || dueWeeks(m.made_on, m.weeks, today).length > 0)
  const nextDay = makes.length && !due ? nextCheckDay(makes) : null
  // Trang tổng kết chỉ mở cho người soạn
  const finish = r.foreign ? pif : `${base}/hoan-thanh`
  const closed = !!r.closed && !editable
  // Xong là xong: mốc kiểm tra mẻ về sau vẫn báo ở chuông và ở chặng 8, nhưng không kéo bản đồ mở lại
  const finished = closed || (!!makes.length && r.dossier?.status === 'ready' && !editable)
  const end = r.foreign ? undefined : { text: 'Chỉ để dùng, kết thúc', href: finish, end: r.slug }
  const day = vnToday(today)
  const booked = r.dossier && r.dossier.status !== 'ready' ? pendingReminders(r.dossier.reminders, day) : []
  // Mọi mục chưa đạt của hồ sơ đều đã hẹn ngày sau
  const allLater = r.dossier?.next === null && booked.length > 0 && r.dossier.ok !== r.dossier.total
  const watched = makes.some((m) => m.weeks.some((w) => w >= 4) || m.stabDay >= 28)

  let task: Task
  let alt: Journey['alt']
  if (r.status === 'rejected') {
    task = { stop: 'review', text: 'Sửa theo ghi chú của người duyệt', why: 'Lưu xong công thức về nháp, bạn gửi duyệt lại được ngay.', cta: 'Mở trình soạn', href: `${base}/edit` }
  } else if (r.status === 'draft') {
    task = broken
      ? { stop: broken.key, text: `Sửa ${faults(broken.key).length} lỗi ở ${STOPS[stopIndex(broken.key)].title}`, why: faults(broken.key)[0].message, cta: 'Mở trình soạn', href: toEdit(broken.key) }
      : { stop: 'review', text: 'Gửi duyệt công thức', why: 'Điều hành viên xem độ an toàn. Gửi xong bạn làm mẻ thử được ngay, không phải đợi.', cta: 'Đến nút gửi', href: review }
    // Còn lỗi (có thể là chất cấm hoặc vượt giới hạn) thì không mời làm mẻ
    alt = broken ? { text: 'Xem mọi lỗi', href: review } : makes.length ? { text: 'Sang hồ sơ', href: pif } : { text: 'Làm mẻ thử trước', href: `${base}/make` }
  } else if (closed) {
    task = { stop: 'dossier', text: 'Đã kết thúc', why: 'Bản đồ không nhắc công thức này nữa. Muốn làm tiếp thì mở lại ở trang tổng kết.', cta: 'Xem tổng kết', href: finish }
    alt = { text: 'Tạo công thức mới', href: '/recipes/new' }
  } else if (finished) {
    task = { stop: 'dossier', text: 'Đã xong bản đồ', why: 'Hồ sơ sẵn sàng. Xem tổng kết, in nhãn và hồ sơ, hoặc cải tiến công thức.', cta: r.foreign ? 'Mở hồ sơ' : 'Xem tổng kết', href: finish }
    alt = { text: 'Tạo công thức mới', href: '/recipes/new' }
  } else if (r.status === 'pending_review' && !makes.length) {
    task = { stop: 'make', text: 'Làm mẻ thử', why: 'Công thức đã gửi duyệt. Làm một mẻ nhỏ và ghi lại, không cần đợi.', cta: 'Làm từng bước', href: `${base}/make` }
    alt = { text: 'Đi chợ trước', href: `${base}/mua` }
  } else if (!makes.length) {
    task = { stop: 'make', text: 'Làm mẻ thử', why: 'Trang dẫn từng bước, cân theo cỡ mẻ, có hẹn giờ. Ghi mẻ ở bước cuối.', cta: 'Làm từng bước', href: `${base}/make` }
    alt = { text: 'Đi chợ trước', href: `${base}/mua` }
  } else if (due) {
    task = { stop: 'watch', text: 'Đến ngày kiểm tra mẻ', why: 'Xem có tách lớp, đổi mùi, đổi màu hay mốc không, rồi ghi lại.', cta: 'Ghi kết quả', href: `/my/batches/${due.id}#${due.stabDue > 0 ? 'thu-nhanh' : 'nhat-ky'}` }
    alt = { text: 'Sang hồ sơ', href: pif }
  } else if (r.dossier) {
    // Mẻ còn đang theo dõi cũng không phải đợi: làm hồ sơ song song
    const { ok, total, next, onlyNumber } = r.dossier
    const came = next && r.dossier.reminders?.[next] ? 'Đến hẹn: ' : `Hồ sơ ${ok}/${total}: `
    const item = next === 8 && onlyNumber ? NUMBER_TASK : next ? DOSSIER_TASK[next] : undefined
    task = allLater
      ? { stop: 'dossier', text: `Chờ tới hẹn ${shortDay(booked[0].day)}`, why: 'Tới ngày trang báo ở chuông thông báo. Phần làm được ngay bạn đã làm hết.', cta: 'Xem lịch hẹn', href: `${finish}#lich-hen` }
      : item
      ? { stop: 'dossier', text: `${came}${item.text}`, why: item.why, cta: 'Bổ sung', href: `/my/pif/${r.dossier.id}#muc-${next}` }
      : next === null
        ? { stop: 'dossier', text: 'Đánh dấu hồ sơ sẵn sàng', why: 'Bước cuối cùng của bản đồ.', cta: 'Đến nút', href: `/my/pif/${r.dossier.id}#danh-dau` }
        : { stop: 'dossier', text: 'Điền tiếp hồ sơ', why: 'Trang chỉ ra từng mục còn thiếu.', cta: 'Mở hồ sơ', href: pif }
    alt = end
  } else {
    task = { stop: 'dossier', text: 'Muốn bán? Lập hồ sơ', why: watched ? 'Bước cuối. Chỉ làm để dùng thì bạn đã xong.' : 'Mẻ đang theo dõi, không cần đợi. Chỉ làm để dùng thì kết thúc ở đây được.', cta: 'Lập hồ sơ', href: pif }
    alt = end
  }

  /** Năm chặng đầu: lưu được bản nháp chưa có nghĩa là đã đủ */
  const blank = errors.some((x) => x.code === 'no_items')
  const early = (k: StopKey) => (k === 'cost' ? !r.unpriced && !blank : k === 'check' ? !errors.length : !faults(k).length)
  const later: Partial<Record<StopKey, { done: boolean; href?: string }>> = {
    review: { done: published, href: review },
    make: { done: makes.length > 0, href: `${base}/make` },
    watch: { done: watched, href: makes.length ? `/my/batches/${makes[0].id}` : batchesOf(r.slug) },
    dossier: { done: r.dossier?.status === 'ready', href: pif },
  }
  const wait: Partial<Record<StopKey, string>> = {
    check: errors.length ? 'Chờ sửa hết lỗi' : undefined,
    review: r.status === 'pending_review' ? 'Đang chờ duyệt' : undefined,
    watch: !watched && nextDay ? `Kiểm tra ${shortDay(nextDay)}` : undefined,
    dossier: booked.length ? `Hẹn ${shortDay(booked[0].day)}` : undefined,
  }
  // Hồ sơ là chặng tuỳ chọn: chưa lập thì chỉ mời, không nhắc bằng chấm
  const rest = finished || (task.stop === 'dossier' && (allLater || !r.dossier))
  /** Bấm một chặng thì cần làm gì ở đó; chặng của việc tiếp theo thì chính là việc đó */
  const guide = (k: StopKey, i: number): Task => {
    if (k === task.stop) return task
    const t = (text: string, why: string, cta: string, href: string): Task => ({ stop: k, text, why, cta, href })
    if (i < EDITOR_STOPS) {
      if (k === 'cost' && r.unpriced) return t(`Còn ${r.unpriced} nguyên liệu chưa có giá`, ABOUT.cost, 'Điền giá', editable ? toEdit(k) : pricesOf(r.slug))
      if (k === 'check' && errors.length) return t(`Còn ${errors.length} lỗi`, 'Danh sách lỗi nằm ở khung Kiểm tra tự động.', 'Xem lỗi', review)
      if (faults(k).length) return t(`Sửa ${faults(k).length} lỗi`, faults(k)[0].message, 'Mở trình soạn', toEdit(k))
      if (editable) return t(`Sửa ${STOPS[i].title.toLowerCase()}`, ABOUT[k], 'Mở trình soạn', toEdit(k))
      if (r.foreign && READ[k]) return t(...READ[k], `${base}${PAGE_AT[i]}`)
      return published
        ? t('Đã xuất bản', 'Trang gợi ý chỗ nên cải tiến dựa trên mẻ và đánh giá.', 'Cải tiến', `${base}/optimize`)
        : t('Rút về nháp để sửa', 'Bấm “Rút về nháp để sửa” ở trang công thức. Sửa xong thì gửi duyệt lại.', 'Đến nút rút', review)
    }
    if (k === 'review') {
      return published ? t('Đã duyệt và xuất bản', 'Mọi người xem và làm theo được.', 'Xem kết quả duyệt', review)
        : broken ? t('Sửa lỗi trước khi gửi', 'Danh sách lỗi nằm ở khung Kiểm tra tự động.', 'Xem lỗi', review)
        : t('Đang chờ duyệt', 'Có kết quả thì trang báo ở chuông thông báo. Trong lúc chờ cứ làm bước sau.', 'Xem công thức', review)
    }
    if (k === 'make') {
      return makes.length ? t(`Đã ghi ${makes.length} mẻ`, 'Làm thêm mẻ khi muốn đổi cỡ mẻ hoặc thử lại.', 'Làm mẻ khác', `${base}/make`)
        : t('Làm mẻ thử', ABOUT.make, 'Làm từng bước', `${base}/make`)
    }
    if (k === 'watch') {
      if (!makes.length) return t('Chưa có mẻ để theo dõi', 'Làm và ghi một mẻ trước, trang tự đặt ngày kiểm tra.', 'Làm từng bước', `${base}/make`)
      if (due) return t('Đến ngày kiểm tra mẻ', 'Xem có tách lớp, đổi mùi, đổi màu hay mốc không, rồi ghi lại.', 'Ghi kết quả', `/my/batches/${due.id}#${due.stabDue > 0 ? 'thu-nhanh' : 'nhat-ky'}`)
      return t(nextDay ? `Kiểm tra mẻ ngày ${shortDay(nextDay)}` : 'Xem lại kết quả theo dõi', nextDay ? ABOUT.watch : 'Các mốc kiểm tra đã ghi đủ.', 'Mở mẻ', `/my/batches/${makes[0].id}`)
    }
    return r.dossier ? t(r.dossier.status === 'ready' ? 'Hồ sơ đã sẵn sàng' : 'Điền tiếp hồ sơ', r.dossier.status === 'ready' ? 'In hồ sơ hoặc cập nhật khi có giấy tờ mới.' : 'Trang chỉ ra từng mục còn thiếu.', 'Mở hồ sơ', pif)
      : t('Lập hồ sơ khi muốn bán', ABOUT.dossier, 'Xem hồ sơ', pif)
  }
  /** Mọi việc chưa làm của một chặng, để bản đồ liệt kê */
  const todo = (k: StopKey, i: number): Task[] => {
    if (closed || finished || (later[k]?.done ?? early(k))) return []
    if (k !== 'check' && faults(k).length) return faults(k).map((x) => ({ stop: k, text: x.message, why: '', cta: 'Sửa', href: toEdit(k) }))
    if (k === task.stop) return [rest ? { ...task, soft: true } : task]
    // Chờ người duyệt hoặc chờ tới ngày thì chưa có gì để làm
    if (wait[k]) return []
    const g = guide(k, i)
    if (k === 'review' && broken) return [LATER.review]
    if (k === 'make' && broken) return [LATER.make]
    if (k === 'watch' && !makes.length) return [LATER.watch]
    if (k === 'cost' && blank) return [NO_COST]
    return [{ ...g, soft: k === 'cost' || (k === 'dossier' && !r.dossier) || undefined }]
  }
  const dates: Appointment[] = [
    ...(nextDay && nextDay > day ? [{ day: nextDay, text: 'Kiểm tra mẻ thử', href: `/my/batches/${makes[0].id}` }] : []),
    ...booked.map((b) => ({ day: b.day, text: b.no === 8 && r.dossier!.onlyNumber ? 'Điền số tiếp nhận công bố' : cap(DOSSIER_TASK[b.no]?.text ?? 'bổ sung hồ sơ'), href: `/my/pif/${r.dossier!.id}#muc-${b.no}` })),
  ].sort((a, b) => a.day.localeCompare(b.day))
  return {
    mode: r.foreign ? 'follow' : 'saved',
    label: r.foreign ? 'Làm theo' : { draft: 'Bản nháp', rejected: 'Cần sửa lại', pending_review: 'Chờ duyệt' }[r.status] ?? 'Đã đăng',
    fix: r.foreign ? { text: 'Sửa thành công thức của tôi', href: `${base}#cong-cu` }
      : editable ? { text: 'Mở trình soạn', href: `${base}/edit` }
      : published ? { text: 'Tạo phiên bản mới để sửa', href: `${base}#cong-cu` }
      : { text: 'Rút về nháp để sửa', href: review },
    task,
    alt,
    finished,
    closed,
    rest,
    dossier: r.dossier ? { id: r.dossier.id, status: r.dossier.status } : undefined,
    dates,
    stops: STOPS.map((s, i) => {
      const l = later[s.key]
      return {
        key: s.key,
        done: l ? l.done : early(s.key),
        now: !rest && s.key === task.stop,
        // Mở công thức là đã chọn sản phẩm; công thức đã đăng thì không còn gì để gửi duyệt
        auto: s.key === 'brief' || (s.key === 'review' && published) || undefined,
        left: s.key === 'check' ? errors.length : faults(s.key).length,
        wait: s.key === task.stop && !rest ? undefined : wait[s.key],
        href: l ? l.href : editable ? toEdit(s.key) : `${base}${PAGE_AT[i]}`,
        guide: guide(s.key, i),
        tasks: todo(s.key, i),
      }
    }),
  }
}
