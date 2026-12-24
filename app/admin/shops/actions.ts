'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

export async function hidePromo(form: FormData) {
  const reason = String(form.get('reason') ?? '').trim()
  const supabase = await createClient()
  const { error } = await supabase.rpc('hide_shop_promo', { p_id: Number(form.get('id')), p_reason: reason || null })
  await setFlash(error ? 'err' : 'ok', error ? error.message : reason ? 'Đã ẩn khuyến mãi và báo cửa hàng.' : 'Đã bỏ ẩn khuyến mãi.')
  revalidatePath('/admin/shops')
  redirect('/admin/shops#khuyen-mai')
}
