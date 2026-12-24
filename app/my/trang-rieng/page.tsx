import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import CopyLink from '@/components/CopyLink'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { CHANNELS, LINK_KINDS, suggestHandle, type Channel, type LinkKind } from '@/lib/member-page'
import { SITE_URL } from '@/lib/supabase/env'
import { getViewer } from '@/lib/supabase/server'
import { lastDays } from '@/lib/suppliers'
import { savePage } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Trang riêng', robots: { index: false } }

type Page = { handle: string; headline: string | null; links: Partial<Record<LinkKind, string>>; show_promo: boolean; hidden_reason: string | null }

export default async function MyPublicPage() {
  const { supabase, user, profile, isPremium } = await getViewer()
  if (!user) redirect('/login?next=/my/trang-rieng')
  const [{ data: row }, { data: visitRows }] = await Promise.all([
    supabase.from('member_pages').select('handle, headline, links, show_promo, hidden_reason').eq('member_id', user.id).maybeSingle(),
    supabase.from('member_page_visits').select('channel, visits').eq('member_id', user.id).gte('day', lastDays(30)[0]),
  ])
  const page = row as Page | null
  const visits = new Map<string, number>()
  for (const v of (visitRows ?? []) as { channel: string; visits: number }[]) visits.set(v.channel, (visits.get(v.channel) ?? 0) + v.visits)
  const total = [...visits.values()].reduce((n, x) => n + x, 0)
  const domain = SITE_URL.replace(/^https?:\/\//, '')
  const url = page ? `${SITE_URL}/@${page.handle}` : ''

  return (
    <>
      <header className="page-head">
        <h1>Trang riêng</h1>
        <p className="lead">Một địa chỉ dễ nhớ để đặt ở Facebook, TikTok, YouTube: gom công thức, bộ kit, khuyến mãi và mã giới thiệu của bạn.</p>
      </header>
      <Flash />
      {page?.hidden_reason && <p className="notice">Trang đang bị ẩn: {page.hidden_reason}. Bạn có thể <Link href="/my/appeals">kháng nghị</Link>.</p>}
      {!isPremium && (
        <p className="notice">{page ? 'Gói của bạn đã hết hạn nên khách chưa mở được trang. Tên địa chỉ vẫn được giữ cho bạn.' : 'Trang riêng dành cho gói Pro và Business.'} <Link href="/nang-cap">Xem các gói</Link></p>
      )}

      <div className="ref-grid">
        {page && (
          <section className="card panel stack">
            <h2>Địa chỉ của bạn</h2>
            <p className="ref-code page-url">{domain}/@{page.handle}</p>
            {isPremium && <p className="m-0"><a className="btn pill small-btn" href={`/@${page.handle}`}><Icon name="visibility" /> Xem trang</a></p>}
            <p className="small muted m-0">Mỗi kênh dùng một địa chỉ riêng để biết khách tới từ đâu. Lượt mở tính trong 30 ngày, tổng {total}.</p>
            <ul className="link-rows">
              {(Object.keys(CHANNELS) as Channel[]).map((c) => (
                <li key={c}>
                  <span><strong>{CHANNELS[c]}</strong><span className="small muted">{visits.get(c) ?? 0} lượt mở</span></span>
                  <CopyLink url={c === 'khac' ? url : `${url}?k=${c}`} label={`Sao chép địa chỉ cho ${CHANNELS[c]}`} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {(isPremium || page) && (
          <form action={savePage} className="card panel stack">
            <h2>{page ? 'Sửa trang' : 'Tạo trang'}</h2>
            <label className="field"><span>Tên địa chỉ, sau {domain}/@</span>
              <input name="handle" required minLength={3} maxLength={31} autoComplete="off" autoCapitalize="none" spellCheck={false} defaultValue={page?.handle ?? suggestHandle(profile?.display_name ?? '')} placeholder="tiem-cua-lan" /></label>
            {page && <p className="small muted m-0">Đổi tên thì địa chỉ cũ ngừng ngay, và người khác có thể đăng ký tên đó.</p>}
            <label className="field"><span>Giới thiệu một câu</span><input name="headline" maxLength={160} defaultValue={page?.headline ?? ''} placeholder="Bộ kit tự làm son dưỡng cho người mới" /></label>
            <div className="field-grid">
              {(Object.keys(LINK_KINDS) as LinkKind[]).map((k) => (
                <label key={k} className="field"><span>{LINK_KINDS[k]}</span><input name={k} type="url" maxLength={300} defaultValue={page?.links[k] ?? ''} placeholder="https://" /></label>
              ))}
            </div>
            <label className="check-line"><input type="checkbox" name="show_promo" defaultChecked={page?.show_promo ?? true} /> <span>Hiện mã giới thiệu và bộ kit của cửa hàng tôi đang tiếp thị</span></label>
            <p className="small muted m-0">Trang công khai cho mọi người, có tên hiển thị của bạn và tự ghi rõ bạn được hưởng hoa hồng.</p>
            <button className="btn pill" type="submit" disabled={!isPremium}>Lưu</button>
          </form>
        )}
      </div>
      <p className="small muted">Công cụ kiếm hoa hồng: <Link href="/my/gioi-thieu">mã giới thiệu gói Pro</Link>, <Link href="/my/tiep-thi">tiếp thị cho cửa hàng</Link>.</p>
    </>
  )
}
