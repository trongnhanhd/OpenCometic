/**
 * Phễu đăng ký ở /dat-cong-thuc-mien-phi: nhóm khách, câu hỏi, công thức đưa ra và mọi lời mời, đọc từ một nơi.
 * Khách chọn nhu cầu, trả lời hai ba câu, điền email là thấy ngay một công thức mở; xác nhận email thì công thức được giữ trong tài khoản.
 *
 * Chữ ở đây hiện trên trang chạy quảng cáo nên không dùng từ ngữ y tế, không hứa thiết kế riêng, mẫu thử hay giấy công bố.
 * File này không import gì: trình duyệt tải cùng biểu mẫu nên phải nhẹ, và kiểm thử chạy thẳng bằng Node (scripts/check-campaign.mts).
 * Phần đọc dữ liệu ở máy chủ: lib/campaign-load.ts
 */

export const CAMPAIGN_PATH = '/dat-cong-thuc-mien-phi'

export type Segment = 'personal_user' | 'learner' | 'spa_brand'
export type Option = { code: string; label: string; hint?: string }
export type Question = { key: string; label: string; options: Option[] }
export type SegmentInfo = {
  /** mã ngắn trên địa chỉ quảng cáo: ?nhom=da mở thẳng câu hỏi của nhóm này */
  link: string
  label: string
  hint: string
  icon: 'face' | 'menu_book' | 'storefront'
  /** tên trang khi liên kết đã ghi rõ nhóm, để khớp với lời trong video */
  title: string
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
      { key: 'da', label: 'Da bạn thuộc loại nào?', options: [
        { code: 'oily', label: 'Da dầu', hint: 'Bóng cả mặt sau vài giờ' }, { code: 'dry', label: 'Da khô', hint: 'Căng, dễ bong' }, { code: 'combination', label: 'Da hỗn hợp', hint: 'Trán, mũi bóng, má khô' },
        { code: 'normal', label: 'Da thường', hint: 'Ít khi khô hay bóng' }, { code: 'sensitive', label: 'Da nhạy cảm', hint: 'Dễ đỏ khi đổi sản phẩm' }, { code: 'chua-ro', label: 'Chưa rõ' },
      ] },
      { key: 'sp', label: 'Bạn muốn xem công thức món nào?', options: PRODUCTS },
      { key: 'mua', label: 'Bạn mua mỹ phẩm bao lâu một lần?', options: [{ code: 'thang', label: 'Mỗi tháng' }, { code: 'quy', label: 'Vài tháng một lần' }, { code: 'it', label: 'Ít khi' }] },
    ],
  },
  learner: {
    link: 'hoc', icon: 'menu_book', label: 'Tôi muốn học pha mỹ phẩm', hint: 'Tự tay làm món đầu tiên hoặc nâng tay nghề',
    title: 'Tự pha món mỹ phẩm đầu tiên, có sẵn số gam từng chất',
    questions: [
      { key: 'muc', label: 'Bạn đã tự pha bao giờ chưa?', options: [{ code: 'moi', label: 'Chưa bao giờ' }, { code: 'vai-me', label: 'Đã làm vài mẻ' }, { code: 'quen', label: 'Làm thường xuyên' }] },
      { key: 'sp', label: 'Bạn muốn làm món nào trước?', options: [
        { code: 'son', label: 'Son dưỡng', hint: 'Dễ nhất, chỉ đun chảy và rót' }, { code: 'serum', label: 'Gel hoặc serum', hint: 'Khuấy nguội, không đun' }, { code: 'kem', label: 'Kem dưỡng', hint: 'Cần đun và đo nhiệt độ' }, { code: 'toc', label: 'Dầu gội' },
      ] },
    ],
  },
  spa_brand: {
    link: 'spa', icon: 'storefront', label: 'Tôi có Spa hoặc thương hiệu riêng', hint: 'Cần công thức nền cho dòng sản phẩm của mình',
    title: 'Công thức nền cho dòng sản phẩm riêng của bạn',
    questions: [
      { key: 'sp', label: 'Bạn định làm dòng nào trước?', options: [{ code: 'kem', label: 'Kem dưỡng' }, { code: 'serum', label: 'Serum' }, { code: 'lam-sach', label: 'Sữa rửa mặt' }, { code: 'toc', label: 'Dầu gội' }, { code: 'co-the', label: 'Sữa tắm' }] },
      { key: 'luong', label: 'Sản lượng dự kiến mỗi tháng?', options: [{ code: 'nho', label: 'Dưới 5 kg' }, { code: 'vua', label: '5 đến 20 kg' }, { code: 'lon', label: 'Trên 20 kg' }, { code: 'chua-ro', label: 'Chưa rõ' }] },
      { key: 'dkkd', label: 'Bạn đã có đăng ký kinh doanh chưa?', options: [{ code: 'co', label: 'Đã có' }, { code: 'dang', label: 'Đang làm' }, { code: 'chua', label: 'Chưa có' }] },
    ],
  },
}
export const SEGMENT_KEYS = Object.keys(SEGMENTS) as Segment[]
export const isSegment = (v: unknown): v is Segment => typeof v === 'string' && Object.hasOwn(SEGMENTS, v)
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
/** Câu trả lời thành chữ, cho trang quản trị */
export const answerLabels = (segment: Segment, answers: Answers) =>
  SEGMENTS[segment].questions.flatMap((q) => { const o = q.options.find((x) => x.code === answers[q.key]); return o ? [`${q.label.replace(/\?$/, '')}: ${o.label}`] : [] })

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
export function pickSlug(segment: Segment, answers: Answers): string {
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
} as const

