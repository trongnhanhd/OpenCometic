'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const PATH = '/my/tiep-thi'
const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(error: { message: string } | null, ok: string): Promise<never> {
  await setFlash(error ? 'err' : 'ok', error ? error.message : ok)
  revalidatePath(PATH)
  redirect(PATH)
}

export async function joinShop(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('join_shop', { p_owner: str(form, 'owner_id'), p_payout_info: str(form, 'payout_info').slice(0, 200) })
  await done(error, 'Đã lưu. Liên kết của bạn ở mục “Cửa hàng của bạn”.')
}

export async function answerPayment(form: FormData) {
  const received = str(form, 'received') === '1'
  const supabase = await createClient()
  const { error } = await supabase.rpc('answer_shop_payment', { p_owner: str(form, 'owner_id'), p_received: received, p_paid_at: str(form, 'paid_at') || null })
  await done(error, received ? 'Đã xác nhận nhận tiền.' : 'Đã báo cửa hàng kiểm tra lại.')
}
