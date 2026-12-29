import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import UxKnots from '@/components/admin/ux/UxKnots'
import PostLink from '@/components/admin/ux/PostLink'
import UxCourse, { type CourseStats } from '@/components/admin/ux/UxCourse'
import UxGrowth from '@/components/admin/ux/UxGrowth'
import UxPage from '@/components/admin/ux/UxPage'
import { UxDays, UxGoals, UxPages, UxSources } from '@/components/admin/ux/UxCharts'
import { addDays, vnToday } from '@/lib/reminders'
import { getViewer } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/supabase/env'
import { buildUx, MIN_VIEWS, pct, type Growth, type UxData } from '@/lib/ux-insight'
import type { Device } from '@/lib/ux-events'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Hành vi người dùng' }

const PERIODS = [7, 30, 90]
const DEVICES: [Device | '', string][] = [['', 'Mọi thiết bị'], ['m', 'Điện thoại'], ['d', 'Máy tính']]
const nf = (n: number) => n.toLocaleString('vi-VN')
const viDay = (d: string) => d.split('-').reverse().join('/')

/** Tăng hay giảm so với kỳ trước, viết bằng chữ */
function change(now: number, old: number, ready: boolean, asShare = false): string {
  if (!ready) return 'chưa có kỳ trước để so'
  const d = asShare ? Math.round((now - old) * 100) : old ? Math.round((now / old - 1) * 100) : 0
  return d === 0 ? 'như kỳ trước' : `${d > 0 ? 'tăng' : 'giảm'} ${Math.abs(d)}${asShare ? ' điểm' : '%'} so với kỳ trước`
}

export default async function UxAdminPage({ searchParams }: { searchParams: Promise<{ ngay?: string; may?: string; trang?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/hanh-vi')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const days = PERIODS.includes(Number(sp.ngay)) ? Number(sp.ngay) : 30
  const device = DEVICES.find(([k]) => k && k === sp.may)?.[0] || undefined
  const to = vnToday()
  const from = addDays(to, 1 - days)
  const load = (a: string, b: string) => supabase.rpc('ux_stats', { p_from: a, p_to: b })
  const [{ data, error }, { data: before }, { data: growth }, { data: course }] = await Promise.all([load(from, to), load(addDays(from, -days), addDays(from, -1)), sp.trang ? { data: null } : supabase.rpc('growth_stats'), sp.trang ? { data: null } : supabase.rpc('course_stats')])
  const link = (o: { ngay?: number; may?: string; trang?: string }) => {
    const q = Object.entries({ ngay: String(o.ngay ?? days), may: o.may ?? device ?? '', trang: o.trang ?? '' }).filter(([, v]) => v)
    return `/admin/hanh-vi?${new URLSearchParams(q)}`
  }

  const head = (
    <header className="page-head">
      <h1>Hành vi người dùng</h1>
      <p className="lead">Người dùng dừng ở đâu, vướng chỗ nào, và nên sửa thiết kế ra sao. Chỉ là số đếm, không biết ai đã xem gì; lượt xem của ban quản trị không tính.</p>
    </header>
  )
  if (error || !data) return <>{head}<p className="error">Chưa đọc được số liệu. Tải lại trang để thử lại.</p></>
  const raw = data as UxData
  const now = buildUx(raw, device)
  const old = before ? buildUx(before as UxData, device) : null
  // Kỳ trước chỉ so được khi lúc đó đã đo đủ ngày
  const ready = !!old && old.visits > 0 && !!raw.first_day && raw.first_day <= addDays(from, -days)
  const page = sp.trang ? now.pages.find((p) => p.page === sp.trang) : undefined

  return (
    <div className="ux">
      {head}
      <nav className="ux-filter" aria-label="Khoảng thời gian và thiết bị">
        <span className="segmented">{PERIODS.map((d) => <Link key={d} href={link({ ngay: d, trang: page?.page })} aria-current={d === days ? 'true' : undefined}>{d} ngày</Link>)}</span>
        <span className="segmented">{DEVICES.map(([k, name]) => <Link key={k} href={link({ may: k, trang: page?.page })} aria-current={(device ?? '') === k ? 'true' : undefined}>{name}</Link>)}</span>
      </nav>
      {now.views === 0 ? (
        <div className="empty-state">
          <p>{raw.first_day ? 'Chưa có lượt xem nào trong khoảng này.' : 'Chưa ghi được lượt xem nào.'}</p>
          <p className="small">Số liệu bắt đầu có từ lượt ghé đầu tiên sau khi bật đo. Bạn tự mở trang bằng tài khoản quản trị thì không được tính.</p>
        </div>
      ) : page ? (
        <UxPage page={page} knots={now.knots.filter((k) => k.page === page.page)} back={link({ trang: '' })} link={(p) => link({ trang: p })} known={new Set(now.pages.filter((p) => p.views).map((p) => p.page))} />
      ) : (
        <>
          <div className="admin-stats">
            <div className="stat-box"><span className="small muted">Lượt ghé</span><strong>{nf(now.visits)}</strong><span className="small muted">{change(now.visits, old?.visits ?? 0, ready)}</span></div>
            <div className="stat-box"><span className="small muted">Số trang mỗi lượt ghé</span><strong>{now.perVisit.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}</strong><span className="small muted">{nf(now.views)} lượt xem trang</span></div>
            <div className="stat-box"><span className="small muted">Xem một trang rồi đi</span><strong>{pct(now.bounce)}</strong><span className="small muted">{change(now.bounce, old?.bounce ?? 0, ready, true)}</span></div>
            <div className="stat-box"><span className="small muted">Tài khoản mới</span><strong>{nf(now.joins)}</strong><span className="small muted">{pct(now.visits ? now.joins / now.visits : 0)} số lượt ghé</span></div>
            <div className="stat-box"><span className="small muted">Lượt ghé có gặp trở ngại</span><strong>{pct(now.trouble)}</strong><span className="small muted">{change(now.trouble, old?.trouble ?? 0, ready, true)}</span></div>
          </div>
          {now.visits < MIN_VIEWS * 5 && <p className="notice small">Mới có {nf(now.visits)} lượt ghé{raw.first_day && ` từ ngày ${viDay(raw.first_day)}`}. Nên đợi khoảng 100 lượt trở lên rồi hãy đổi thiết kế theo số liệu.</p>}
          <h2>Kênh nào đưa người tới</h2>
          <div className="admin-tops">
            <UxSources title="Theo kênh" sources={now.sources} empty="Chưa có số liệu." />
            <UxSources title="Theo bài đăng" sources={now.posts} empty="Chưa có lượt ghé nào từ liên kết có gắn mã. Tạo liên kết ở ô ngay dưới rồi dán vào bài đăng." />
          </div>
          <PostLink origin={SITE_URL} />
          <UxKnots knots={now.knots} link={(p) => link({ trang: p })} known={new Set(now.pages.map((p) => p.page))} />
          <UxGoals goals={now.goals} />
          <UxPages pages={now.pages.filter((p) => p.views > 0)} link={(p) => link({ trang: p })} />
          <div className="admin-tops">
            <UxDays days={raw.days} from={from} to={to} device={device} />
          </div>
        </>
      )}
      {!page && now.views === 0 && <PostLink origin={SITE_URL} />}
      {!page && growth && <UxGrowth g={growth as Growth} />}
      {!page && course && <UxCourse c={course as CourseStats} />}
    </div>
  )
}
