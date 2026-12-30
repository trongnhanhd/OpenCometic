import { Suspense } from 'react'
import Plant from '@/components/Plant'
import type { Metadata, Viewport } from 'next'
import Link from '@/components/Link'
import { Be_Vietnam_Pro, Playfair_Display, Red_Hat_Mono } from 'next/font/google'
import './globals.css'
import { workTotal } from '@/lib/admin-work'
import { getViewer, loadUnread, loadWork } from '@/lib/supabase/server'
import { LICENSE_NAME, LICENSE_URL } from '@/lib/labels'
import { isNewAccount, nameFromEmail } from '@/lib/login-prompt'
import { SITE_DESCRIPTION, SITE_TITLE } from '@/lib/seo'
import { SITE_URL, SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'
import ErrorReporter from '@/components/ErrorReporter'
import ServiceWorker from '@/components/ServiceWorker'
import ScrollCalm from '@/components/ScrollCalm'
import UxRecorder from '@/components/UxRecorder'
import TapProgress from '@/components/TapProgress'
import ThemeToggle from '@/components/ThemeToggle'
import MotionToggle from '@/components/MotionToggle'
import NavMenus from '@/components/NavMenus'
import Icon from '@/components/Icon'
import LoginLink from '@/components/auth/LoginLink'
import LessonBar from '@/components/course/LessonBar'
import T, { TLink } from '@/components/T'
import LangSwitch from '@/components/LangSwitch'
import LoginModal from '@/components/auth/LoginModal'
import ProModal from '@/components/pro/ProModal'
import NameNudge from '@/components/auth/NameNudge'
import NavGroup from '@/components/NavGroup'
import NavLink from '@/components/NavLink'
import { LogoSvg } from '@/lib/brand-icon'
import { GROUP_EN } from '@/lib/en-nav'
import { menuGroups, type MarketOpen } from '@/lib/features'
import SkinProfileProvider from '@/components/skin/SkinProfileProvider'
import { loadMySkin } from '@/lib/my-skin'
import { MarketProvider } from '@/components/MarketContext'
import SectionTabs from '@/components/SectionTabs'
import SiteJourney from '@/components/journey/SiteJourney'
import { loadMarketOpen } from '@/lib/market-open'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: 'OpenCosmetic', locale: 'vi_VN', type: 'website' },
  title: { default: `${SITE_TITLE} · OpenCosmetic`, template: '%s · OpenCosmetic' },
  description: SITE_DESCRIPTION,
  // Mã xác minh chủ trang của Google Search Console: bỏ đi thì mất quyền xem báo cáo tìm kiếm
  verification: { google: 'mJnfx9SzXqdQDEuVs05mI4sScynYLF5QWSp4sGrFbz0' },
}

