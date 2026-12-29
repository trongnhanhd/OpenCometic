'use server'

import { inTime } from '@/lib/in-time'
import { KIT_BUSY, type KitOrder, type KitQuote, type KitSource } from '@/lib/kit-orders'
import { loadProvinces, myArea } from '@/lib/sharing'
import { createClient } from '@/lib/supabase/server'

export type Result<T> = { ok: true; data: T } | { ok: false; error: string }
const LOGIN = 'Phiên đăng nhập đã hết. Hãy tải lại trang và đăng nhập lại'
/** Dài hơn hạn 8 giây của CSDL một chút. Trang gửi lần lượt từng yêu cầu, nên một yêu cầu treo sẽ chặn cả các yêu cầu sau. */
const WAIT = 10_000
/** P0001 là câu báo viết sẵn trong CSDL cho người mua; các lỗi khác là lỗi kỹ thuật, không đưa nguyên văn ra trang */
const explain = (e: { code?: string; message: string }) => (e.code === 'P0001' ? e.message : e.code === '42501' || e.code?.startsWith('PGRST30') ? LOGIN : KIT_BUSY)
const inWait = <T,>(job: Promise<Result<T>>) => inTime(job, WAIT).catch((e): Result<T> => {
  console.error('Bộ kit:', e)
  return { ok: false, error: KIT_BUSY }
})

/** Hai cách chỉ ra công thức đều đi qua cùng một cặp tham số của CSDL */
const sourceArgs = (s: KitSource) => ('recipeId' in s ? { p_recipe_id: s.recipeId, p_formula: null } : { p_recipe_id: null, p_formula: s.formula })

/** Báo giá đủ mọi món kèm dụng cụ; người mua bỏ món nào thì trang tự trừ tiền */
export async function quoteRecipeKit(source: KitSource, grams: number): Promise<Result<KitQuote>> {
  return inWait(quote(source, grams))
}
async function quote(source: KitSource, grams: number): Promise<Result<KitQuote>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('generate_recipe_kit', { ...sourceArgs(source), p_batch_size_gram: grams, p_include_equipment: true })
  if (error) console.error('Báo giá bộ kit:', error.code, error.message)
  return error || !data ? { ok: false, error: error ? explain(error) : KIT_BUSY } : { ok: true, data: data as KitQuote }
}

export type CheckoutInfo = {
  provinces: { code: string; name_vi: string }[]
  /** thông tin giao hàng của đơn gần nhất, để điền sẵn */
  last: { recipient: string; phone: string; province: string; address: string; payment: KitOrder['payment_method'] | null }
}
export async function loadCheckout(): Promise<Result<CheckoutInfo>> {
  return inWait(checkout())
}
async function checkout(): Promise<Result<CheckoutInfo>> {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return { ok: false, error: LOGIN }
  const [provinces, area, { data }] = await Promise.all([
    loadProvinces(supabase),
    myArea(supabase, auth.user.id),
    supabase.from('kit_orders').select('recipient, phone, province, address, payment_method').eq('user_id', auth.user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ])
  if (!provinces.length) return { ok: false, error: 'Chưa tải được danh sách tỉnh, thành' }
  const last = data as Pick<KitOrder, 'recipient' | 'phone' | 'province' | 'address' | 'payment_method'> | null
  return {
    ok: true,
    data: {
      provinces: provinces.map((p) => ({ code: p.code, name_vi: p.name_vi })),
      last: { recipient: last?.recipient ?? '', phone: last?.phone ?? '', province: last?.province ?? area ?? '', address: last?.address ?? '', payment: last?.payment_method ?? null },
    },
  }
}

export type KitOrderInput = {
  source: KitSource
  grams: number
  /** mã các món không lấy */
  exclude: string[]
  equipment: boolean
  /** tổng tiền đang hiện; CSDL tính lại và báo nếu lệch */
  total: number
  recipient: string
  phone: string
  province: string
  address: string
  note: string
  payment: KitOrder['payment_method']
}
export type PlacedOrder = Pick<KitOrder, 'id' | 'payment_code' | 'payment_method' | 'total_vnd' | 'hold_until'>

export async function placeKitOrder(i: KitOrderInput): Promise<Result<PlacedOrder>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('create_kit_order', {
    ...sourceArgs(i.source), p_batch_size_gram: i.grams, p_include_equipment: i.equipment, p_exclude: i.exclude, p_expected_total_vnd: i.total,
    p_recipient: i.recipient, p_phone: i.phone, p_province: i.province, p_address: i.address, p_note: i.note || null, p_payment_method: i.payment,
  })
  // Không có mã lỗi: đứt kết nối giữa chừng, chưa rõ đơn đã tạo chưa. Ném lỗi để trang nhắc xem lại Đơn bộ kit trước khi đặt lại.
  if (error && !error.code) throw new Error(error.message)
  if (error) return { ok: false, error: explain(error) }
  const { id, payment_code, payment_method, total_vnd, hold_until } = data as PlacedOrder
  return { ok: true, data: { id, payment_code, payment_method, total_vnd, hold_until } }
}
