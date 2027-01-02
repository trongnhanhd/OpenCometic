/**
 * Biến số đếm hành vi (bảng ux_counts) thành thứ đọc được: trang nào người dùng dừng lại, vướng ở nút nào, việc nào bỏ dở ở bước nào,
 * và với mỗi chỗ vướng là một hướng sửa thiết kế. Hàm thuần, kiểm thử: node scripts/check-ux.mts
 */
import { LESSON_SLUGS, lessonHref } from './course/slugs.ts'
import { SECTIONS, type Section } from './sections.ts'
import { DYNAMIC, NOT_FOUND, POST_MARK, SCROLL_MARKS, TIME_MARKS, type Device, type Metric } from './ux-events.ts'
import { GOALS } from './ux-goals.ts'

/** trang, loại máy, sự kiện, chi tiết, số lần */
export type UxRow = [page: string, device: Device, metric: Metric, detail: string, n: number]
export type UxDay = { day: string; device: Device; visits: number; views: number }
export type UxData = { first_day: string | null; days: UxDay[]; rows: UxRow[] }

/** Dưới mức này thì tỷ lệ phần trăm nhảy lung tung, chưa nên kết luận */
export const MIN_VIEWS = 20
export const MIN_HITS = 3

const NAMES: Record<string, string> = {
  '/': 'Trang chủ', [NOT_FOUND]: 'Trang không tồn tại', '/my': 'Của tôi', '/my/favorites': 'Công thức yêu thích', '/login': 'Đăng nhập', '/dat-cong-thuc-mien-phi': 'Nhận công thức miễn phí', '/workspace': 'Bàn làm việc', '/nang-cap': 'Các gói và giá',
  '/nang-cap/cua-hang-mau': 'Cửa hàng mẫu', '/nang-cap/paypal': 'Thanh toán PayPal', '/en': 'Bản tiếng Anh', '/offline': 'Mất mạng', '/top': 'Bảng xếp hạng', '/exclusive': 'Công thức độc quyền', '/huy-thu': 'Huỷ nhận thư',
  '/community/new': 'Viết bài diễn đàn', '/ingredients/propose': 'Đề xuất nguyên liệu', '/kits/new': 'Đăng bộ kit', '/suppliers/lien-ket': 'Liên kết cửa hàng', '/skin-match/ban-do': 'Bản đồ hoạt chất theo da',
  '/lab/phieu': 'Phiếu pha chế từ phòng lab', '/lab/dat-lam': 'Đặt làm từ phòng lab', '/cua-toi/don-hang/phieu': 'Phiếu giao hàng', '/my/nhan-dat-lam/phieu': 'Phiếu làm hàng',
  '/blog/:ma': 'Một bài blog', '/collections/:ma': 'Một bộ sưu tập', '/community/:ma': 'Một bài diễn đàn', '/community/:ma/edit': 'Sửa bài diễn đàn', '/cua-toi/don-hang/:ma': 'Một đơn hàng',
  '/en/recipes/:ma': 'Một công thức, tiếng Anh', '/exclusive/:ma': 'Một đơn độc quyền', '/giai-ma-nhan/inci/:ma': 'Một chất INCI', '/group-buys/:ma': 'Một đợt mua chung', '/ingredients/:ma': 'Một nguyên liệu', '/khoa-hoc/:ma': 'Một bài học',
  '/kq/:ma': 'Kết quả được chia sẻ', '/kits/:ma': 'Một bộ kit', '/kits/:ma/mua': 'Mua một bộ kit', '/mau-cong-thuc/:ma': 'Một mẫu công thức', '/mau-cong-thuc/:ma/dat-lam': 'Đặt làm từ mẫu', '/mau-cong-thuc/ban-diu/:ma': 'Một công thức dịu nhẹ', '/my/batches/:ma': 'Một mẻ đã làm',
  '/my/pif/:ma': 'Một hồ sơ PIF', '/my/pif/:ma/print': 'In hồ sơ PIF', '/recipes/:ma': 'Một công thức', '/recipes/:ma/bo-kit': 'Bộ kit của công thức', '/recipes/:ma/compare': 'So sánh phiên bản',
  '/recipes/:ma/dat-lam': 'Đặt làm theo công thức', '/recipes/:ma/edit': 'Sửa công thức', '/recipes/:ma/history': 'Lịch sử công thức', '/recipes/:ma/hoan-thanh': 'Tổng kết công thức', '/recipes/:ma/label': 'In nhãn chai',
  '/recipes/:ma/legal': 'Pháp lý của công thức', '/recipes/:ma/make': 'Làm từng bước', '/recipes/:ma/mua': 'Đi chợ cho công thức', '/recipes/:ma/optimize': 'Tối ưu công thức', '/recipes/:ma/print': 'Phiếu pha chế',
  '/s/:ma': 'Trang riêng @tên', '/sharing/:ma': 'Một tin chia lẻ', '/sharing/wanted/:ma': 'Một tin cần', '/suppliers/:ma': 'Một nơi mua', '/suppliers/:ma/quan-ly': 'Quản lý nơi mua', '/u/:ma': 'Trang thành viên',
}
const LESSON_NAMES = new Map(LESSON_SLUGS.map((s, i) => [lessonHref(s), `Bài ${i + 1} của khoá học`]))
const TAB_NAMES = new Map((SECTIONS as readonly Section[]).flatMap((s) => s.tabs).filter((t) => !t.href.includes('?')).map((t) => [t.href, t.label]))
export const pageName = (p: string) => NAMES[p] ?? TAB_NAMES.get(p) ?? LESSON_NAMES.get(p) ?? p
/** Địa chỉ mở được; trang có phần :ma thì không có một địa chỉ cụ thể */
export const pageHref = (p: string) => (DYNAMIC.includes(p) || p === NOT_FOUND ? null : p)

