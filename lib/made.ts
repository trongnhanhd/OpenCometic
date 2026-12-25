/** Đặt làm: OpenCosmetic làm sẵn một công thức cho khách. Giá tính ở CSDL (create_made_order), các hàm dưới chỉ để hiện trước cho khách xem. */
import { shipFee, type KitOrder, type KitSums } from './kit-orders.ts'

/** Công thức cần làm: đã lưu trên web, mẫu công thức, hoặc công thức đang thử ở Phòng pha chế */
export type MadeSource = { recipeId: string } | { template: string } | { formula: { id: string; pct: number }[]; type: 'leave_on' | 'rinse_off' }

/** Kết quả của hàm made_quote() trong CSDL */
export type MadeQuote = {
  title: string
  difficulty: string
  /** giá 50 g đầu, và mỗi 50 g thêm */
  base_vnd: number
  step_vnd: number
  allergens: string[]
  /** lý do chưa nhận làm công thức này */
  blocker: string | null
  open: boolean
  allow_cod: boolean
  lead_days: number
  max_gram: number
  /** nơi làm và số giấy chứng nhận */
  producer: string | null
  ship_fee_vnd: number
  free_ship_from_vnd: number | null
  vietqr_ship_discount_vnd: number
}

export const MADE_STEP_G = 50
export const MADE_MAX_QTY = 20
export const madePrice = (p: { base_vnd: number; step_vnd: number }, grams: number) => p.base_vnd + (grams / MADE_STEP_G - 1) * p.step_vnd
/** Các cỡ khách chọn được; cỡ lớn nhất do quản trị viên đặt */
export const madeSizes = (max: number) => [...new Set([...[50, 100, 200, 300, 500].filter((g) => g < max), max])]
/** Làm tròn một cỡ mẻ bất kỳ lên cỡ gần nhất đặt làm được */
export const nearestSize = (grams: number, max: number) => madeSizes(max).find((g) => g >= grams) ?? max
export function madeTotals(q: MadeQuote, grams: number, quantity: number, pay: KitOrder['payment_method']): KitSums {
  const goods = madePrice(q, grams) * quantity
  const ship = shipFee(goods, pay, q.ship_fee_vnd, q)
  return { goods, ship, total: goods + ship }
}
/** Độ khó ghi ở mẫu công thức thành mã độ khó của công thức */
export const LEVEL_KEY: Record<string, string> = { 'Dễ': 'beginner', 'Trung bình': 'intermediate', 'Nâng cao': 'advanced' }

export type MadeLine = { position: number; name_vi: string; inci_name: string | null; percentage: number }
/** Số gam cần cân cho cả đơn */
export const madeGrams = (pct: number, o: Pick<KitOrder, 'batch_size_gram' | 'quantity'>) => (pct * Number(o.batch_size_gram) * o.quantity) / 100
