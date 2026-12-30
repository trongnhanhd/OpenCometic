/**
 * Bàn làm việc (/workspace): khách gửi yêu cầu công thức, chuyên gia đã được xác nhận gửi đề xuất rồi bàn giao công thức.
 * Dữ liệu đọc một lượt bằng hàm workspace() trong cơ sở dữ liệu; hàm đó quyết định ai thấy gì (migration 20270221000000_workspace.sql).
 */
import { SEGMENTS, cleanAnswers, cleanPhone, optionLabel, type Answers, type Client } from './campaign.ts'

export type MakerCard = { name: string; field: string; years: string; standard: string; intro: string }
export type Delivery = { title: string; /** tên chuyên gia lúc bàn giao */ by: string; type: 'leave_on' | 'rinse_off'; items: { id: string; name: string; pct: number; phase: string }[]; steps: string[] }
export type Proposal = {
  id: string; message: string; price_vnd: number | null; days: number | null; status: 'sent' | 'accepted' | 'declined'; created_at: string
  delivery: Delivery | null; delivered_at: string | null
  /** trống: chuyên gia đã xoá tài khoản. phone chỉ có ở đề xuất đã chọn */
  maker: (MakerCard & { link: string | null; phone: string | null }) | null
}
type Ask = { segment: Client; answers: Answers; note: string; created_at: string }
export type Order = Ask & { id: string; status: 'pending_match' | 'matched' | 'closed'; proposals: Proposal[] }
export type MakerProfile = MakerCard & { link: string | null; phone: string; status: 'pending' | 'approved' | 'declined' | 'paused'; reply: string | null }
export type BoardItem = Ask & { id: string; formula: string | null; proposals: number }
export type SentItem = Ask & {
  id: string; formula: string | null; order_id: string; message: string; price_vnd: number | null; days: number | null; status: Proposal['status']; order_status: Order['status']
  delivered: string | null; delivered_at: string | null
  /** chỉ có khi khách đã chọn đề xuất này */
  client: { name: string; email: string; phone: string | null } | null
}
export type Workspace = { orders: Order[]; maker: MakerProfile | null; board: BoardItem[]; sent: SentItem[]; makers: MakerCard[] }

/** Tên ngắn của nhóm khách, để chuyên gia lướt danh sách */
export const CLIENT_TAG: Record<Client, string> = { spa_brand: 'Spa, thương hiệu', learner: 'Người học', personal_user: 'Cá nhân' }
/** Lời đầu trang và lời gợi ý trong ô mô tả của từng nhóm */
export const CLIENT_DESK: Record<Client, { lead: string; hint: string }> = {
  spa_brand: { lead: 'Gửi nhu cầu của Spa hoặc thương hiệu, xem đề xuất của chuyên gia và xưởng đã được trang xác nhận.', hint: 'Ví dụ: kem dưỡng ẩm bán tại Spa, hũ 50 g, chất kem nhẹ, không hương liệu, cần báo giá gia công 200 hũ đầu tiên.' },
  learner: { lead: 'Công thức để thực hành, bộ dụng cụ cần có, và chuyên gia góp ý khi bạn cần.', hint: 'Ví dụ: em đã làm hai mẻ kem, kem hay tách lớp sau một tuần, muốn một công thức dễ hơn và được chỉ chỗ sai.' },
  personal_user: { lead: 'Công thức của bạn, việc nên làm tiếp, và chuyên gia làm bản riêng khi bạn cần.', hint: 'Ví dụ: da tôi hay khô vào mùa lạnh, muốn kem dưỡng không mùi, dùng nguyên liệu dễ mua ở TP.HCM.' },
}
export const NOTE = { min: 20, max: 800 }
export const MESSAGE = { min: 20, max: 1500 }

/** "Chăm sóc da mặt, 2 đến 5 năm, Phòng Lab R&D" */
export const makerLine = (m: Pick<MakerCard, 'field' | 'years' | 'standard'>) => [optionLabel('maker', 'linh', m.field), optionLabel('maker', 'nam', m.years).toLowerCase(), optionLabel('maker', 'chuan', m.standard)].join(', ')
/** Câu trả lời ở phễu thành các ô của hồ sơ, để chuyên gia không phải chọn lại */
export const makerFromAnswers = (a: Answers) => ({ field: a.linh ?? '', years: a.nam ?? '', standard: a.chuan ?? '' })
export const MAKER_FIELDS = SEGMENTS.maker.questions.map((q) => ({ ...q, name: ({ linh: 'field', nam: 'years', chuan: 'standard' } as Record<string, string>)[q.key] }))

export type MakerInput = { name: string; field: string; years: string; standard: string; intro: string; link: string; phone: string }
/** Kiểm hồ sơ trước khi ghi; sai thì trả về câu báo lỗi */
export function cleanMaker(raw: Record<string, string>): MakerInput | string {
  const { answers, missing } = cleanAnswers('maker', { linh: raw.field, nam: raw.years, chuan: raw.standard })
  const name = (raw.name ?? '').replace(/\s+/g, ' ').trim(), intro = (raw.intro ?? '').trim(), link = (raw.link ?? '').trim(), phone = cleanPhone(raw.phone)
  if (name.length < 2 || name.length > 80) return 'Tên từ 2 đến 80 ký tự'
  if (missing) return 'Hãy chọn đủ lĩnh vực, kinh nghiệm và nơi làm việc'
  if (intro.length < 20 || intro.length > 600) return 'Giới thiệu từ 20 đến 600 ký tự'
  if (link && (!/^https?:\/\/\S+$/.test(link) || link.length > 300)) return 'Liên kết phải bắt đầu bằng https://'
  if (!phone) return 'Số Zalo gồm 10 chữ số, ví dụ 0912 345 678'
  return { name, ...makerFromAnswers(answers), intro, link, phone }
}

/** Mở công thức được bàn giao ở phòng pha chế; có nguyên liệu tự thêm thì phòng pha chế không đọc được nên không có liên kết */
export function deliveryLab(d: Delivery): string | null {
  if (!d.items.length || d.items.some((i) => !/^ing_[a-z0-9_]+$/.test(i.id))) return null
  // Một chất có thể nằm ở hai pha
  const sum = new Map<string, number>()
  for (const i of d.items) sum.set(i.id, (sum.get(i.id) ?? 0) + Number(i.pct))
  return `/lab?${new URLSearchParams({ f: [...sum].map(([id, pct]) => `${id.slice(4)}:${Math.round(pct * 1000) / 1000}`).join(','), pt: d.type })}`
}
export const phasesOf = (d: Delivery) => {
  const m = new Map<string, Delivery['items']>()
  for (const i of d.items) m.set(i.phase, [...(m.get(i.phase) ?? []), i])
  return [...m]
}