/** Rời đi ở đây là chuyện bình thường: đã xong việc, hoặc trang chỉ để đọc quy định */
const ENDS = new Set(['/terms', '/privacy', '/governance', '/transparency', '/offline', '/huy-thu', '/cua-toi/don-hang/:ma', '/cua-toi/don-hang/phieu', '/recipes/:ma/print', '/recipes/:ma/label', '/recipes/:ma/hoan-thanh', '/lab/phieu', '/my/pif/:ma/print', '/my/nhan-dat-lam/phieu', '/my/account'])

export type Item = { name: string; n: number }
export type PageStat = {
  page: string; name: string; views: number; enter: number; exits: number; exitRate: number
  /** nửa số lượt xem ở lại lâu hơn chừng này giây; null khi chưa có số */
  sec: number | null
  half: number; end: number
  next: Item[]; sections: Item[]; dwell: Item[]; taps: Item[]
  dead: Item[]; rage: Item[]; slow: Item[]; off: Item[]; quit: Item[]; invalid: Item[]; err: Item[]; empty: Item[]; from: Item[]
  /** số dấu hiệu vướng trên 100 lượt xem */
  friction: number
  walls: number; backs: number; zooms: number
}
export type GoalStat = { key: string; label: string; page: string; steps: { label: string; n: number; keep: number }[]; /** bước mất nhiều người nhất: chỉ số của bước không tới được */ worst: number | null }
export type KnotKind = 'goal' | 'exit' | 'off' | 'dead' | 'rage' | 'form' | 'error' | 'wall' | 'back' | 'slow' | 'empty' | 'zoom' | 'missing'
export type Knot = { id: string; kind: KnotKind; page: string; title: string; proof: string; fix: string; hits: number; score: number }
export type Source = Item & { joins: number }
export type UxReport = {
  visits: number; views: number; perVisit: number; bounce: number; trouble: number
  /** từng kênh: số lượt ghé và số tài khoản tạo mới */
  sources: Source[]
  /** từng bài đăng có gắn mã */
  posts: Source[]
  joins: number
  pages: PageStat[]; goals: GoalStat[]; knots: Knot[]
}

const share = (a: number, b: number) => (b > 0 ? Math.min(1, a / b) : 0)
export const pct = (x: number) => `${Math.round(x * 100)}%`
const nf = (n: number) => n.toLocaleString('vi-VN')

