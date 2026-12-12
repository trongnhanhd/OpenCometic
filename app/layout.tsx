import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import './globals.css'
import { getViewer } from '@/lib/supabase/server'
import { LICENSE_NAME, LICENSE_URL } from '@/lib/labels'
import { SITE_URL, SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'
import ErrorReporter from '@/components/ErrorReporter'
import ServiceWorker from '@/components/ServiceWorker'
import ThemeToggle from '@/components/ThemeToggle'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: 'OpenCosmetic', locale: 'vi_VN', type: 'website' },
  title: { default: 'OpenCosmetic – Công thức mỹ phẩm nguồn mở', template: '%s · OpenCosmetic' },
  description: 'Cộng đồng chia sẻ công thức mỹ phẩm tự làm, có cảnh báo an toàn được kiểm duyệt. Giấy phép CC BY-SA 4.0.',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#2f6f5e' },
    { media: '(prefers-color-scheme: dark)', color: '#121614' },
  ],
}

// Đặt chủ đề trước khi vẽ trang để không nháy màu sáng khi người dùng đã chọn chế độ tối
const THEME_SCRIPT = `try{var t=localStorage.getItem('theme');var r=document.documentElement;if(t==='dark'||t==='light'){r.setAttribute('data-theme',t)}else if(matchMedia('(prefers-color-scheme: dark)').matches){r.classList.add('auto-dark')}}catch(e){}`

async function Nav() {
  // Chưa cấu hình Supabase (vd. lần build đầu): hiện menu tối thiểu
  const viewer = SUPABASE_URL && SUPABASE_KEY ? await getViewer() : null
  const unread = viewer?.user
    ? (await viewer.supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null)).count ?? 0
    : 0
  return (
    <nav>
      <Link href="/">Công thức mở</Link>
      <Link href="/premium">Premium</Link>
      <Link href="/exclusive">Công thức độc quyền</Link>
      <Link href="/ingredients">Nguyên liệu</Link>
      <Link href="/suppliers">Nơi mua</Link>
      <Link href="/community">Cộng đồng</Link>
      <Link href="/top">Xếp hạng</Link>
      <Link href="/legal">Pháp lý và chức năng</Link>
      <Link href="/about">Giới thiệu &amp; giấy phép</Link>
      {viewer?.user && <Link href="/recipes/new">Đăng công thức</Link>}
      {viewer?.user && <Link href="/feed">Bảng tin</Link>}
      {viewer?.user && <Link href="/my">Của tôi</Link>}
      {viewer?.user && (
        <Link href="/notifications" aria-label={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}>
          Thông báo{unread > 0 && <span className="count-badge">{unread > 99 ? '99+' : unread}</span>}
        </Link>
      )}
      {viewer?.isStaff && <Link href="/admin">Kiểm duyệt</Link>}
      {viewer?.isStaff && <Link href="/admin/requests">Yêu cầu độc quyền</Link>}
      {viewer?.isStaff && <Link href="/admin/premium">Đơn premium</Link>}
      {viewer?.user ? (
        <form action="/auth/signout" method="post" className="row">
          <span className="muted small">{viewer.profile?.display_name}</span>
          <button className="btn secondary small" type="submit">Đăng xuất</button>
        </form>
      ) : (
        <Link className="btn small" href="/login">Đăng nhập</Link>
      )}
    </nav>
  )
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ErrorReporter />
        <ServiceWorker />
        <header className="site">
          <div className="container">
            <Link href="/" className="brand">🌿 OpenCosmetic</Link>
            <Nav />
          </div>
        </header>
        <main className="container">{children}</main>
        <footer className="site">
          <div className="container">
            Công thức cộng đồng được chia sẻ theo giấy phép{' '}
            <a href={LICENSE_URL} rel="license">{LICENSE_NAME}</a>. Công thức chưa qua kiểm nghiệm vi sinh hay độ ổn định;
            hãy đọc kỹ cảnh báo an toàn trước khi làm. Công thức premium dành cho thành viên premium; công thức độc quyền chỉ dùng cá nhân. · <a href="/api/export">Tải toàn bộ dữ liệu (JSON)</a>
            <br />
            <Link href="/guide">Hướng dẫn cho người mới</Link> · <Link href="/terms">Điều khoản sử dụng</Link> · <Link href="/developers">Dữ liệu mở và API</Link> · <Link href="/transparency">Minh bạch kiểm duyệt</Link> · <Link href="/governance">Quy chế điều hành</Link> · <Link href="/en" hrefLang="en">English</Link> · <Link href="/privacy">Quyền riêng tư</Link> ·{' '}
            <a href="https://github.com/trongnhanhd/OpenCometic/blob/main/CONTRIBUTING.md">Đóng góp</a> · <ThemeToggle />
          </div>
        </footer>
      </body>
    </html>
  )
}
