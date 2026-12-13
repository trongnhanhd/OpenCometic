import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { Playfair_Display, Raleway, Red_Hat_Mono } from 'next/font/google'
import './globals.css'
import { getViewer } from '@/lib/supabase/server'
import { LICENSE_NAME, LICENSE_URL } from '@/lib/labels'
import { SITE_URL, SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'
import ErrorReporter from '@/components/ErrorReporter'
import ServiceWorker from '@/components/ServiceWorker'
import ThemeToggle from '@/components/ThemeToggle'
import NavMenus from '@/components/NavMenus'
import Icon, { ICON_FONT_URL } from '@/components/Icon'
import NavLink from '@/components/NavLink'
import { LogoSvg } from '@/lib/brand-icon'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: 'OpenCosmetic', locale: 'vi_VN', type: 'website' },
  title: { default: 'OpenCosmetic – Công thức mỹ phẩm nguồn mở', template: '%s · OpenCosmetic' },
  description: 'Cộng đồng chia sẻ công thức mỹ phẩm tự làm, có cảnh báo an toàn được kiểm duyệt. Giấy phép CC BY-SA 4.0.',
}

// Phông chữ của bộ nhận diện: Playfair Display cho tiêu đề, Raleway cho nội dung, Red Hat Mono cho số liệu / mã
const playfair = Playfair_Display({ subsets: ['latin', 'vietnamese'], weight: ['700'], variable: '--font-playfair', display: 'swap' })
const raleway = Raleway({ subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600', '700'], variable: '--font-raleway', display: 'swap' })
const redHatMono = Red_Hat_Mono({ subsets: ['latin'], weight: ['500'], variable: '--font-redhat-mono', display: 'swap' })

// Logo theo bộ nhận diện: ô vuông bo góc chứa biểu tượng, tên Playfair và dòng phụ nhỏ
function Logo() {
  return (
    <Link href="/" className="logo brand" aria-label="Open Cosmetic, về trang chủ">
      <span className="logo-mark"><LogoSvg size="100%" className="logo-svg" /></span>
      <span className="logo-text">
        <span className="logo-word">Open Cosmetic</span>
        <span className="logo-sub">Công thức mỹ phẩm mở</span>
      </span>
    </Link>
  )
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#0F1512' },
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
  const user = viewer?.user
  const staff = viewer?.isStaff
  return (
    <>
      <NavMenus />
      <details className="nav-mobile" data-menu>
        <summary aria-label="Mở menu">
          <span className="burger" aria-hidden="true" />
          {unread > 0 && <span className="count-badge">{unread > 99 ? '99+' : unread}</span>}
        </summary>
      </details>
      <nav className="site-nav" aria-label="Điều hướng chính">
        <div className="nav-main">
          <NavLink href="/">Công thức</NavLink>
          <NavLink href="/ingredients">Nguyên liệu</NavLink>
          <NavLink href="/community">Cộng đồng</NavLink>
          <NavLink href="/suppliers">Nơi mua</NavLink>
          <details className="nav-drop" data-menu>
            <summary>Khám phá</summary>
            <div className="nav-panel">
              <Link href="/top">Xếp hạng công thức</Link>
              <Link href="/ingredients/check">Kiểm tra kết hợp nguyên liệu</Link>
              <Link href="/sharing">Chia lẻ nguyên liệu gần bạn</Link>
              <Link href="/sharing/wanted">Tin cần nguyên liệu</Link>
              <Link href="/group-buys">Mua chung nguyên liệu</Link>
              <Link href="/legal">Pháp lý và chức năng</Link>
              <Link href="/skin-match">Nguyên liệu hợp làn da</Link>
              <Link href="/lab">Phòng pha chế theo hồ sơ da</Link>
              <Link href="/equipment">Dụng cụ và thao tác</Link>
              <Link href="/skin-research">Nghiên cứu về da</Link>
              <hr />
              <Link href="/premium">Premium</Link>
              <Link href="/exclusive">Công thức độc quyền</Link>
              <hr />
              <Link href="/guide">Hướng dẫn cho người mới</Link>
              <Link href="/about">Giới thiệu và giấy phép</Link>
              <Link href="/en" hrefLang="en">English</Link>
            </div>
          </details>
        </div>
        <div className="nav-user">
          <span className="nav-theme"><ThemeToggle compact /></span>
          {user ? (
            <>
              <Link className="btn pill" href="/recipes/new" title="Đăng công thức"><Icon name="add_circle" /><span className="nav-cta-text">Đăng công thức</span></Link>
              <Link className="nav-icon" href="/notifications" aria-label={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'} title="Thông báo">
                <Icon name="notifications" />{unread > 0 && <span className="count-badge">{unread > 99 ? '99+' : unread}</span>}
                <span className="nav-mobile-label">Thông báo</span>
              </Link>
              <details className="nav-drop nav-account" data-menu>
                <summary>{viewer?.profile?.display_name ?? 'Tài khoản'}</summary>
                <div className="nav-panel right">
                  <Link href={`/u/${user.id}`}>Hồ sơ công khai</Link>
                  <Link href="/my">Trang của tôi</Link>
                  <Link href="/feed">Bảng tin</Link>
                  <Link href="/my/batches">Nhật ký mẻ</Link>
                  <Link href="/my/pantry">Tủ nguyên liệu</Link>
                  <Link href="/my/collections">Bộ sưu tập</Link>
                  <Link href="/my/favorites">Yêu thích</Link>
                  {staff && (
                    <>
                      <hr />
                      <Link href="/admin">Kiểm duyệt</Link>
                      <Link href="/admin/requests">Yêu cầu độc quyền</Link>
                      <Link href="/admin/premium">Đơn premium</Link>
                    </>
                  )}
                  <hr />
                  <form action="/auth/signout" method="post">
                    <button className="linkish" type="submit">Đăng xuất</button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <Link className="btn pill" href="/login">Đăng nhập</Link>
          )}
        </div>
      </nav>
      <nav className="tab-bar" aria-label="Điều hướng nhanh">
        <NavLink href="/"><Icon name="science" /><span>Công thức</span></NavLink>
        <NavLink href="/ingredients"><Icon name="biotech" /><span>Nguyên liệu</span></NavLink>
        <NavLink href="/community"><Icon name="groups" /><span>Cộng đồng</span></NavLink>
        {user ? (
          <NavLink href="/my"><Icon name="person" /><span>Của tôi</span></NavLink>
        ) : (
          <NavLink href="/suppliers"><Icon name="storefront" /><span>Nơi mua</span></NavLink>
        )}
      </nav>
    </>
  )
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${playfair.variable} ${raleway.variable} ${redHatMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="stylesheet" href={ICON_FONT_URL} />
      </head>
      <body>
        <ErrorReporter />
        <ServiceWorker />
        <header className="site">
          <div className="container">
            <Logo />
            <Nav />
          </div>
        </header>
        <main className="container">{children}</main>
        <footer className="site">
          <div className="container">
            <div className="footer-cols">
              <div>
                <Logo />
                <p>
                  Công thức mỹ phẩm tự làm do cộng đồng chia sẻ theo giấy phép <a href={LICENSE_URL} rel="license">{LICENSE_NAME}</a>.
                  Công thức chưa qua kiểm nghiệm vi sinh hay độ ổn định: hãy đọc kỹ cảnh báo an toàn trước khi làm.
                </p>
                <ThemeToggle />
              </div>
              <div>
                <strong>Khám phá</strong>
                <Link href="/">Công thức</Link>
                <Link href="/ingredients">Nguyên liệu</Link>
                <Link href="/ingredients/check">Kiểm tra kết hợp</Link>
                <Link href="/suppliers">Nơi mua nguyên liệu</Link>
                <Link href="/sharing">Chia lẻ nguyên liệu</Link>
                <Link href="/group-buys">Mua chung</Link>
                <Link href="/top">Xếp hạng</Link>
              </div>
              <div>
                <strong>Cộng đồng</strong>
                <Link href="/community">Diễn đàn</Link>
                <Link href="/guide">Hướng dẫn cho người mới</Link>
                <Link href="/governance">Quy chế điều hành</Link>
                <Link href="/transparency">Minh bạch kiểm duyệt</Link>
                <a href="https://github.com/trongnhanhd/OpenCometic/blob/main/CONTRIBUTING.md">Đóng góp mã nguồn</a>
              </div>
              <div>
                <strong>Dữ liệu và pháp lý</strong>
                <Link href="/developers">Dữ liệu mở và API</Link>
                <a href="/api/export">Tải toàn bộ dữ liệu (JSON)</a>
                <Link href="/terms">Điều khoản sử dụng</Link>
                <Link href="/privacy">Quyền riêng tư</Link>
                <Link href="/en" hrefLang="en">English</Link>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
