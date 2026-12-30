/**
 * Phễu đăng ký ở /dat-cong-thuc-mien-phi: nhóm khách, câu hỏi, công thức đưa ra và mọi lời mời, đọc từ một nơi.
 * Khách chọn nhu cầu, trả lời hai ba câu, xác nhận email rồi nhận một công thức mở. Chuyên gia, xưởng đi cùng đường nhưng nhận hồ sơ ở bàn làm việc (/workspace) thay cho công thức.
 *
 * Chữ ở đây hiện trên trang chạy quảng cáo nên không dùng từ ngữ y tế, không hứa thiết kế riêng, mẫu thử hay giấy công bố.
 * File này không import gì: trình duyệt tải cùng biểu mẫu nên phải nhẹ, và kiểm thử chạy thẳng bằng Node (scripts/check-campaign.mts).
 * Phần đọc dữ liệu ở máy chủ: lib/campaign-load.ts
 */

export const CAMPAIGN_PATH = '/dat-cong-thuc-mien-phi'
/** Liên kết trong trang: mở thẳng câu hỏi của một nhóm, answers là câu đã trả lời sẵn nên không hỏi lại */
export const campaignHref = (segment: Segment, answers: Record<string, string> = {}) => `${CAMPAIGN_PATH}?${new URLSearchParams({ nhom: SEGMENTS[segment].link, ...answers })}`

/** Khách nhận công thức */
export type Client = 'personal_user' | 'learner' | 'spa_brand'
export type Segment = Client | 'maker'
/** Bàn làm việc sau khi đăng ký; phần của chuyên gia mở bằng ?vai=chuyen-gia */
export const WORKSPACE_PATH = '/workspace'
export const MAKER_DESK = `${WORKSPACE_PATH}?vai=chuyen-gia`
export type Option = { code: string; label: string; hint?: string }
export type Question = { key: string; label: string; /** tên ngắn khi hiện lại câu trả lời */ short: string; options: Option[] }
export type SegmentInfo = {
  /** mã ngắn trên địa chỉ quảng cáo: ?nhom=da mở thẳng câu hỏi của nhóm này */
  link: string
  label: string
  hint: string
  icon: 'face' | 'menu_book' | 'storefront' | 'biotech'
  /** tên trang khi liên kết đã ghi rõ nhóm, để khớp với lời trong video */
  title: string
  /** câu dưới tên trang, khi lời chung theo kênh không hợp với nhóm này */
  lead?: string
  questions: Question[]
}

const PRODUCTS: Option[] = [
  { code: 'kem', label: 'Kem dưỡng mặt' }, { code: 'serum', label: 'Serum' }, { code: 'lam-sach', label: 'Sữa rửa mặt' },
  { code: 'son', label: 'Son dưỡng' }, { code: 'toc', label: 'Dầu gội' }, { code: 'tay', label: 'Kem tay' },
]