/** Thời gian xem ở giữa: nội suy từ số lượt đã ở lại ít nhất 5, 15, 30… giây */
export function middleSeconds(views: number, reached: (mark: number) => number): number | null {
  if (views <= 0) return null
  let [t0, s0] = [0, 1]
  for (const t of TIME_MARKS) {
    const s = share(reached(t), views)
    if (s < 0.5) return Math.round(t0 + ((s0 - 0.5) / Math.max(0.001, s0 - s)) * (t - t0))
    ;[t0, s0] = [t, s]
  }
  return TIME_MARKS.at(-1)!
}
export const duration = (s: number | null) => (s == null ? 'chưa rõ' : s < 60 ? `${s} giây` : s >= TIME_MARKS.at(-1)! ? `trên ${s / 60} phút` : `${Math.floor(s / 60)} phút${s % 60 ? ` ${s % 60} giây` : ''}`)

/** Mục mà nhiều người dừng nhất: giữa mục này và mục kế tiếp mất nhiều lượt xem nhất */
export function biggestDrop(p: Pick<PageStat, 'sections' | 'views'>): { at: string; next: string; lost: number } | null {
  let best: { at: string; next: string; lost: number } | null = null
  for (let i = 0; i + 1 < p.sections.length; i++) {
    const [a, b] = [p.sections[i], p.sections[i + 1]]
    if (a.n < MIN_VIEWS / 2) break
    const lost = 1 - b.n / a.n
    if (lost >= 0.25 && (!best || lost > best.lost)) best = { at: a.name, next: b.name, lost }
  }
  return best
}

const mostly = (items: Item[], k = 2) => items.slice(0, k).map((x) => `${x.name} (${nf(x.n)} lần)`).join(', ')
const sum = (items: Item[]) => items.reduce((s, x) => s + x.n, 0)
const lower = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s)

function deadFix(name: string): string {
  if (name.startsWith('Ảnh') || name.startsWith('Biểu tượng')) return 'Người dùng tưởng ảnh hay biểu tượng này bấm được. Cho bấm để xem lớn hoặc mở trang chi tiết.'
  if (name.startsWith('Tiêu đề')) return 'Người dùng muốn mở tiếp từ tiêu đề. Biến tiêu đề thành liên kết, hoặc thành mục gập mở được.'
  if (name.startsWith('Đầu cột')) return 'Người dùng muốn sắp xếp bảng theo cột này. Thêm sắp xếp khi bấm đầu cột.'
  if (name.startsWith('Nhãn')) return 'Nhãn nhỏ trông như nút lọc. Cho bấm để lọc theo nhãn, hoặc bỏ viền và nền để không giống nút.'
  if (name.startsWith('Liên kết')) return 'Liên kết không đưa đi đâu. Kiểm tra địa chỉ, hoặc bỏ liên kết khi đang ở chính trang đó.'
  if (name.startsWith('Nút')) return 'Nút không cho thấy đã nhận lượt bấm. Đổi chữ nút khi đang chạy và hiện kết quả ngay cạnh nút.'
  return 'Chỗ này trông như bấm được. Cho nó một việc rõ ràng, hoặc bỏ dáng vẻ giống nút.'
}

