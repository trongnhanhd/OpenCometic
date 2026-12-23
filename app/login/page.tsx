import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/supabase/env'
import { setFlash } from '@/lib/flash'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { LogoSvg } from '@/lib/brand-icon'
import { gateMessage } from '@/lib/login-gate'

export const metadata = { title: 'Đăng nhập', robots: { index: false } }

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
    redirect(`/login?next=${encodeURIComponent(next)}`)
  }
  redirect(`/login?sent=1&next=${encodeURIComponent(next)}`)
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
  const gate = gateMessage(sp.next)
  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <div className="auth-brand">
          <span className="logo-mark big"><LogoSvg size="100%" /></span>
          <h1>Đăng nhập</h1>
          <p className="muted">{gate ?? 'Lưu công thức, ghi nhật ký mẻ và tham gia thảo luận cùng cộng đồng.'}</p>
        </div>
        {sp.sent && (
          <div className="auth-sent">
            <Icon name="verified" />
            <div><strong>Đã gửi liên kết đăng nhập.</strong><br /><span className="small">Hãy kiểm tra hộp thư (cả mục Spam) và bấm liên kết để vào.</span></div>
          </div>
        )}
        <Flash />
        {ENABLED.length > 0 && (
          <>
            <form action={signInWith} className="auth-providers">
              <input type="hidden" name="next" value={sp.next ?? '/'} />
              {ENABLED.map((p) => (
                <button key={p} className="btn secondary pill" type="submit" name="provider" value={p}>
                  Tiếp tục với {PROVIDERS[p]}
                </button>
              ))}
            </form>
            <div className="auth-or"><span>hoặc dùng email</span></div>
          </>
        )}
        <form action={sendLink} className="auth-form">
          <input type="hidden" name="next" value={sp.next ?? '/'} />
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" required autoComplete="email" placeholder="ban@vidu.com" />
          </label>
          <label className="field">
            <span>Tên hiển thị <span className="muted">(khi tạo tài khoản mới)</span></span>
            <input name="display_name" maxLength={80} autoComplete="nickname" placeholder="Ví dụ: Minh Thư" />
          </label>
          <button className="btn pill" type="submit">Gửi liên kết đăng nhập</button>
          <p className="small muted m-0">Không cần mật khẩu. Tài khoản mới được tạo tự động khi bạn bấm liên kết.</p>
        </form>
      </div>
      <p className="muted small auth-foot">
        Khi đăng nhập, bạn đồng ý với <a href="/terms">điều khoản sử dụng</a> và <a href="/privacy">chính sách quyền riêng tư</a>.
      </p>
    </div>
  )
}
