'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { createClient } from '@/lib/supabase/server'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const FIELDS = ['recipient', 'phone', 'province', 'address', 'note', 'payment'] as const
export type CheckoutState = { error: string; values: Record<(typeof FIELDS)[number], string> } | null

/** Đặt bộ kit. CSDL tính lại giá và kiểm tra kho; tổng tiền gửi lên chỉ để phát hiện giá vừa đổi. */
export async function orderKit(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const slug = str(form, 'slug')
  const path = `/recipes/${slug}/bo-kit`
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect(`/login?next=${encodeURIComponent(path)}`)
  const values = Object.fromEntries(FIELDS.map((k) => [k, str(form, k)])) as NonNullable<CheckoutState>['values']
  const { data, error } = await supabase.rpc('create_kit_order', {
    p_recipe_id: str(form, 'recipe_id'), p_batch_size_gram: Number(str(form, 'g')), p_include_equipment: str(form, 'dc') === '1',
    p_recipient: values.recipient, p_phone: values.phone, p_province: values.province, p_address: values.address, p_note: values.note || null,
    p_payment_method: values.payment, p_expected_total_vnd: Number(str(form, 'total')),
  })
  if (error) {
    // Hết hàng hoặc đổi giá: dựng lại bảng giá ở trên, giữ nguyên phần đã điền
    revalidatePath(path)
    return { error: error.message, values }
  }
  const order = data as { id: string; payment_method: string }
  await setFlash('ok', order.payment_method === 'COD' ? 'Đã đặt bộ kit. Chúng tôi sẽ đóng gói và báo khi gửi hàng.' : 'Đã giữ hàng cho bạn. Quét mã bên dưới để thanh toán.')
  redirect(`/my/orders/${order.id}`)
}
