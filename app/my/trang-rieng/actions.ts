'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { LINK_KINDS } from '@/lib/member-page'
import { createClient } from '@/lib/supabase/server'

export async function savePage(form: FormData) {
  const str = (k: string) => String(form.get(k) ?? '').trim()
  const supabase = await createClient()
  // Mã giới thiệu được tạo ở lần gọi đầu, để trang có mã ngay cả khi chưa từng mở trang Giới thiệu
  if (form.get('show_promo') === 'on') await supabase.rpc('my_referral')
  const { data, error } = await supabase.rpc('save_my_page', {
    p_handle: str('handle').replace(/^@/, '').slice(0, 40),
    p_headline: str('headline').slice(0, 160),
    p_links: Object.fromEntries(Object.keys(LINK_KINDS).map((k) => [k, str(k).slice(0, 300)])),
    p_show_promo: form.get('show_promo') === 'on',
  })
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã lưu trang riêng.')
  revalidatePath('/my/trang-rieng')
  if (data) revalidatePath(`/s/${data}`)
  redirect('/my/trang-rieng')
}
