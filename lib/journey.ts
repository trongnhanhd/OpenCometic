/**
 * Bản đồ tạo công thức: 9 chặng từ yêu cầu tới hồ sơ, và một việc nên làm tiếp theo ở mỗi thời điểm.
 * Hàm thuần, dùng ở trình soạn (theo nội dung đang gõ) và ở các trang sau khi lưu; kiểm thử ở scripts/check-journey.mts.
 */
import { CHECK_WEEKS, dueWeeks } from './batches.ts'
import { fnLabel } from './ingredients.ts'

export type StopKey = 'brief' | 'formula' | 'steps' | 'cost' | 'check' | 'review' | 'make' | 'watch' | 'dossier'
export const STOPS: { key: StopKey; title: string; hint: string; optional?: boolean }[] = [
  { key: 'brief', title: 'Yêu cầu', hint: 'Sản phẩm gì, cho ai' },
  { key: 'formula', title: 'Thành phần', hint: 'Chọn nguyên liệu, tỷ lệ đủ 100%' },
  { key: 'steps', title: 'Cách làm', hint: 'Các bước pha, pH mục tiêu' },
  { key: 'cost', title: 'Giá và bộ kit', hint: 'Giá vốn, nơi mua', optional: true },
  { key: 'check', title: 'Kiểm tra', hint: 'Xem lại rồi lưu nháp' },
  { key: 'review', title: 'Gửi duyệt', hint: 'Điều hành viên xem độ an toàn' },
  { key: 'make', title: 'Làm mẻ thử', hint: 'Đi chợ, làm từng bước, ghi mẻ' },
  { key: 'watch', title: 'Theo dõi mẻ', hint: 'Kiểm tra sau 1, 4, 12 tuần' },
  { key: 'dossier', title: 'Hồ sơ', hint: 'Chỉ cần khi muốn bán', optional: true },
]
/** Năm chặng đầu là năm bước của trình soạn */
export const EDITOR_STOPS = 5
export const stopIndex = (k: StopKey) => STOPS.findIndex((s) => s.key === k)

/** Việc mà nút bấm trong trình soạn làm thay người dùng */
export type Act =
  | { do: 'show'; at: string }
  | { do: 'compare'; fn: string }
  | { do: 'fillWater' | 'suggest' | 'applySuggest' | 'addEquip' | 'save' }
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
  href?: string
}
export type Stop = { key: StopKey; done: boolean; now: boolean; /** số việc bắt buộc còn lại */ left: number; /** đang chờ người khác, không chặn chặng sau */ wait?: boolean; href?: string }
export type Journey = { stops: Stop[]; task: Task; alt?: { text: string; href: string } }