export const SEGMENTS: Record<Segment, SegmentInfo> = {
  personal_user: {
    link: 'da', icon: 'face', label: 'Tôi hay mua mỹ phẩm', hint: 'Muốn món hợp với da và biết rõ bên trong có gì',
    title: 'Công thức hợp với da bạn, ghi rõ từng chất bên trong',
    questions: [
      { key: 'da', label: 'Da bạn thuộc loại nào?', short: 'Loại da', options: [
        { code: 'oily', label: 'Da dầu', hint: 'Bóng cả mặt sau vài giờ' }, { code: 'dry', label: 'Da khô', hint: 'Căng, dễ bong' }, { code: 'combination', label: 'Da hỗn hợp', hint: 'Trán, mũi bóng, má khô' },
        { code: 'normal', label: 'Da thường', hint: 'Ít khi khô hay bóng' }, { code: 'sensitive', label: 'Da nhạy cảm', hint: 'Dễ đỏ khi đổi sản phẩm' }, { code: 'chua-ro', label: 'Chưa rõ' },
      ] },
      { key: 'sp', label: 'Bạn muốn xem công thức món nào?', short: 'Món', options: PRODUCTS },
      { key: 'mua', label: 'Bạn mua mỹ phẩm bao lâu một lần?', short: 'Mua mỹ phẩm', options: [{ code: 'thang', label: 'Mỗi tháng' }, { code: 'quy', label: 'Vài tháng một lần' }, { code: 'it', label: 'Ít khi' }] },
    ],
  },
  learner: {
    link: 'hoc', icon: 'menu_book', label: 'Tôi muốn học pha mỹ phẩm', hint: 'Tự tay làm món đầu tiên hoặc nâng tay nghề',
    title: 'Tự pha món mỹ phẩm đầu tiên, có sẵn số gam từng chất',
    questions: [
      { key: 'muc', label: 'Bạn đã tự pha bao giờ chưa?', short: 'Đã tự pha', options: [{ code: 'moi', label: 'Chưa bao giờ' }, { code: 'vai-me', label: 'Đã làm vài mẻ' }, { code: 'quen', label: 'Làm thường xuyên' }] },
      { key: 'sp', label: 'Bạn muốn làm món nào trước?', short: 'Món muốn làm', options: [
        { code: 'son', label: 'Son dưỡng', hint: 'Dễ nhất, chỉ đun chảy và rót' }, { code: 'serum', label: 'Gel hoặc serum', hint: 'Khuấy nguội, không đun' }, { code: 'kem', label: 'Kem dưỡng', hint: 'Cần đun và đo nhiệt độ' }, { code: 'toc', label: 'Dầu gội' },
      ] },
    ],
  },
  spa_brand: {
    link: 'spa', icon: 'storefront', label: 'Tôi có Spa hoặc thương hiệu riêng', hint: 'Cần công thức nền cho dòng sản phẩm của mình',
    title: 'Công thức nền cho dòng sản phẩm riêng của bạn',
    questions: [
      { key: 'sp', label: 'Bạn định làm dòng nào trước?', short: 'Dòng sản phẩm', options: [{ code: 'kem', label: 'Kem dưỡng' }, { code: 'serum', label: 'Serum' }, { code: 'lam-sach', label: 'Sữa rửa mặt' }, { code: 'toc', label: 'Dầu gội' }, { code: 'co-the', label: 'Sữa tắm' }] },
      { key: 'von', label: 'Bạn nhắm giá vốn cốt bao nhiêu cho 1 kg?', short: 'Giá vốn cốt 1 kg', options: [{ code: 'thap', label: 'Dưới 200.000 đ' }, { code: 'vua', label: '200.000 đến 500.000 đ' }, { code: 'cao', label: 'Trên 500.000 đ' }, { code: 'chua-ro', label: 'Chưa rõ' }] },
      { key: 'luong', label: 'Sản lượng dự kiến mỗi tháng?', short: 'Sản lượng mỗi tháng', options: [{ code: 'nho', label: 'Dưới 5 kg' }, { code: 'vua', label: '5 đến 20 kg' }, { code: 'lon', label: 'Trên 20 kg' }, { code: 'chua-ro', label: 'Chưa rõ' }] },
    ],
  },
  maker: {
    link: 'chuyen-gia', icon: 'biotech', label: 'Tôi là chuyên gia hoặc xưởng', hint: 'Muốn nhận yêu cầu công thức và báo giá cho khách',
    title: 'Nhận yêu cầu công thức từ Spa, người học và người dùng', lead: 'Trả lời ba câu về nghề của bạn. Ban quản trị xem hồ sơ, xác nhận rồi bạn thấy yêu cầu của khách và gửi đề xuất.',
    questions: [
      { key: 'linh', label: 'Bạn mạnh nhất ở mảng nào?', short: 'Mảng', options: [{ code: 'da-mat', label: 'Chăm sóc da mặt' }, { code: 'toc-co-the', label: 'Tóc và cơ thể' }, { code: 'trang-diem', label: 'Trang điểm' }, { code: 'nguyen-lieu', label: 'Nguyên liệu, nền kem' }] },
      { key: 'nam', label: 'Bạn làm công thức được bao lâu?', short: 'Kinh nghiệm', options: [{ code: 'duoi-2', label: 'Dưới 2 năm' }, { code: '2-5', label: '2 đến 5 năm' }, { code: 'tren-5', label: 'Trên 5 năm' }] },
      { key: 'chuan', label: 'Nơi làm việc của bạn đạt mức nào?', short: 'Nơi làm việc', options: [
        { code: 'cgmp', label: 'Xưởng CGMP hoặc ISO 22716', hint: 'Có giấy chứng nhận còn hạn' }, { code: 'lab', label: 'Phòng Lab R&D', hint: 'Có dụng cụ đo và lưu mẫu, chưa có giấy chứng nhận' }, { code: 'doc-lap', label: 'Làm độc lập', hint: 'Tư vấn, giảng dạy hoặc soạn công thức' },
      ] },
    ],
  },
}
export const SEGMENT_KEYS = Object.keys(SEGMENTS) as Segment[]
export const isSegment = (v: unknown): v is Segment => typeof v === 'string' && Object.hasOwn(SEGMENTS, v)
export const isClient = (v: unknown): v is Client => isSegment(v) && v !== 'maker'
/** Nhóm cần nhắn lại nên phải có số Zalo */
export const needsPhone = (s: Segment) => s === 'spa_brand' || s === 'maker'
/** Nhóm và món ghi sẵn trên địa chỉ quảng cáo */
export const segmentFromLink = (v: unknown): Segment | null => SEGMENT_KEYS.find((k) => SEGMENTS[k].link === v) ?? null

