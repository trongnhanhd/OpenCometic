import Plant from '@/components/Plant'
import Flash from '@/components/Flash'
import LoginForm from '@/components/auth/LoginForm'
import { LogoSvg } from '@/lib/brand-icon'
import { gateMessage } from '@/lib/login-gate'

export const metadata = { title: 'Đăng nhập', robots: { index: false } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  return (
    <div className="auth-wrap">
      <Plant id="sen-nen" className="auth-sen" />
      <div className="card auth-card">
        <div className="auth-brand">
          <span className="logo-mark big"><LogoSvg size="100%" /></span>
          <h1>Đăng nhập</h1>
          <p className="muted">{gateMessage(next) ?? 'Lưu công thức, ghi nhật ký mẻ và tham gia thảo luận cùng cộng đồng.'}</p>
        </div>
        <Flash />
        <LoginForm next={next ?? '/'} />
      </div>
      <p className="muted small auth-foot">
        Khi đăng nhập, bạn đồng ý với <a href="/terms">điều khoản sử dụng</a> và <a href="/privacy">chính sách quyền riêng tư</a>.
      </p>
    </div>
  )
}