/** Hướng sửa tuỳ theo người dùng đi lúc nào: chưa đọc, đang đọc dở, hay đọc hết rồi mới đi */
function exitKnot(p: PageStat, usual: number): Omit<Knot, 'id' | 'kind' | 'page' | 'hits' | 'score'> {
  const drop = biggestDrop(p)
  const base = `${pct(p.exitRate)} lượt xem kết thúc ở đây (cả trang web: ${pct(usual)}), thường ở lại ${duration(p.sec)}`
  if ((p.sec ?? 99) < 12 && p.half < 0.5) return {
    title: `Mở ${lower(p.name)} rồi đi ngay`,
    proof: `${base}, chỉ ${pct(p.half)} cuộn quá nửa trang.`,
    fix: 'Màn hình đầu chưa nói rõ trang này giúp được gì. Đưa một câu nói lợi ích và nút việc chính lên trên cùng, đẩy phần giới thiệu dài và bộ lọc xuống dưới.',
  }
  if (p.end >= 0.45) return {
    title: `Đọc hết ${lower(p.name)} mà không biết đi đâu tiếp`,
    proof: `${base}, ${pct(p.end)} đã cuộn tới cuối trang.`,
    fix: `Thêm một bước tiếp theo duy nhất ở cuối trang${p.next[0] ? `; người đi tiếp thường chọn ${lower(pageName(p.next[0].name))}` : ''}.`,
  }
  return {
    title: drop ? `Dừng giữa chừng ở ${lower(p.name)}` : `Nhiều người rời trang ở ${lower(p.name)}`,
    proof: `${base}${drop ? `. Sau mục ${drop.at}, ${pct(drop.lost)} không xem tới mục ${drop.next}` : `, ${pct(p.half)} cuộn quá nửa trang`}.`,
    fix: drop ? `Rút gọn hoặc cho gập mục ${drop.at}, đưa phần quan trọng của mục ${drop.next} lên trước, và đặt nút việc chính ngay tại chỗ dừng.` : 'Đưa nút việc chính vào giữa trang, nơi người dùng đang đọc, thay vì chỉ đặt ở cuối.',
  }
}