export type Answers = Record<string, string>
/** Chỉ giữ câu hỏi và đáp án có thật; thiếu câu nào thì trả về khoá của câu đó */
export function cleanAnswers(segment: Segment, raw: unknown): { answers: Answers; missing: string | null } {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const answers: Answers = {}
  let missing: string | null = null
  for (const q of SEGMENTS[segment].questions) {
    const v = Object.hasOwn(from, q.key) ? from[q.key] : null
    if (q.options.some((o) => o.code === v)) answers[q.key] = v as string
    else missing ??= q.key
  }
  return { answers, missing }
}
/** Chữ của một đáp án, ví dụ optionLabel('maker', 'nam', '2-5') */
export const optionLabel = (segment: Segment, key: string, code: string) => SEGMENTS[segment].questions.find((q) => q.key === key)?.options.find((o) => o.code === code)?.label ?? code
/** Câu trả lời thành chữ, cho trang quản trị và bàn làm việc */
export const answerLabels = (segment: Segment, answers: Answers) =>
  SEGMENTS[segment].questions.flatMap((q) => { const o = q.options.find((x) => x.code === answers[q.key]); return o ? [`${q.short}: ${o.label}`] : [] })

/**
 * Công thức đưa cho khách, đều là bản mở trong thư viện Công thức dịu nhẹ nên ai cũng xem lại được.
 * Với da mặt, mỗi loại da nhận bản có điểm hợp da cao theo cách chấm của trang (lib/live-skin-match.ts), chấm ngày 30/12/2026:
 * kem 83 đến 90, serum 73 đến 84. Bản mới làm được cho người mới đứng trước bản nhỉnh hơn vài điểm mà khó hơn.
 */
const FACE: Record<'kem' | 'serum', Record<string, string>> = {
  kem: { oily: 'kem-mong-cho-da-bong-dau' },
  serum: { oily: 'serum-b3-cho-da-dau-vet-tham', dry: 'serum-cap-am-bot-dinh', combination: 'gel-kem-b3', sensitive: 'gel-rau-ma-nhe' },
}
const LEARN: Record<'kem' | 'serum', Record<string, string>> = {
  kem: { quen: 'kem-phuc-hoi-ban-mong' },
  serum: { moi: 'gel-duong-am-khong-dau', 'vai-me': 'serum-cap-am-bot-dinh', quen: 'serum-vitamin-c-dang-diu' },
}
const ANY: Record<string, string> = {
  kem: 'kem-duong-am-mong-nhe', serum: 'serum-b5-5-phan-tram', 'lam-sach': 'sua-rua-mat-gel-diu', son: 'son-duong-khong-bo-ca-cao',
  toc: 'dau-goi-diu-khong-lua-mi', tay: 'kem-tay-cho-nguoi-rua-tay-nhieu', 'co-the': 'sua-tam-diu-la-hong',
}
export function pickSlug(segment: Client, answers: Answers): string {
  const sp = answers.sp ?? 'kem'
  const by = sp === 'kem' || sp === 'serum' ? (segment === 'personal_user' ? FACE[sp][answers.da] : segment === 'learner' ? LEARN[sp][answers.muc] : undefined) : undefined
  return by ?? ANY[sp] ?? ANY.kem
}
/** Mọi công thức phễu có thể đưa ra */
export const GIFT_SLUGS = [...new Set([...Object.values(ANY), ...Object.values(FACE).flatMap(Object.values), ...Object.values(LEARN).flatMap(Object.values)])] as string[]
/** Thứ khách thấy trước khi điền email; scores: điểm hợp da theo từng loại da, trống với son và tóc */
export type FormulaCard = { name: string; summary: string; count: number; batch: number; level: string; heat: boolean; scores: Record<string, number> }
/** Công thức làm ví dụ ngay trên trang, cho người muốn xem trước khi điền */
export const SAMPLE_SLUG = 'gel-duong-am-khong-dau'

