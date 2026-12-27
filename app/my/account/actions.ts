'use server'

import { redirect } from 'next/navigation'
import { invalidateTopIngredients } from '@/lib/api/ingredients.service'
import { createClient } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/supabase/env'
import { setFlash } from '@/lib/flash'
import { NEWS_ACCOUNT } from '@/lib/newsletter'

const BACK = '/my/account'

async function requireUser() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${BACK}`)
  return { supabase, user: data.user }
}

/** Bật hoặc tắt thư nhắc hạn */
export async function setReminderEmails(form: FormData) {
  const { supabase, user } = await requireUser()
  const on = form.get('on') === '1'
  const { error } = on
    ? await supabase.from('reminder_email_optouts').delete().eq('user_id', user.id)
    : await supabase.from('reminder_email_optouts').upsert({ user_id: user.id }, { onConflict: 'user_id', ignoreDuplicates: true })
  await setFlash(error ? 'err' : 'ok', error ? 'Chưa lưu được, hãy thử lại.' : on ? 'Đã bật thư nhắc hạn.' : 'Đã tắt thư nhắc hạn. Bạn vẫn thấy nhắc trong trang.')
  redirect(`${BACK}#thu-nhac`)
}

/** Đăng ký hoặc huỷ nhận bản tin. Chỉ bật khi người dùng tự bấm. */
export async function setNewsletter(form: FormData) {
  const { supabase, user } = await requireUser()
  const on = form.get('on') === '1'
  const { error } = on
    ? await supabase.from('newsletter_subscriptions').upsert({ user_id: user.id, place: 'account', wording: NEWS_ACCOUNT }, { onConflict: 'user_id', ignoreDuplicates: true })
    : await supabase.from('newsletter_subscriptions').delete().eq('user_id', user.id)
  await setFlash(error ? 'err' : 'ok', error ? 'Chưa lưu được, hãy thử lại.' : on ? 'Đã đăng ký nhận bản tin.' : 'Đã huỷ nhận bản tin.')
  redirect(`${BACK}#ban-tin`)
}

/** Đổi email đăng nhập. Supabase gửi liên kết xác nhận; email chỉ đổi khi bấm liên kết. */
export async function changeEmail(form: FormData) {
  const { supabase, user } = await requireUser()
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    await setFlash('err', 'Email chưa đúng định dạng.')
    redirect(`${BACK}#email`)
  }
  if (email === (user.email ?? '').toLowerCase()) {
    await setFlash('err', 'Đây đã là email đăng nhập hiện tại của bạn.')
    redirect(`${BACK}#email`)
  }
  const { error } = await supabase.auth.updateUser(
    { email },
    { emailRedirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(BACK)}` },
  )
  await setFlash(
    error ? 'err' : 'ok',
    error
      ? `Không đổi được email: ${error.message}`
      : `Đã gửi liên kết xác nhận tới ${email}. Bấm liên kết trong thư để hoàn tất. Email cũ vẫn dùng được cho tới lúc đó.`,
  )
  redirect(`${BACK}#email`)
}

/** Đăng xuất mọi thiết bị khác, giữ phiên hiện tại. */
export async function signOutOthers() {
  const { supabase } = await requireUser()
  const { error } = await supabase.auth.signOut({ scope: 'others' })
  await setFlash(error ? 'err' : 'ok', error ? `Không đăng xuất được: ${error.message}` : 'Đã đăng xuất khỏi mọi thiết bị khác.')
  redirect(`${BACK}#phien`)
}

const CONFIRM_WORDS = ['xoá', 'xóa']

/** Xoá vĩnh viễn tài khoản của chính mình (hàm delete_my_account trong CSDL). */
export async function deleteAccount(form: FormData) {
  const { supabase } = await requireUser()
  const typed = String(form.get('confirm') ?? '').trim().toLowerCase().normalize('NFC')
  if (!CONFIRM_WORDS.includes(typed)) {
    await setFlash('err', 'Hãy gõ đúng chữ XOÁ để xác nhận xoá tài khoản.')
    redirect(`${BACK}#xoa-tai-khoan`)
  }
  const { error } = await supabase.rpc('delete_my_account')
  if (error) {
    await setFlash('err', `Chưa xoá được tài khoản: ${error.message}`)
    redirect(`${BACK}#xoa-tai-khoan`)
  }
  invalidateTopIngredients()
  // Tài khoản không còn nên chỉ cần xoá cookie phiên trên trình duyệt này
  await supabase.auth.signOut({ scope: 'local' })
  await setFlash('ok', 'Tài khoản của bạn đã được xoá. Cảm ơn bạn đã đồng hành cùng OpenCosmetic.')
  redirect('/login')
}
