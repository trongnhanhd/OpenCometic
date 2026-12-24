'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { sendPendingEmails } from '@/lib/email'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(error: { message: string } | null, ok: string, id: string): Promise<never> {
  await setFlash(error ? 'err' : 'ok', error ? error.message : ok)
  revalidatePath('/admin/requests')
  revalidatePath(`/exclusive/${id}`)
  redirect(`/admin/requests#y-${id}`)
}

const MESSAGES: Record<string, string> = {
  quote: 'Đã gửi báo giá.',
  confirm_paid: 'Đã xác nhận thanh toán.',
  start: 'Đã chuyển sang đang thiết kế.',
  ship: 'Đã đánh dấu gửi hàng.',
  deliver: 'Đã chuyển sang hoàn tất.',
  cancel: 'Đã huỷ yêu cầu.',
  note: 'Đã lưu ghi chú.',
  design_notes: 'Đã lưu ghi chú thiết kế.',
}

export async function updateRequest(form: FormData) {
  const supabase = await createClient()
  const id = str(form, 'id')
  const action = str(form, 'action')
  const price = Number(str(form, 'price').replace(/[^\d]/g, ''))
  const { error } = await supabase.rpc('update_custom_request', {
    p_id: id,
    p_action: action,
    p_price: action === 'quote' && price > 0 ? price : null,
    p_note: str(form, 'note') || null,
  })
  if (!error) after(sendPendingEmails)
  await done(error, MESSAGES[action] ?? 'Đã cập nhật.', id)
}

export async function attachRecipe(form: FormData) {
  const supabase = await createClient()
  const id = str(form, 'id')
  const { error } = await supabase.rpc('attach_exclusive_recipe', { p_request_id: id, p_recipe_id: str(form, 'recipe_id') })
  await done(error, 'Đã gắn công thức. Công thức giờ là độc quyền của thành viên; gửi duyệt và xuất bản trước khi giao.', id)
}