// ---- Lời đồng ý. Mỗi mục đích một câu riêng, không chọn sẵn; câu khách đã chọn được lưu nguyên văn.
export const CONSENT = {
  save: 'Tôi đồng ý để OpenCosmetic lưu tên, email và câu trả lời để đưa công thức và giữ công thức trong tài khoản của tôi.',
  contact: 'Tôi đồng ý để OpenCosmetic nhắn Zalo hoặc email tư vấn về công thức và các gói.',
  makerSave: 'Tôi đồng ý để OpenCosmetic lưu tên, email, số Zalo và câu trả lời để xét hồ sơ và giữ trong tài khoản của tôi.',
  makerContact: 'Tôi đồng ý để OpenCosmetic nhắn Zalo hoặc email về hồ sơ và yêu cầu của khách.',
} as const
export const consentOf = (s: Segment) => (s === 'maker' ? { save: CONSENT.makerSave, contact: CONSENT.makerContact } : { save: CONSENT.save, contact: CONSENT.contact })

export type LeadInput = { segment: Segment; answers: Answers; name: string; email: string; phone: string | null; contactOk: boolean; wording: string; channel: string }
export type LeadError = { field: string; error: string }

/** Số di động Việt Nam viết kiểu nào cũng về dạng 0912345678; sai thì null */
export function cleanPhone(v: unknown): string | null {
  const d = String(v ?? '').replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0')
  return /^0\d{9}$/.test(d) ? d : null
}
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
export const isEmail = (v: string) => v.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)

/** Kiểm biểu mẫu ở máy chủ. Thông tin sai trả về ô cần sửa và câu báo lỗi. */
export function cleanLead(raw: unknown): LeadInput | LeadError {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  if (!isSegment(r.segment)) return { field: 'segment', error: 'Hãy chọn nhu cầu của bạn.' }
  const { answers, missing } = cleanAnswers(r.segment, r.answers)
  if (missing) return { field: missing, error: 'Hãy trả lời câu này.' }
  const name = text(r.name, 80)
  if (!name) return { field: 'name', error: 'Hãy điền tên của bạn.' }
  const email = text(r.email, 300).toLowerCase()
  if (!isEmail(email)) return { field: 'email', error: 'Email chưa đúng, ví dụ ban@gmail.com.' }
  const phone = text(r.phone, 40)
  const clean = cleanPhone(phone)
  if (phone && !clean) return { field: 'phone', error: 'Số Zalo gồm 10 chữ số, ví dụ 0912 345 678.' }
  if (needsPhone(r.segment) && !clean) return { field: 'phone', error: 'Hãy điền số Zalo để chúng tôi nhắn lại cho bạn.' }
  if (r.save !== true) return { field: 'save', error: `Hãy đồng ý lưu thông tin để ${r.segment === 'maker' ? 'gửi đăng ký' : 'nhận công thức'}.` }
  const contactOk = r.contact === true
  if (clean && !contactOk) return { field: 'contact', error: needsPhone(r.segment) ? 'Hãy đồng ý được nhắn Zalo để chúng tôi trả lời bạn.' : 'Hãy đồng ý được nhắn Zalo, hoặc bỏ trống số Zalo.' }
  const said = consentOf(r.segment)
  return {
    segment: r.segment, answers, name, email, phone: clean, contactOk,
    wording: contactOk ? `${said.save} ${said.contact}` : said.save, channel: text(r.channel, 80) || 'Vào thẳng',
  }
}
export const isLeadError = (x: LeadInput | LeadError): x is LeadError => 'error' in x