export type EditorState = {
  step: number
  title: string
  skinTypes: number
  items: number
  /** số dòng chưa có tỷ lệ (không tính nước vừa đủ) */
  noPct: number
  total: number
  /** có dòng nước “vừa đủ” để tự bù phần còn lại */
  hasQsWater: boolean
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
  if (e.title.trim().length < 3) out.push({ stop: 'brief', text: 'Đặt tên công thức', why: 'Tên ngắn, nói rõ sản phẩm và người dùng, ví dụ “Gel dưỡng ẩm cho da dầu”.', cta: 'Đến ô tên', act: { do: 'show', at: 'ed-info' } })
  if (!e.skinTypes) out.push({ stop: 'brief', text: 'Chọn loại da sẽ dùng', why: 'Trang dựa vào đây để xếp hạng nguyên liệu hợp da.', cta: 'Chọn loại da', soft: true, act: { do: 'show', at: 'ed-more' } })

  const show = (text: string, why: string, cta: string, at = 'ed-formula'): Task => ({ stop: 'formula', text, why, cta, act: { do: 'show', at } })
  if (!e.items) out.push(show('Thêm nguyên liệu đầu tiên', 'Gõ tên vào ô tìm, hoặc bấm “Nước cất” nếu sản phẩm có nước. Trang tự xếp pha và gợi ý tỷ lệ.', 'Đến ô tìm'))
  else {
    if (e.hazards) out.push(show(`Xử lý ${e.hazards} chất cấm hoặc phối hợp không an toàn`, 'Đọc lý do bên dưới bảng, rồi đổi nguyên liệu hoặc giảm tỷ lệ.', 'Xem lý do', 'ed-hazards'))
    if (e.legal) out.push(show(`Giảm tỷ lệ ${e.legal} nguyên liệu vượt quy định`, 'Dòng vượt có nhãn “Pháp lý” màu đỏ, kèm mức tối đa được dùng.', 'Xem bảng'))
    const role = (r: { fn: string; why: string }, soft: boolean): Task => ({ stop: 'formula', text: `Thêm chất ${fnLabel(r.fn).toLowerCase().replace(/ph$/, 'pH')}`, why: `${cap(r.why)}.`, cta: 'Chọn giúp tôi', soft, act: { do: 'compare', fn: r.fn } })
    const must = (r: { fn: string }) => r.fn === 'preservative'
    out.push(...e.missing.filter(must).map((r) => role(r, false)))
    if (e.noPct) out.push(show(`Điền tỷ lệ cho ${e.noPct} nguyên liệu`, 'Dưới mỗi tên có mức thường dùng để bạn tham khảo.', 'Xem bảng'))
    const gap = Math.round((100 - e.total) * 1000) / 1000
    if (gap !== 0 && !e.noPct) {
      out.push(gap < 0
        ? show(`Bớt ${vn(-gap)}% để tổng đúng 100%`, `Tổng đang là ${vn(e.total)}%.`, 'Xem bảng')
        : e.hasQsWater
          ? { stop: 'formula', text: `Bù ${vn(gap)}% nước cho đủ 100%`, why: `Tổng đang là ${vn(e.total)}%.`, cta: 'Tính giúp tôi', act: { do: 'fillWater' } }
          : show(`Còn ${vn(gap)}% cho đủ 100%`, 'Thêm nguyên liệu tiếp theo, tăng nguyên liệu nền, hoặc thêm nước cất để tự bù.', 'Thêm tiếp'))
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

/** Việc tiếp theo trong trình soạn, bám theo bước người dùng đang mở */
export function editorJourney(e: EditorState, skipped: string[] = []): Journey {
  const tasks = editorTasks(e).filter((t) => !t.soft || !skipped.includes(t.text))
  const here = STOPS[e.step].key
  const hard = tasks.filter((t) => !t.soft)
  const back = (t: Task): Task => ({ ...t, text: `Chặng ${stopIndex(t.stop) + 1} còn thiếu: ${t.text.charAt(0).toLowerCase()}${t.text.slice(1)}` })
  let task = tasks.find((t) => t.stop === here)
  // Cách làm và giá đều dựa vào thành phần: chưa có nguyên liệu thì quay lại trước đã
  if (!e.items && e.step > 1) task = back(hard.find((t) => t.stop === 'formula')!)
  if (!task && e.step < EDITOR_STOPS - 1) {
    const next = STOPS[e.step + 1]
    task = { stop: here, text: `Xong chặng ${STOPS[e.step].title}`, why: `Tiếp theo: ${next.hint.charAt(0).toLowerCase()}${next.hint.slice(1)}${next.optional ? ' (không bắt buộc)' : ''}.`, cta: `Sang ${next.title}`, act: { do: 'step', step: e.step + 1 } }
  }
  if (!task) {
    task = hard.length
      ? back(hard[0])
      : { stop: here, text: 'Mọi thứ đã đủ, lưu công thức', why: 'Sau khi lưu, bản đồ dẫn bạn sang bước gửi duyệt và làm mẻ thử.', cta: 'Lưu nháp', act: { do: 'save' } }
  }
  const left = (k: StopKey) => hard.filter((t) => t.stop === k).length
  const done: Partial<Record<StopKey, boolean>> = {
    brief: !left('brief'),
    formula: !left('formula'),
    steps: !!e.items && !left('steps'),
    cost: !!e.items && !left('formula') && !e.unpriced,
  }
  return { task, stops: STOPS.map((s) => ({ key: s.key, done: !!done[s.key], now: s.key === here, left: left(s.key) })) }
}

export type SavedMake = { id: number; made_on: string; /** tuần đã ghi */ weeks: number[]; /** số mốc thử ổn định nhanh tới hạn */ stabDue: number; /** ngày xa nhất đã ghi trong bộ thử nhanh */ stabDay: number }
export type SavedState = {
  slug: string
  status: string
  /** số lỗi kiểm tra tự động; null khi chưa tính */
  errors: number | null
  makes: SavedMake[]
  dossier: { id: string; status: string } | null
}

/** Bản đồ của công thức đã lưu. Trả về null khi công thức không còn đi tiếp (bản cũ đã lưu trữ). */
export function savedJourney(r: SavedState, today = new Date()): Journey | null {
  if (!['draft', 'rejected', 'pending_review', 'published'].includes(r.status)) return null
  const base = `/recipes/${encodeURIComponent(r.slug)}`
  const editable = r.status === 'draft' || r.status === 'rejected'
  const published = r.status === 'published'
  const review = `${base}#gui-duyet`
  const pif = r.dossier ? `/my/pif/${r.dossier.id}#san-sang` : `/my/pif?recipe=${encodeURIComponent(r.slug)}#xem-truoc`
  const makes = [...r.makes].sort((a, b) => b.made_on.localeCompare(a.made_on) || b.id - a.id)
  const due = makes.find((m) => m.stabDue > 0 || dueWeeks(m.made_on, m.weeks, today).length > 0)
  const watched = makes.some((m) => m.weeks.some((w) => w >= 4) || m.stabDay >= 28)

  let task: Task
  let alt: Journey['alt']
  if (r.status === 'rejected') {
    task = { stop: 'review', text: 'Sửa theo ghi chú của người duyệt', why: 'Lưu xong công thức về nháp, bạn gửi duyệt lại được ngay.', cta: 'Mở trình soạn', href: `${base}/edit` }
  } else if (r.status === 'draft') {
    task = r.errors
      ? { stop: 'review', text: `Sửa ${r.errors} lỗi trước khi gửi duyệt`, why: 'Danh sách lỗi nằm ở khung Kiểm tra tự động.', cta: 'Xem lỗi', href: review }
      : { stop: 'review', text: 'Gửi duyệt công thức', why: 'Điều hành viên xem độ an toàn. Gửi xong bạn làm mẻ thử được ngay, không phải đợi.', cta: 'Đến nút gửi duyệt', href: review }
    alt = makes.length ? undefined : { text: 'Làm mẻ thử trước', href: `${base}/make` }
  } else if (r.status === 'pending_review' && !makes.length) {
    task = { stop: 'make', text: 'Làm mẻ thử trong lúc chờ duyệt', why: 'Công thức đã gửi duyệt. Làm một mẻ nhỏ và ghi lại, không cần đợi.', cta: 'Làm từng bước', href: `${base}/make` }
    alt = { text: 'Đi chợ trước', href: `${base}/mua` }
  } else if (!makes.length) {
    task = { stop: 'make', text: 'Làm mẻ thử đầu tiên', why: 'Trang dẫn từng bước, cân theo cỡ mẻ, có hẹn giờ. Ghi mẻ ở bước cuối.', cta: 'Làm từng bước', href: `${base}/make` }
    alt = { text: 'Đi chợ trước', href: `${base}/mua` }
  } else if (due) {
    task = { stop: 'watch', text: 'Đến ngày kiểm tra mẻ', why: 'Xem có tách lớp, đổi mùi, đổi màu hay mốc không, rồi ghi lại.', cta: 'Ghi kết quả', href: `/my/batches/${due.id}#${due.stabDue > 0 ? 'thu-nhanh' : 'nhat-ky'}` }
  } else if (!watched) {
    const m = makes[0]
    const week = CHECK_WEEKS.find((w) => !m.weeks.includes(w))!
    const day = new Date(Date.parse(`${m.made_on}T00:00:00Z`) + week * 7 * 86400000)
    task = { stop: 'watch', text: `Kiểm tra mẻ vào ngày ${day.getUTCDate()}/${day.getUTCMonth() + 1}`, why: 'Để riêng một mẫu nhỏ. Chưa cần làm gì cho tới ngày đó.', cta: 'Xem mẻ', href: `/my/batches/${m.id}` }
    alt = { text: 'Xem trước hồ sơ', href: pif }
  } else if (r.dossier?.status === 'ready') {
    task = { stop: 'dossier', text: 'Bạn đã đi hết bản đồ', why: 'Muốn công thức tốt hơn, xem gợi ý cải tiến rồi tạo phiên bản mới.', cta: 'Xem gợi ý cải tiến', href: `${base}/optimize` }
  } else {
    task = r.dossier
      ? { stop: 'dossier', text: 'Điền tiếp hồ sơ sản phẩm', why: 'Trang chỉ ra từng mục còn thiếu.', cta: 'Mở hồ sơ', href: pif }
      : { stop: 'dossier', text: 'Muốn bán? Lập hồ sơ sản phẩm', why: 'Làm để dùng thì bạn đã xong. Muốn bán thì cần hồ sơ trước khi gia công.', cta: 'Xem cần những gì', href: pif }
    alt = { text: 'Cải tiến công thức', href: `${base}/optimize` }
  }

  const at = ['ed-info', 'ed-formula', 'ed-steps', 'ed-cost', 'ed-about']
  const later: Partial<Record<StopKey, { done: boolean; href?: string }>> = {
    review: { done: published, href: published ? undefined : review },
    make: { done: makes.length > 0, href: `${base}/make` },
    watch: { done: watched, href: makes.length ? `/my/batches/${makes[0].id}` : undefined },
    dossier: { done: r.dossier?.status === 'ready', href: pif },
  }
  return {
    task,
    alt,
    stops: STOPS.map((s, i) => {
      const l = later[s.key]
      return {
        key: s.key,
        done: l ? l.done : true,
        now: s.key === task.stop,
        left: s.key === 'review' ? r.errors ?? 0 : 0,
        wait: s.key === 'review' && r.status === 'pending_review',
        href: l ? l.href : editable ? `${base}/edit#${at[i]}` : undefined,
      }
    }),
  }
}