export function buildUx(data: UxData, device?: Device): UxReport {
  const by = new Map<string, Map<Metric, Map<string, number>>>()
  for (const [page, dev, metric, detail, n] of data.rows) {
    if (device && dev !== device) continue
    const m = by.get(page) ?? by.set(page, new Map()).get(page)!
    const d = m.get(metric) ?? m.set(metric, new Map()).get(metric)!
    d.set(detail, (d.get(detail) ?? 0) + n)
  }
  const items = (page: string, metric: Metric): Item[] => [...(by.get(page)?.get(metric) ?? [])].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n)
  const total = (page: string, metric: Metric) => sum(items(page, metric))
  const at = (page: string, metric: Metric, detail: string) => by.get(page)?.get(metric)?.get(detail) ?? 0

  const pages: PageStat[] = [...by.keys()].map((page) => {
    const views = total(page, 'view')
    const next = items(page, 'next')
    const exits = Math.max(0, views - sum(next))
    const list = { dead: items(page, 'dead'), rage: items(page, 'rage'), slow: items(page, 'slow'), off: items(page, 'off'), quit: items(page, 'quit'), invalid: items(page, 'invalid'), err: items(page, 'err'), empty: items(page, 'empty') }
    const zooms = total(page, 'zoom')
    const hard = sum(list.dead) + sum(list.rage) + sum(list.off) + sum(list.quit) + sum(list.invalid) + sum(list.err) + zooms
    return {
      page, name: pageName(page), views, enter: total(page, 'enter'), exits, exitRate: share(exits, views),
      sec: middleSeconds(views, (t) => at(page, 'time', String(t))), half: share(at(page, 'scroll', String(SCROLL_MARKS[1])), views), end: share(at(page, 'scroll', String(SCROLL_MARKS.at(-1))), views),
      next, sections: items(page, 'sec'), dwell: items(page, 'dwell'), taps: items(page, 'tap'), ...list, from: items(page, 'enter'),
      friction: views ? (hard / views) * 100 : 0, walls: total(page, 'wall'), backs: total(page, 'back'), zooms,
    }
  }).sort((a, b) => b.views - a.views)

  const all = (metric: Metric) => pages.reduce((s, p) => s + total(p.page, metric), 0)
  const visits = all('enter')
  const views = pages.reduce((s, p) => s + p.views, 0)
  const usual = share(pages.reduce((s, p) => s + p.exits, 0), views)
  // Chi tiết là "kênh" hoặc "kênh · mã bài đăng": cộng theo kênh, và riêng từng bài
  const [sources, posts] = [new Map<string, Source>(), new Map<string, Source>()]
  for (const p of pages) for (const [list, field] of [[p.from, 'n'], [items(p.page, 'join'), 'joins']] as const) for (const f of list) {
    for (const [m, name] of [[sources, f.name.split(POST_MARK)[0]], [posts, f.name.includes(POST_MARK) ? f.name : '']] as const) {
      if (!name) continue
      const old = m.get(name) ?? { name, n: 0, joins: 0 }
      m.set(name, { ...old, [field]: old[field] + f.n })
    }
  }
  const ranked = (m: Map<string, Source>) => [...m.values()].sort((a, b) => b.n - a.n || b.joins - a.joins)

  const goals: GoalStat[] = GOALS.map((g) => {
    const n = g.steps.map((_, i) => pages.reduce((s, p) => s + at(p.page, 'goal', `${g.key}:${i + 1}`), 0))
    let worst: number | null = null
    let lost = 0
    for (let i = 1; i < n.length; i++) if (n[i - 1] >= MIN_VIEWS / 2 && n[i - 1] - n[i] > lost) { lost = n[i - 1] - n[i]; worst = i }
    return { key: g.key, label: g.label, page: g.page, steps: g.steps.map((s, i) => ({ label: s.label, n: n[i], keep: i ? share(n[i], n[i - 1]) : 1 })), worst }
  })

  // ---- Nút thắt: điểm = số lần gặp × mức cản trở, nên chỗ nhiều người vướng nặng đứng đầu
  const knots: Knot[] = []
  const add = (kind: KnotKind, page: string, hits: number, weight: number, k: { title: string; proof: string; fix: string }, id = '') =>
    knots.push({ id: `${kind}-${page}-${id}`, kind, page, hits, score: Math.round(hits * weight * 10) / 10, ...k })

  for (const [gi, g] of goals.entries()) {
    if (g.worst == null) continue
    const [a, b] = [g.steps[g.worst - 1], g.steps[g.worst]]
    if (b.keep > 0.7) continue
    add('goal', g.page, a.n - b.n, 1.5, {
      title: `${g.label}: bỏ dở trước bước “${b.label}”`,
      proof: `${nf(a.n)} lượt tới bước “${a.label}”, chỉ ${nf(b.n)} lượt đi tiếp (${pct(b.keep)}).`,
      fix: GOALS[gi].steps[g.worst].fix,
    }, g.key)
  }
  for (const p of pages) {
    const enough = p.views >= MIN_VIEWS
    const of = p.views ? `, tính trên ${nf(p.views)} lượt xem` : ''
    const each = (list: Item[], kind: KnotKind, weight: number, make: (x: Item) => { title: string; proof: string; fix: string }) => {
      for (const x of list.slice(0, 3)) if (x.n >= MIN_HITS) add(kind, p.page, x.n, weight, make(x), x.name)
    }
    const here = lower(p.name)
    each(p.off, 'off', 3, (x) => ({ title: `${x.name} đang khoá mà người dùng vẫn bấm`, proof: `${nf(x.n)} lượt xem ${here} có bấm vào nút khi còn khoá${of}.`, fix: 'Luôn cho bấm nút, bấm vào thì chỉ ngay chỗ còn thiếu. Nếu phải khoá thì ghi lý do ngay cạnh nút, đừng để trong chú thích khi rê chuột vì điện thoại không thấy.' }))
    each(p.rage, 'rage', 3, (x) => ({ title: `Bấm dồn vào ${lower(x.name)}`, proof: `${nf(x.n)} lượt xem ${here} có bấm từ ba lần liên tiếp mà không thấy gì đổi${of}.`, fix: 'Cho phản hồi ngay ở lượt bấm đầu: đổi chữ nút, hiện vòng chờ. Nếu xử lý lâu thì nói sẽ mất chừng bao lâu.' }))
    // Bấm dồn vào chỗ không phản hồi thì đã nêu ở trên, không nêu hai lần
    const raged = new Set(p.rage.filter((x) => x.n >= MIN_HITS).map((x) => x.name))
    each(p.dead.filter((x) => !raged.has(x.name)), 'dead', 2, (x) => ({ title: `${x.name}: bấm mà không có gì xảy ra`, proof: `${nf(x.n)} lượt xem ${here} gặp chuyện này${of}.`, fix: deadFix(x.name) }))
    if (sum(p.quit) >= MIN_HITS) {
      const [form, field] = p.quit[0].name.split(' · ')
      const started = total(p.page, 'form')
      add('form', p.page, sum(p.quit), 3, {
        title: `Bỏ dở biểu mẫu “${form}” ở ô ${field || 'đầu tiên'}`,
        proof: `${nf(sum(p.quit))} lượt điền dở rồi rời ${here}${started ? `, trong ${nf(started)} lượt bắt đầu điền` : ''}. Hay dừng nhất: ${mostly(p.quit.map((x) => ({ ...x, name: x.name.split(' · ')[1] || x.name })))}.`,
        fix: `Xem ô ${field || 'đầu tiên'} có thật cần không. Bỏ đi, để không bắt buộc, hoặc hỏi sau khi người dùng đã thấy kết quả; lưu sẵn phần đã điền để quay lại làm tiếp.`,
      })
    }
    each(p.invalid, 'form', 2.5, (x) => ({ title: `Ô “${x.name}” hay bị báo sai hoặc thiếu`, proof: `${nf(x.n)} lượt xem ${here} bị chặn ở ô này${of}.`, fix: 'Ghi ví dụ đúng ngay dưới ô, tự sửa lỗi gõ thường gặp, kiểm tra lúc rời ô thay vì đợi bấm gửi.' }))
    each(p.err, 'error', 3, (x) => ({ title: `Gặp dòng báo lỗi “${x.name}”`, proof: `${nf(x.n)} lượt xem ${here} thấy dòng này${of}.`, fix: 'Viết lại dòng báo thành việc cần làm kèm một nút làm luôn. Nếu lỗi do trang thì sửa trước khi đổi thiết kế.' }))
    each(p.empty, 'empty', 1.5, (x) => ({ title: `Tìm không ra kết quả ở ${here}`, proof: `${nf(x.n)} lượt xem thấy dòng “${x.name}”${of}.`, fix: 'Khi không có kết quả thì đưa kết quả gần đúng, nút bỏ bớt bộ lọc và lối đề xuất thứ còn thiếu, đừng để trang trống.' }))
    if (p.walls >= MIN_HITS) {
      add('wall', p.page, p.walls, 2.5, { title: `Bị hỏi đăng nhập khi dùng ${here}`, proof: `${nf(p.walls)} lượt gặp yêu cầu đăng nhập ở đây${p.views ? `; trang có ${nf(p.views)} lượt xem` : ''}.`, fix: 'Báo trước ngay cạnh nút là cần đăng nhập, cho xem một kết quả mẫu để thấy đáng đăng nhập, nói rõ trên ô đăng nhập vì sao cần và giữ nguyên phần đang làm dở.' })
    }
    if (p.zooms >= MIN_HITS) add('zoom', p.page, p.zooms, 2.5, { title: `Phải phóng to mới đọc được ${here}`, proof: `${nf(p.zooms)} lượt xem trên điện thoại có phóng to${of}.`, fix: 'Tăng cỡ chữ và khoảng cách trên điện thoại, đổi bảng nhiều cột thành thẻ xếp dọc.' })
    if (!enough) continue
    if (p.backs >= 5 && share(p.backs, p.views) >= 0.2) add('back', p.page, p.backs, 1.5, { title: `Mở nhầm ${here} rồi quay lại ngay`, proof: `${pct(share(p.backs, p.views))} lượt xem quay lại trang trước trong vòng 10 giây.`, fix: 'Tên lối vào hứa một đằng, trang cho một nẻo. Đổi chữ trên lối vào cho đúng nội dung, hoặc đưa thứ người dùng đang tìm lên đầu trang này.' })
    const lcp = { slow: at(p.page, 'lcp', 'chậm'), n: total(p.page, 'lcp') }
    if (lcp.n >= MIN_VIEWS && share(lcp.slow, lcp.n) >= 0.25) add('slow', p.page, lcp.slow, 1.5, { title: `${p.name} hiện ra chậm`, proof: `${pct(share(lcp.slow, lcp.n))} lượt mở phải chờ hơn 4 giây mới thấy phần chính.`, fix: 'Cho phần đầu trang hiện trước, tải bảng dài và ảnh sau; hiện khung chờ có hình dáng giống nội dung.' })
    const inp = { slow: at(p.page, 'inp', 'chậm'), n: total(p.page, 'inp') }
    if (inp.n >= MIN_VIEWS && share(inp.slow, inp.n) >= 0.25) add('slow', p.page, inp.slow, 1.5, { title: `${p.name} phản ứng chậm khi bấm`, proof: `${pct(share(inp.slow, inp.n))} lượt xem có lúc bấm xong phải chờ hơn nửa giây.`, fix: 'Đổi trạng thái nút ngay khi bấm rồi mới tính toán; chia bảng dài thành từng trang.' }, 'inp')
    if (sum(p.slow) >= 5) add('slow', p.page, sum(p.slow), 1, { title: `Bấm liên kết ở ${here} phải chờ lâu`, proof: `${nf(sum(p.slow))} lần bấm liên kết mà hơn một giây sau mới có gì đổi. Nhiều nhất: ${mostly(p.slow)}.`, fix: 'Hiện vạch đang tải ngay khi bấm và tải trước trang kế tiếp cho các lối đi chính.' }, 'link')
    if (p.page === NOT_FOUND) add('missing', p.page, p.views, 2, { title: 'Mở phải trang không tồn tại', proof: `${nf(p.views)} lượt mở địa chỉ không có thật. Thường tới từ: ${pages.filter((x) => x.next.some((y) => y.name === NOT_FOUND)).slice(0, 3).map((x) => lower(x.name)).join(', ') || 'liên kết bên ngoài'}.`, fix: 'Sửa liên kết hỏng ở các trang kể trên, chuyển hướng địa chỉ cũ, và cho ô tìm kiếm ngay trên trang báo không tìm thấy.' })
    else if (!ENDS.has(p.page) && p.exitRate >= Math.max(0.45, usual * 1.15)) add('exit', p.page, Math.round(p.exits - p.views * usual) || 1, 2, exitKnot(p, usual))
  }
  knots.sort((a, b) => b.score - a.score)

  return {
    visits, views, perVisit: visits ? views / visits : 0, bounce: visits ? 1 - share(all('stay'), visits) : 0, trouble: share(all('trouble'), visits),
    sources: ranked(sources), posts: ranked(posts), joins: all('join'), pages, goals, knots,
  }
}

