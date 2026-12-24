'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { createClient } from '@/lib/supabase/server'

/** Người mua huỷ đơn chưa trả tiền; CSDL kiểm tra quyền và trả hàng về kho */
export async function cancelKitOrder(form: FormData) {
  const id = String(form.get('id') ?? '')
  const back = `/my/orders/${encodeURIComponent(id)}`
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_kit_order', { p_id: id, p_status: 'CANCELLED' })
  await setFlash(error ? 'err' : 'ok', error ? `${error.message}.` : 'Đã huỷ đơn.')
  revalidatePath(back)
  redirect(back)
}