/** Mã trong thư dài 6 tới 10 chữ số tuỳ cài đặt của Supabase; người dùng hay dán kèm dấu cách */
export const cleanCode = (v: unknown): string | null => {
  const d = String(v ?? '').replace(/\D/g, '')
  return /^\d{6,10}$/.test(d) ? d : null
}

// ---- Bước tiếp theo sau khi nhận công thức: việc miễn phí làm được ngay, rồi gói Pro theo năm
export type Step = { href: string; label: string; text: string }
export type NextStep = { free: Step; /** việc kế tiếp, hiện ở bàn làm việc */ more: Step; pro: { title: string; points: string[] } }
/** caps: các con số của gói Pro (lib/plans.ts), truyền vào để file này không giữ bản chép tay */
export const nextStep = (segment: Client, caps: { labels: number; pif: number; recipes: number }): NextStep => ({
  personal_user: {
    free: { href: '/giai-ma-nhan', label: 'Phân tích một nhãn', text: 'Dán bảng thành phần của món bạn đang dùng để biết chất nào cần chú ý.' },
    more: { href: '/community', label: 'Hỏi người đã tự pha', text: 'Xem cách người khác mua nguyên liệu và làm mẻ đầu ở diễn đàn.' },
    pro: { title: 'Biết rõ mọi món trên kệ của bạn', points: [`${caps.labels} lượt phân tích nhãn mỗi ngày, so sánh hai nhãn cạnh nhau`, 'Tìm chất nghi không hợp từ những món từng làm da khó chịu', `Xem đủ ${caps.recipes} Công thức Pro`] },
  },
  learner: {
    free: { href: '/khoa-hoc', label: 'Vào khoá học miễn phí', text: 'Học từng bước, từ dụng cụ tới mẻ đầu tiên.' },
    more: { href: '/equipment', label: 'Xem bộ dụng cụ cơ bản', text: 'Cần mua món nào trước, dùng thay bằng gì, kèm thao tác từng món.' },
    pro: { title: 'Pha chắc tay hơn trong 12 tháng', points: [`${caps.recipes} Công thức Pro, có % và cách làm`, 'Tối ưu công thức bằng một chạm', 'So sánh từng phiên bản và phiếu pha chế đầy đủ'] },
  },
  spa_brand: {
    free: { href: '/lab', label: 'Mở phòng pha chế', text: 'Đổi tỷ lệ, xem giá vốn mỗi mẻ trước khi pha thử.' },
    more: { href: '/legal', label: 'Tra quy định pháp lý', text: 'Chất nào bị cấm hoặc bị giới hạn khi bán ở Việt Nam và nước ngoài.' },
    pro: { title: 'Chuẩn bị dòng sản phẩm riêng', points: ['Được đặt thiết kế công thức riêng, báo giá trước khi trả tiền', 'Kiểm tra pháp lý từng công thức ở 6 khu vực', `Lập ${caps.pif} bản nháp hồ sơ sản phẩm (PIF)`] },
  },
})[segment]

// ---- Lời mở đầu theo nơi khách vừa rời đi. Tên kênh khớp với lib/ux-events.ts.
export type Arrival = { lead: string; /** mở sẵn công thức ví dụ cho người muốn đọc kỹ trước */ sample?: true; /** đưa nút Zalo lên trước biểu mẫu */ zalo?: true }
const LEAD = 'Trả lời vài câu, nhận một công thức có đủ tỷ lệ, số gam và cách làm.'
const ARRIVALS: Record<string, Arrival> = {
  TikTok: { lead: 'Nhận ngay trong TikTok, không cần tải ứng dụng: đủ tỷ lệ, số gam và cách làm.' },
  YouTube: { lead: 'Công thức có đủ tỷ lệ, số gam và cách làm, để bạn làm theo ngay sau video.' },
  Zalo: { lead: `${LEAD} Ngại điền thì nhắn Zalo cho chúng tôi.`, zalo: true },
  'Trợ lý AI': { lead: 'Công thức mở, ghi rõ tỷ lệ, pH và từng bước. Bạn xem trước một công thức mẫu ở bên dưới rồi hãy điền.', sample: true },
}
/** source: kết quả của sourceOf, có thể kèm mã bài đăng */
export function arrivalOf(source: string): Arrival {
  const channel = source.split(' · ')[0]
  return Object.hasOwn(ARRIVALS, channel) ? ARRIVALS[channel] : { lead: LEAD }
}