/** growth_stats() trong cơ sở dữ liệu. back: ở mỗi mốc tuần, trong số tài khoản đã đủ tuổi có bao nhiêu còn quay lại từ mốc đó trở đi */
export type Growth = {
  accounts: number; active: number; news: number; shares: number
  back: { week: number; of: number; back: number }[]
  /** tài khoản tạo trong từng tuần; null là tuần đó chưa đủ thời gian để tính */
  cohorts: { week: string; joined: number; back: (number | null)[] }[]
}

/** Loại nút thắt gọi bằng chữ, dùng cho nhãn và bộ lọc */
export const KNOT_LABEL: Record<KnotKind, string> = {
  goal: 'Bỏ dở việc', exit: 'Rời trang', off: 'Nút khoá', dead: 'Bấm không ăn', rage: 'Bấm dồn', form: 'Biểu mẫu', error: 'Báo lỗi', wall: 'Đăng nhập',
  back: 'Mở nhầm', slow: 'Chậm', empty: 'Không kết quả', zoom: 'Khó đọc', missing: 'Hỏng liên kết',
}

/** Trang nào trong web đưa khách sang một trang khác: số lượt sang và số lượt xem của trang đó, nhiều nhất trước */
export function feeders(raw: UxData, target: string): { page: string; name: string; n: number; views: number }[] {
  const sum = new Map<string, { n: number; views: number }>()
  for (const [page, , metric, detail, n] of raw.rows) {
    if (metric !== 'view' && !(metric === 'next' && detail === target)) continue
    const x = sum.get(page) ?? { n: 0, views: 0 }
    sum.set(page, metric === 'view' ? { ...x, views: x.views + n } : { ...x, n: x.n + n })
  }
  return [...sum].filter(([, x]) => x.n > 0).map(([page, x]) => ({ page, name: pageName(page), ...x })).sort((a, b) => b.n - a.n)
}