// Playfair Display chỉ cho tên: tên trang, tên công thức, tên nguyên liệu, như chữ in trên nhãn. Be Vietnam Pro cho mọi chữ còn lại, Red Hat Mono cho mã và ô dán INCI
const playfair = Playfair_Display({ subsets: ['latin', 'vietnamese'], weight: ['600'], variable: '--font-playfair', display: 'swap' })
const vietnam = Be_Vietnam_Pro({ subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600'], variable: '--font-vietnam', display: 'swap' })
const redHatMono = Red_Hat_Mono({ subsets: ['latin'], weight: ['500'], variable: '--font-redhat-mono', display: 'swap', preload: false })

// Logo theo bộ nhận diện: ô vuông bo góc chứa biểu tượng, tên Playfair và dòng phụ nhỏ
function Logo() {
  return (
    <TLink href="/" hrefEn="/en" className="logo brand" label="OpenCosmetic, về trang chủ" labelEn="OpenCosmetic, home">
      <span className="logo-mark"><LogoSvg size="100%" className="logo-svg" /></span>
      <span className="logo-text">
        <span className="logo-word">OpenCosmetic</span>
        <span className="logo-sub"><T vi="Công thức mỹ phẩm mở" en="Open cosmetic formulas" /></span>
      </span>
    </TLink>
  )
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#190D14' },
  ],
}

// Đặt chủ đề trước khi vẽ trang để không nháy màu sáng khi người dùng đã chọn chế độ tối; đặt luôn hình động chạy hay đứng yên
const THEME_SCRIPT = `try{var t=localStorage.getItem('theme');var r=document.documentElement;if(t==='dark'||t==='light'){r.setAttribute('data-theme',t)}else if(matchMedia('(prefers-color-scheme: dark)').matches){r.classList.add('auto-dark')}r.setAttribute('data-motion',localStorage.getItem('motion')||(matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on'))}catch(e){}`

/** Số thông báo chưa đọc hiện sau: đếm phải soát cả lịch nhắc nên có lúc lâu, không bắt mọi trang chờ */
async function Bell() {
  const [unread, work] = await Promise.all([loadUnread(), loadWork()])
  return <BellLink unread={unread} work={workTotal(work ?? [])} />
}
/** Ban quản trị: số trên chuông gồm cả việc đang chờ xử lý */
const BellLink = ({ unread = 0, work = 0 }: { unread?: number; work?: number }) => {
  const n = unread + work
  const vi = [unread && `${unread} chưa đọc`, work && `${work} việc quản trị đang chờ`].filter(Boolean)
  const en = [unread && `${unread} unread`, work && `${work} admin tasks waiting`].filter(Boolean)
  return (
    <TLink className="nav-icon" href="/notifications" label={['Thông báo', ...vi].join(', ')} labelEn={['Notifications', ...en].join(', ')} title="Thông báo" titleEn="Notifications">
      <Icon name="notifications" />{n > 0 && <span className="count-badge">{n > 99 ? '99+' : n}</span>}
    </TLink>
  )
}

async function Nav({ market }: { market: MarketOpen }) {
  // Chưa cấu hình Supabase (vd. lần build đầu): hiện menu tối thiểu
  const ready = !!(SUPABASE_URL && SUPABASE_KEY)
  const viewer = ready ? await getViewer() : null
  const groups = menuGroups(market)
  const user = viewer?.user
  const staff = viewer?.isStaff
  // Khách bấm "Của tôi" thì tới thẳng trang đăng nhập rồi quay lại
  const mineHref = user ? '/my' : '/login?next=/my'
  return (
    <>
      <NavMenus />
      {/* Một menu duy nhất: máy tính nằm trên đầu trang, điện thoại nằm thành thanh ở cạnh dưới (đổi chỗ bằng CSS) */}
      <nav className="site-nav" aria-label="Điều hướng chính">
        <div className="nav-main">
          {groups.map((g) => g.items.length > 1
            ? <NavGroup key={g.key} group={g} />
            // Nhóm chỉ còn một trang thì vào thẳng, không cần danh sách
            : <NavLink key={g.key} className="nav-solo" href={g.items[0].href} also={g.also}><Icon name={g.icon} /><span><T vi={g.label} en={GROUP_EN[g.key] ?? g.label} /></span></NavLink>)}
          <NavLink className="nav-solo" href={mineHref} also={['/cua-toi', '/notifications']}><Icon name="person" /><span><T vi="Của tôi" en="Mine" /></span></NavLink>
        </div>
        <div className="nav-user">
          <span className="nav-theme"><ThemeToggle compact /></span>
          {user ? (
            <>
              <Suspense fallback={<BellLink />}><Bell /></Suspense>
              <details className="nav-drop nav-account" data-menu>
                <summary><Icon name="manage_accounts" /><span className="nav-account-name">{viewer?.profile?.display_name ?? <T vi="Tài khoản" en="Account" />}</span></summary>
                <div className="nav-panel right">
                  <Link className={`nav-plan${viewer?.isPremium ? ' pro' : ''}`} href="/nang-cap">
                    {viewer?.isPremium ? <><T vi="Gói Pro" en="Pro plan" /></> : <T vi={<>Gói Miễn phí · <strong>Nâng cấp Pro</strong></>} en={<>Free plan · <strong>Upgrade to Pro</strong></>} />}
                  </Link>
                  <hr />
                  <Link href="/my/account"><T vi="Tài khoản và bảo mật" en="Account and security" /></Link>
                  {staff && <Link href="/admin"><T vi="Quản trị" en="Admin" /></Link>}
                  <hr />
                  <form action="/auth/signout" method="post">
                    <button className="linkish" type="submit"><T vi="Đăng xuất" en="Sign out" /></button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <LoginLink className="btn" why="hello"><T vi="Đăng nhập" en="Sign in" /></LoginLink>
          )}
        </div>
      </nav>
    </>
  )
}

/** Bản đồ tạo công thức ở mọi trang; trang nào có bản đồ riêng thì bản này tự ẩn */
async function SiteMap() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return null
  return <SiteJourney signedIn={!!(await getViewer()).user} />
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const ready = !!(SUPABASE_URL && SUPABASE_KEY)
  // Bell sẽ dùng kết quả này; gọi luôn ở đây để chạy cùng lúc với các lượt còn lại, nhưng không chờ
  if (ready) loadUnread().catch(() => {})
  const [market, skin, viewer] = await Promise.all([loadMarketOpen(), ready ? loadMySkin() : null, ready ? getViewer() : null])
  const name = viewer?.profile?.display_name
  // Tài khoản mới tạo trong tuần và tên còn là phần trước @ của email
  const autoName = viewer?.user && name && name === nameFromEmail(viewer.user.email).trim() && isNewAccount(viewer.user.created_at) ? name : null
  return (
    <html lang="vi" suppressHydrationWarning className={`${playfair.variable} ${vietnam.variable} ${redHatMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ErrorReporter />
        <ServiceWorker />
        {/* Đo hành vi để tìm chỗ khó dùng; ban quản trị xem trang thì không tính */}
        <ScrollCalm />
        <UxRecorder off={!ready || !!viewer?.isStaff} fresh={!!viewer?.user && isNewAccount(viewer.user.created_at, 30 * 60_000)} />
        <Suspense><TapProgress /></Suspense>
        <header className="site">
          <div className="container">
            <Logo />
            <Nav market={market} />
          </div>
        </header>
        {/* Quản trị viên thấy nút Đặt làm cả khi chưa mở nhận đơn, để thử trước */}
        <MarketProvider value={viewer?.isAdmin ? { ...market, made: true } : market}>
          <SkinProfileProvider initial={skin} loggedIn={!!viewer?.user}>
            <main className="container">
              {autoName && <NameNudge name={autoName} />}
              {/* Trang dựng sẵn (vd. /offline) chưa biết tham số địa chỉ nên cần Suspense */}
              <Suspense><SectionTabs loggedIn={!!viewer?.user} /></Suspense>
              {children}
            </main>
          </SkinProfileProvider>
          <SiteMap />
          <LessonBar />
        </MarketProvider>
        {ready && !viewer?.user && <LoginModal />}
        {ready && <ProModal loggedIn={!!viewer?.user} isPremium={!!viewer?.isPremium} />}
        {/* Chân trang không tải trước: mỗi lần tải lại trang sẽ thêm chục request, dễ chạm giới hạn tần suất */}
        <footer className="site">
          <Plant id="sen-nen" className="footer-sen" />
          <div className="container">
            <div className="footer-cols">
              <div>
                <Logo />
                <p>
                  <T vi="Công thức mỹ phẩm tự làm do cộng đồng chia sẻ theo giấy phép" en="DIY cosmetic formulas shared by the community under" /> <a href={LICENSE_URL} rel="license">{LICENSE_NAME}</a>.{' '}
                  <T
                    vi="Công thức chưa qua kiểm nghiệm vi sinh hay độ ổn định: hãy đọc kỹ cảnh báo an toàn trước khi làm."
                    en="Formulas have not been tested for microbial safety or stability: read the safety warnings carefully before making them."
                  />
                </p>
                <ThemeToggle />
                <MotionToggle />
              </div>
              <div>
                <strong><T vi="Về dự án" en="About" /></strong>
                <Link prefetch={false} href="/about"><T vi="Giới thiệu và giấy phép" en="About and license" /></Link>
                <Link prefetch={false} href="/blog"><T vi="Blog tự làm mỹ phẩm" en="DIY cosmetics blog" /></Link>
                <Link prefetch={false} href="/governance"><T vi="Quy chế điều hành" en="Governance" /></Link>
                <Link prefetch={false} href="/transparency"><T vi="Minh bạch kiểm duyệt" en="Moderation transparency" /></Link>
                <Link prefetch={false} href="/nang-cap"><T vi="Các gói và giá" en="Plans and pricing" /></Link>
                {market.suppliers && <Link prefetch={false} href="/suppliers"><T vi="Nơi bán nguyên liệu" en="Ingredient suppliers" /></Link>}
              </div>
              <div>
                <strong><T vi="Pháp lý" en="Legal" /></strong>
                <Link prefetch={false} href="/terms"><T vi="Điều khoản sử dụng" en="Terms of use" /></Link>
                <Link prefetch={false} href="/privacy"><T vi="Quyền riêng tư" en="Privacy" /></Link>
                <LangSwitch />
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
