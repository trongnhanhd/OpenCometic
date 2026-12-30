'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { ENABLED, type Provider } from '@/lib/auth-providers'
import { setFlash } from '@/lib/flash'
import { signInWithCode } from '@/lib/login-code'
import { safeNextPath } from '@/lib/safe-redirect'
import { createClient } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/supabase/env'

const callback = (form: FormData) => `${SITE_URL}/auth/callback?next=${encodeURIComponent(String(form.get('next') || '/'))}`

export type SendState = { sentTo?: string; error?: string }

/** Gửi thư đăng nhập, có mã số và liên kết. Không hỏi tên: tài khoản mới lấy phần trước @ của email, đổi được sau khi vào. */
export async function sendLink(_: SendState, form: FormData): Promise<SendState> {
  const email = String(form.get('email') ?? '').trim()
  if (!email) return { error: 'Nhập email của bạn.' }
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: callback(form) } })
  if (error) return { error: error.status === 429 ? 'Bạn vừa yêu cầu liên kết. Hãy đợi khoảng một phút rồi thử lại.' : error.message }
  return { sentTo: email }
}

/** Vào bằng mã số trong thư. to: nơi tới sau khi vào, đã bỏ địa chỉ ngoài trang */
export async function verifyLoginCode(email: string, code: string, next: string): Promise<{ error: string } | { to: string }> {
  const error = await signInWithCode(await createClient(), String(email), String(code))
  return error ? { error } : { to: safeNextPath(String(next), SITE_URL) }
}

export async function signInWith(form: FormData) {
  const provider = String(form.get('provider') ?? '') as Provider
  if (!ENABLED.includes(provider)) redirect('/login')
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: callback(form), scopes: provider === 'facebook' ? 'email public_profile' : undefined },
  })
  if (error || !data.url) {
    await setFlash('err', error?.message ?? 'Không thể bắt đầu đăng nhập.')
    redirect('/login')
  }
  redirect(data.url)
}

/** Khách đã bấm liên kết trong email ở thẻ khác chưa? Hộp đăng nhập hỏi khi người dùng quay lại trang. */
export async function isSignedIn(): Promise<boolean> {
  const supabase = await createClient()
  return !!(await supabase.auth.getUser()).data.user
}

/** Đổi tên hiển thị ngay tại trang đang xem */
export async function renameMe(name: string): Promise<{ error?: string }> {
  const display_name = String(name).trim().slice(0, 80)
  if (!display_name) return { error: 'Tên hiển thị không được để trống.' }
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return { error: 'Phiên đăng nhập đã hết hạn.' }
  const { error } = await supabase.from('profiles').update({ display_name }).eq('id', data.user.id)
  if (error) return { error: `Không lưu được: ${error.message}` }
  revalidatePath('/my')
  revalidatePath(`/u/${data.user.id}`)
  return {}
}