export type LeadInput = { segment: Segment; answers: Answers; name: string; email: string; phone: string | null; contactOk: boolean; wording: string; channel: string }
export type LeadError = { field: string; error: string }

/** Số di động Việt Nam viết kiểu nào cũng về dạng 0912345678; sai thì null */
export function cleanPhone(v: unknown): string | null {
  const d = String(v ?? '').replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0')
  return /^0\d{9}$/.test(d) ? d : null
}
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
export const isEmail = (v: string) => v.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)

/** Đuôi email hay gõ nhầm trên điện thoại: mã xác nhận gửi tới địa chỉ sai thì mất khách, nên hỏi lại trước khi gửi */
const TYPOS: [RegExp, string][] = [
  [/^(gmai|gmial|gmal|gamil|gnail|gmaill|gmil|gmsil|hmail)\.com(\.vn)?$|^gmail\.(con|cmo|co|cm|vom|om|comm|com\.vn|vn)$|^gmailcom$|^gmail$/, 'gmail.com'],
  [/^(yaho|yahooo|yhaoo|yahho)\.com$|^yahoo\.(con|co|cm)$/, 'yahoo.com'], [/^(iclod|icoud|icloud)\.(con|co|cm)$|^(iclod|icoud)\.com$/, 'icloud.com'], [/^(hotmai|hotmial|hotmal)\.com$|^hotmail\.(con|co|cm)$/, 'hotmail.com'],
]
export function emailHint(v: string): string | null {
  const [name, host, ...rest] = v.trim().toLowerCase().split('@')
  const right = name && host && !rest.length ? TYPOS.find(([re]) => re.test(host))?.[1] : null
  return right ? `${name}@${right}` : null
}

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
  if (r.segment === 'spa_brand' && !clean) return { field: 'phone', error: 'Hãy điền số Zalo để chúng tôi nhắn lại cho bạn.' }
  if (r.save !== true) return { field: 'save', error: 'Hãy đồng ý lưu thông tin để nhận công thức.' }
  const contactOk = r.contact === true
  if (clean && !contactOk) return { field: 'contact', error: r.segment === 'spa_brand' ? 'Hãy đồng ý được nhắn Zalo để chúng tôi trả lời bạn.' : 'Hãy đồng ý được nhắn Zalo, hoặc bỏ trống số Zalo.' }
  return {
    segment: r.segment, answers, name, email, phone: clean, contactOk,
    wording: contactOk ? `${CONSENT.save} ${CONSENT.contact}` : CONSENT.save, channel: text(r.channel, 80) || 'Vào thẳng',
  }
}
export const isLeadError = (x: LeadInput | LeadError): x is LeadError => 'error' in x

/** Mã trong thư dài 6 tới 10 chữ số tuỳ cài đặt của Supabase; người dùng hay dán kèm dấu cách */
export const cleanCode = (v: unknown): string | null => {
  const d = String(v ?? '').replace(/\D/g, '')
  return /^\d{6,10}$/.test(d) ? d : null
}

