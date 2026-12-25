import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import Icon, { type IconName } from '@/components/Icon'
import DateList from '@/components/journey/DateList'
import FinishForm from '@/components/journey/FinishForm'
import RecipeJourney, { NextCard } from '@/components/journey/RecipeJourney'
import { STOPS, toneOf, toneText } from '@/lib/journey'
import { loadJourneys } from '@/lib/journey-load'
import { activeDossierId } from '@/lib/pif-load'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Hoàn thành công thức', robots: { index: false } }

/** Điểm cuối của bản đồ: đã làm được gì, còn gì đang chờ, và dùng kết quả vào việc gì. Chỉ tác giả xem được. */
export default async function FinishPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase, user } = await getViewer()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/recipes/${slug}/hoan-thanh`)}`)
  const { data: r } = await supabase.from('recipes').select('id, slug, title_vi, status, author_id').eq('slug', slug).maybeSingle()
  if (!r || r.author_id !== user.id) notFound()
  const [journeys, dossierId] = await Promise.all([loadJourneys(supabase, user.id, [r], true), activeDossierId(supabase, r.id)])
  const journey = journeys.get(r.id)
  if (!journey) redirect(`/recipes/${r.slug}`)

  const base = `/recipes/${r.slug}`
  const made = journey.stops.find((s) => s.key === 'make')!.done
  const waits = journey.stops.flatMap((s) => (s.wait ? [s.key === 'review' ? 'điều hành viên duyệt công thức' : s.key === 'dossier' ? 'các mục hồ sơ đã hẹn' : s.wait.replace('Kiểm tra', 'kiểm tra mẻ ngày')] : []))
  const dates = journey.dates ?? []
  const head = journey.closed
    ? { title: 'Đã kết thúc', text: 'Công thức nằm trong mục Của tôi. Bản đồ không nhắc công thức này nữa.' }
    : journey.finished && waits.length
    ? { title: 'Phần của bạn đã xong', text: `Hồ sơ sẵn sàng. Còn lại: ${waits.join(', ')}.` }
    : journey.finished
    ? { title: 'Bạn đã đi hết 9 chặng', text: 'Công thức, mẻ thử và hồ sơ đều đã xong.' }
    : made
      ? { title: 'Công thức đã xong để bạn tự dùng', text: 'Thử trên vùng da nhỏ 24–48 giờ trước khi dùng thường xuyên và ghi kết quả theo dõi khi tới ngày. Muốn tặng rộng rãi hoặc bán thì làm tiếp hồ sơ.' }
      : { title: 'Còn thiếu mẻ thử', text: 'Làm ít nhất một mẻ nhỏ và ghi lại, rồi quay lại đây.' }
  const uses: { href: string; icon: IconName; title: string; hint: string }[] = [
    { href: `${base}/label`, icon: 'edit', title: 'In nhãn chai', hint: 'Thành phần, ngày kiểm tra, hạn dùng' },
    { href: `${base}/print`, icon: 'assignment', title: 'In phiếu pha chế', hint: 'Bảng cân và các bước' },
    ...(dossierId ? [{ href: `/my/pif/${dossierId}/print`, icon: 'verified' as const, title: 'In hồ sơ', hint: 'Mang tới xưởng gia công' }] : []),
    { href: `${base}/make`, icon: 'science', title: 'Làm mẻ mới', hint: 'Cân lại theo cỡ mẻ' },
    { href: `${base}/optimize`, icon: 'auto_awesome', title: 'Cải tiến công thức', hint: 'Gợi ý cho phiên bản sau' },
  ]

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><Link href={base}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Hoàn thành</span>
      </nav>
      <RecipeJourney slug={r.slug} />
      <header className="page-head">
        <h1>{head.title}</h1>
        <p className="lead">{r.title_vi}. {head.text}</p>
      </header>
      {!journey.finished && <NextCard journey={journey} />}
      {journey.finished && (
        <div className="row mb-m">
          <Link className="btn pill" href="/recipes/new"><Icon name="add_circle" /> Tạo công thức mới</Link>
          {journey.closed && <FinishForm slug={r.slug} open text="Mở lại công thức này" className="btn secondary pill" />}
        </div>
      )}

      {dates.length > 0 && (
        <>
          <h2 id="lich-hen">Lịch hẹn</h2>
          <DateList dates={dates} />
          <p className="small muted">Tới ngày, trang báo ở chuông thông báo khi bạn mở trang.</p>
        </>
      )}

      <h2>Dùng kết quả</h2>
      <div className="tile-grid">
        {uses.map((u) => (
          <Link key={u.href} className="shortcut" href={u.href}>
            <Icon name={u.icon} />
            <span><strong>{u.title}</strong><span className="small muted">{u.hint}</span></span>
          </Link>
        ))}
      </div>

      <h2>Các chặng</h2>
      <ul className="finish-list card">
        {journey.stops.map((s, i) => {
          // Cùng màu và cùng chữ với bản đồ ở mép trang
          const tone = toneOf(s, journey)
          return (
            <li key={s.key} className={tone === 'todo' ? 'wait' : tone}>
              <Icon name={tone === 'done' ? 'check_circle' : tone === 'now' ? 'flag' : s.wait ? 'history' : 'remove_circle'} />
              {s.href ? <Link href={s.href}>{STOPS[i].title}</Link> : <span>{STOPS[i].title}</span>}
              <span className="small muted">{toneText(s, journey)}</span>
            </li>
          )
        })}
      </ul>
    </>
  )
}
