'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { CONCERN, PREFERENCE } from '@/lib/labels'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const pick = (f: FormData, k: string, allowed: Record<string, string>) =>
  f.getAll(k).map(String).filter((v) => v in allowed)

export async function createRequest(form: FormData) {
  const supabase = await createClient()
  if (form.get('consent') !== 'on') {
    await setFlash('err', 'Bạn cần đồng ý để chúng tôi lưu hồ sơ da phục vụ thiết kế công thức.')
    redirect('/exclusive#dat-cong-thuc')
  }
  const { data, error } = await supabase
    .from('custom_requests')
    .insert({
      category: str(form, 'category'),
      product_form: str(form, 'product_form'),
      skin_type: str(form, 'skin_type'),
      concerns: pick(form, 'concerns', CONCERN),
      sensitivity: str(form, 'sensitivity') || 'low',
      allergies: str(form, 'allergies') || null,
      current_products: str(form, 'current_products') || null,
      climate: str(form, 'climate') || null,
      pregnant_or_nursing: form.get('pregnant_or_nursing') === 'on',
      preferences: pick(form, 'preferences', PREFERENCE),
      goals: str(form, 'goals'),
    })
    .select('id')
    .single()
  if (error || !data) {
    await setFlash('err', error?.message ?? 'Không gửi được yêu cầu.')
    redirect('/exclusive#dat-cong-thuc')
  }
  await setFlash('ok', 'Đã gửi yêu cầu. Ban quản trị sẽ xem hồ sơ da và báo giá cho bạn.')
  revalidatePath('/exclusive')
  redirect(`/exclusive/${data.id}`)
}

export async function cancelRequest(form: FormData) {
  const supabase = await createClient()
  const id = str(form, 'id')
  const { error } = await supabase.rpc('update_custom_request', { p_id: id, p_action: 'cancel' })
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã huỷ yêu cầu.')
  revalidatePath('/exclusive')
  redirect(`/exclusive/${id}`)
}
