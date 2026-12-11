import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/supabase/env'
import { setFlash } from '@/lib/flash'
import Flash from '@/components/Flash'

export const metadata = { title: 'Đăng nhập' }

async function sendLink(form: FormData) {
  'use server'
  const email = String(form.get('email') ?? '').trim()
  const next = String(form.get('next') ?? '/')
  const displayName = String(form.get('display_name') ?? '').trim()
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`,
      data: displayName ? { display_name: displayName.slice(0, 80) } : undefined,
    },
  })
  if (error) {
    await setFlash('err', error.message)
    redirect('/login')
  }
  redirect('/login?sent=1')
}

// Nhà cung cấp đăng nhập mạng xã hội đang bật (phải bật tương ứng trong Supabase → Authentication → Providers).
// Ví dụ: NEXT_PUBLIC_AUTH_PROVIDERS=google,facebook
const PROVIDERS = {
  google: 'Google (Gmail)',
  facebook: 'Facebook',
} as const
type Provider = keyof typeof PROVIDERS
const ENABLED: Provider[] = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS ?? '')
  .split(',')
  .map((p) => p.trim().toLowerCase())
  .filter((p): p is Provider => p in PROVIDERS)

async function signInWith(form: FormData) {
  'use server'
  const provider = String(form.get('provider') ?? '') as Provider
  const next = String(form.get('next') ?? '/')
  if (!ENABLED.includes(provider)) redirect('/login')
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`,
      scopes: provider === 'facebook' ? 'email public_profile' : undefined,
    },
  })
  if (error || !data.url) {
    await setFlash('err', error?.message ?? 'Không thể bắt đầu đăng nhập.')
    redirect('/login')
  }
  redirect(data.url)
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; sent?: string }> }) {
  const sp = await searchParams
  return (
    <div style={{ maxWidth: 420 }}>
      <h1>Đăng nhập</h1>
      {sp.sent && <p className="ok">Đã gửi liên kết đăng nhập. Hãy kiểm tra hộp thư của bạn.</p>}
      <Flash />
      {ENABLED.length > 0 && (
        <>
          <form action={signInWith} className="card" style={{ display: 'grid', gap: 8 }}>
            <input type="hidden" name="next" value={sp.next ?? '/'} />
            {ENABLED.map((p) => (
              <button key={p} className="btn" type="submit" name="provider" value={p}>
                Đăng nhập bằng {PROVIDERS[p]}
              </button>
            ))}
          </form>
          <p className="muted" style={{ textAlign: 'center' }}>hoặc</p>
        </>
      )}
      <p className="muted">Nhập email, chúng tôi sẽ gửi liên kết đăng nhập. Không cần mật khẩu. Tài khoản mới được tạo tự động.</p>
      <form action={sendLink} className="card">
        <input type="hidden" name="next" value={sp.next ?? '/'} />
        <label>Email<br /><input name="email" type="email" required style={{ width: '100%' }} /></label>
        <br /><br />
        <label>Tên hiển thị (khi tạo tài khoản mới)<br /><input name="display_name" maxLength={80} style={{ width: '100%' }} /></label>
        <br /><br />
        <button className="btn" type="submit">Gửi liên kết đăng nhập</button>
      </form>
      <p className="muted small">
        Khi đăng nhập, bạn đồng ý với <a href="/privacy">chính sách quyền riêng tư</a>.
      </p>
    </div>
  )
}