/** Ba điều cần biết trước khi chuyên gia, xưởng đăng ký */
export const MAKER_FACTS: [string, string][] = [
  ['Xem hồ sơ trước', 'ban quản trị đối chiếu kinh nghiệm và giấy tờ rồi mới mở danh sách yêu cầu'],
  ['Khách chọn thì mới thấy liên hệ', 'trước đó bạn đọc được nhu cầu, khách đọc được đề xuất của bạn'],
  ['Không mất phí đăng ký', 'giá và cách thanh toán do bạn và khách tự thoả thuận'],
]

export const FAQ: [string, string][] = [
  ['Có mất tiền không?', 'Không. Công thức này miễn phí và bạn không cần nhập thẻ. Trang có gói Pro trả phí cho người muốn dùng nhiều công cụ hơn.'],
  ['Công thức đã được pha thử chưa?', 'Chưa. Đây là bản trên giấy, đã đối chiếu tỷ lệ và giới hạn pháp lý, chưa qua kiểm nghiệm. Hãy làm mẻ nhỏ và thử ở mặt trong cánh tay 48 giờ trước khi dùng.'],
  ['Tôi có bán sản phẩm làm theo công thức này được không?', 'Chưa được. Muốn bán, bạn cần pha thử, kiểm nghiệm, sản xuất ở nơi đủ điều kiện và có số tiếp nhận phiếu công bố.'],
  ['Tôi muốn một công thức riêng thì sao?', 'Nhận công thức miễn phí xong, bạn gửi yêu cầu ở bàn làm việc. Chuyên gia hoặc xưởng đã được trang xác nhận gửi đề xuất cho bạn xem miễn phí. Chọn chuyên gia để nhận công thức riêng là quyền lợi của gói Pro.'],
  ['Email và số Zalo của tôi dùng để làm gì?', 'Email để gửi mã đăng nhập. Nhập mã xong thì công thức mở ra và được giữ trong tài khoản của bạn. Số Zalo chỉ dùng để nhắn tư vấn khi bạn đồng ý. Chúng tôi không bán và không hiện công khai.'],
]

// ---- Đo quảng cáo TikTok
/** Mã sự kiện giống nhau ở trình duyệt và máy chủ, để TikTok chỉ tính một lần */
export const eventId = (leadId: string, step: 'form' | 'join') => `${leadId}-${step}`
export const TIKTOK_EVENT = { form: 'SubmitForm', join: 'CompleteRegistration' } as const
/** Giá trị ước tính của một lượt đăng ký, để TikTok ưu tiên tìm nhóm đáng giá hơn. Đây không phải tiền thu được; tiền thật xem ở /admin/chien-dich. */
export const LEAD_VALUE: Record<Client, number> = { spa_brand: 100_000, learner: 70_000, personal_user: 30_000 }
export type AdProps = { description: string; value?: number; currency?: 'VND' }
/** Phần kèm theo mỗi bước: vai và nhóm; giá trị chỉ tính một lần, ở bước xác nhận email */
export const adProps = (segment: Segment, step: keyof typeof TIKTOK_EVENT): AdProps =>
  segment === 'maker' ? { description: 'maker' } : { description: `client:${segment}`, ...(step === 'join' && { value: LEAD_VALUE[segment], currency: 'VND' as const }) }
/** Số Việt Nam dạng quốc tế, TikTok cần dạng này trước khi mã hoá */
export const e164 = (phone: string) => phone.replace(/^0/, '+84')
/** Zalo: dán liên kết zalo.me hay số điện thoại đều được, chỉ giữ chữ số */
export const cleanZalo = (v: unknown): string | null => {
  const d = String(v ?? '').replace(/^https?:\/\/(www\.)?zalo\.me\//i, '').replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0')
  return /^\d{8,20}$/.test(d) ? d : null
}
export const zaloHref = (zalo: string) => `https://zalo.me/${zalo}`
/** Số để đọc trên nút: trên máy tính zalo.me bắt đăng nhập, nên khách cần thấy số để tự tìm trong ứng dụng. Mã Zalo OA thì không ai tìm theo được nên để trống */
export const zaloText = (zalo: string) => (/^0\d{9}$/.test(zalo) ? ` ${zalo.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1\u00a0$2\u00a0$3')}` : '')