// ---- Bước tiếp theo sau khi nhận công thức: việc miễn phí làm được ngay, rồi gói Pro theo năm
export type NextStep = { free: { href: string; label: string; text: string }; pro: { title: string; points: string[] } }
/** caps: các con số của gói Pro (lib/plans.ts), truyền vào để file này không giữ bản chép tay */
export const nextStep = (segment: Segment, caps: { labels: number; pif: number; recipes: number }): NextStep => ({
  personal_user: {
    free: { href: '/giai-ma-nhan', label: 'Phân tích một nhãn', text: 'Dán bảng thành phần của món bạn đang dùng để biết chất nào cần chú ý.' },
    pro: { title: 'Biết rõ mọi món trên kệ của bạn', points: [`${caps.labels} lượt phân tích nhãn mỗi ngày, so sánh hai nhãn cạnh nhau`, 'Tìm chất nghi không hợp từ những món từng làm da khó chịu', `Xem đủ ${caps.recipes} Công thức Pro`] },
  },
  learner: {
    free: { href: '/khoa-hoc', label: 'Vào khoá học miễn phí', text: 'Học từng bước, từ dụng cụ tới mẻ đầu tiên.' },
    pro: { title: 'Pha chắc tay hơn trong 12 tháng', points: [`${caps.recipes} Công thức Pro, có % và cách làm`, 'Tối ưu công thức bằng một chạm', 'So sánh từng phiên bản và phiếu pha chế đầy đủ'] },
  },
  spa_brand: {
    free: { href: '/lab', label: 'Mở phòng pha chế', text: 'Đổi tỷ lệ, xem giá vốn mỗi mẻ trước khi pha thử.' },
    pro: { title: 'Chuẩn bị dòng sản phẩm riêng', points: ['Được đặt thiết kế công thức riêng, báo giá trước khi trả tiền', 'Kiểm tra pháp lý từng công thức ở 6 khu vực', `Lập ${caps.pif} bản nháp hồ sơ sản phẩm (PIF)`] },
  },
})[segment]

// ---- Lời mở đầu theo nơi khách vừa rời đi. Tên kênh khớp với lib/ux-events.ts.
export type Arrival = { lead: string; /** mở sẵn công thức ví dụ cho người muốn đọc kỹ trước */ sample?: true; /** đưa nút Zalo lên trước biểu mẫu */ zalo?: true }
const LEAD = 'Trả lời vài câu, xem ngay một công thức có đủ tỷ lệ, số gam và cách làm.'
const ARRIVALS: Record<string, Arrival> = {
  TikTok: { lead: 'Xem ngay trong TikTok, không cần tải ứng dụng: đủ tỷ lệ, số gam và cách làm.' },
  YouTube: { lead: 'Công thức có đủ tỷ lệ, số gam và cách làm, để bạn làm theo ngay sau video.' },
  Zalo: { lead: `${LEAD} Ngại điền thì nhắn Zalo cho chúng tôi.`, zalo: true },
  'Trợ lý AI': { lead: 'Công thức mở, ghi rõ tỷ lệ, pH và từng bước. Bạn xem trước một công thức mẫu ở bên dưới rồi hãy điền.', sample: true },
}
/** source: kết quả của sourceOf, có thể kèm mã bài đăng */
export function arrivalOf(source: string): Arrival {
  const channel = source.split(' · ')[0]
  return Object.hasOwn(ARRIVALS, channel) ? ARRIVALS[channel] : { lead: LEAD }
}

export const FAQ: [string, string][] = [
  ['Có mất tiền không?', 'Không. Công thức này miễn phí và bạn không cần nhập thẻ. Trang có gói Pro trả phí cho người muốn dùng nhiều công cụ hơn.'],
  ['Công thức đã được pha thử chưa?', 'Chưa. Đây là bản trên giấy, đã đối chiếu tỷ lệ và giới hạn pháp lý, chưa qua kiểm nghiệm. Hãy làm mẻ nhỏ và thử ở mặt trong cánh tay 48 giờ trước khi dùng.'],
  ['Tôi có bán sản phẩm làm theo công thức này được không?', 'Chưa được. Muốn bán, bạn cần pha thử, kiểm nghiệm, sản xuất ở nơi đủ điều kiện và có số tiếp nhận phiếu công bố.'],
  ['Email và số Zalo của tôi dùng để làm gì?', 'Email để gửi mã xác nhận và giữ công thức trong tài khoản. Số Zalo chỉ dùng để nhắn tư vấn khi bạn đồng ý. Chúng tôi không bán và không hiện công khai.'],
]

// ---- Đo quảng cáo TikTok
/** Mã sự kiện giống nhau ở trình duyệt và máy chủ, để TikTok chỉ tính một lần */
export const eventId = (leadId: string, step: 'form' | 'join') => `${leadId}-${step}`
export const TIKTOK_EVENT = { form: 'SubmitForm', join: 'CompleteRegistration' } as const
/** Zalo: dán liên kết zalo.me hay số điện thoại đều được, chỉ giữ chữ số */
export const cleanZalo = (v: unknown): string | null => {
  const d = String(v ?? '').replace(/^https?:\/\/(www\.)?zalo\.me\//i, '').replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0')
  return /^\d{8,20}$/.test(d) ? d : null
}
export const zaloHref = (zalo: string) => `https://zalo.me/${zalo}`
