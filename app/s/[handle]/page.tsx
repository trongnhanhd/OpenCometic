import type { Metadata } from 'next'
import Link from '@/components/Link'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import ShopOffers from '@/components/ShopOffers'
import { initials } from '@/lib/forum'
import { fmtBatch, kitPrice } from '@/lib/kits'
import { CATEGORY, label } from '@/lib/labels'
import { CHANNELS, HANDLE, LINK_KINDS, type LinkKind, type MemberPage } from '@/lib/member-page'
import { loadOffers } from '@/lib/shops'
import { getViewer } from '@/lib/supabase/server'
import { categoryIcon } from '@/lib/tile-icons'
import { hidePage } from './actions'

// Trang riêng của thành viên, khách mở bằng địa chỉ /@ten (next.config.ts chuyển về đây)
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ handle: string }>; searchParams: Promise<{ k?: string }> }

const load = cache(async (raw: string) => {
  const handle = raw.toLowerCase()
  if (!HANDLE.test(handle)) return null
  const { supabase } = await getViewer()
  const { data } = await supabase.rpc('member_page', { p_handle: handle })
  return ((data ?? []) as MemberPage[])[0] ?? null
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).handle)
  if (!p) return { title: 'Không tìm thấy' }
  const title = p.shop ?? p.display_name
  const description = p.headline ?? p.bio ?? `Công thức và bộ kit tự làm mỹ phẩm của ${title}`
  return { title, description, alternates: { canonical: `/@${p.handle}` }, openGraph: { title, description, url: `/@${p.handle}` }, robots: p.live ? undefined : { index: false } }
}

type KitRow = { id: number; title: string; price_vnd: number; batch_g: number }

function KitCards({ kits, href }: { kits: KitRow[]; href: (id: number) => string }) {
  return (
    <ul className="offer-grid">
      {kits.map((k) => (
        <li key={k.id} className="card offer-card">
          <strong>{k.title}</strong>
          <div className="offer-facts"><span className="mono">{fmtBatch(k.batch_g)}</span><strong className="mono">{kitPrice(k)}</strong></div>
          {/* Liên kết tiếp thị đếm lượt khi mở nên không được tải trước */}
          <a className="btn pill small-btn" href={href(k.id)}><Icon name="shopping_cart" /> Xem bộ kit</a>
        </li>
      ))}
    </ul>
  )
}

export default async function MemberPublicPage({ params, searchParams }: Props) {
  const p = await load((await params).handle)
  if (!p) notFound()
  const { k } = await searchParams
  const { supabase, user, isStaff } = await getViewer()
  const mine = user?.id === p.member_id
  const h = await headers()
  const real = !/bot|crawl|spider|preview|facebookexternalhit/i.test(h.get('user-agent') ?? '') && h.get('sec-fetch-dest') !== 'empty'
  const [{ data: recipeRows }, { data: kitRows }, offers] = await Promise.all([
    supabase.from('recipes').select('id, slug, title_vi, category').eq('author_id', p.member_id).eq('status', 'published').in('visibility', ['public', 'premium']).order('updated_at', { ascending: false }).limit(12),
    supabase.from('recipe_kits').select('id, title, price_vnd, batch_g').eq('seller_id', p.member_id).eq('status', 'open').order('created_at', { ascending: false }).limit(12),
    p.business ? loadOffers(supabase, p.member_id) : Promise.resolve([]),
    real && !mine ? supabase.rpc('visit_member_page', { p_handle: p.handle, p_channel: typeof k === 'string' ? k : 'khac' }) : null,
  ])
  const recipes = (recipeRows ?? []) as { id: string; slug: string; title_vi: string; category: string }[]
  const kits = (kitRows ?? []) as KitRow[]
  const links = Object.entries(p.links) as [LinkKind, string][]
  const name = p.shop ?? p.display_name
  const promoting = p.promoting ?? []
  // Đi qua đây để khách chưa đăng nhập xem được bộ kit
  const kitHref = (id: number) => `/s/${p.handle}/kit/${id}${typeof k === 'string' && k in CHANNELS ? `?k=${k}` : ''}`

  return (
    <article>
      <header className="profile-hero">
        <span className="avatar huge" aria-hidden="true">{initials(name)}</span>
        <div className="profile-main">
          <h1>{name}</h1>
          <p className="small muted m-0">@{p.handle}{p.shop && p.shop !== p.display_name && <>, {p.display_name}</>}</p>
          {p.expert_title && <div className="chips"><span className="chip big"><Icon name="verified" /> Chuyên gia: {p.expert_title}</span></div>}
          {(p.headline ?? p.bio) && <p className="lead prewrap">{p.headline ?? p.bio}</p>}
          {links.length > 0 && (
            <div className="promo-acts mt-s">
              {links.map(([kind, url]) => <a key={kind} className="btn secondary pill small-btn" href={url} target="_blank" rel="nofollow ugc noopener">{LINK_KINDS[kind]}</a>)}
            </div>
          )}
        </div>
        <div className="profile-actions">
          {mine ? <Link className="btn pill small-btn" href="/my/trang-rieng"><Icon name="edit" /> Sửa trang</Link> : <Link className="small" href={`/u/${p.member_id}`}>Hồ sơ đóng góp</Link>}
        </div>
      </header>
      <Flash />
      {!p.live && <p className="notice">{p.hidden_reason ? <>Trang đang bị ẩn: {p.hidden_reason}</> : 'Gói đã hết hạn nên khách chưa mở được trang này.'}</p>}

      <ShopOffers offers={offers} showChannel kitHref={kitHref} />

      {kits.length > 0 && <section className="mb-l"><h2>Bộ kit đang bán</h2><KitCards kits={kits} href={kitHref} /></section>}

      {promoting.map((s) => (
        <section key={s.code} className="mb-l">
          <h2>Giới thiệu từ {s.shop}</h2>
          <KitCards kits={s.kits} href={(id) => `/tl/${s.code}?k=${id}`} />
        </section>
      ))}

      {recipes.length > 0 && (
        <section>
          <h2>Công thức</h2>
          <div className="tile-grid">
            {recipes.map((r) => (
              <Link key={r.id} className="shortcut" href={`/recipes/${r.slug}`}>
                <Icon name={categoryIcon(r.category)} />
                <span><strong>{r.title_vi}</strong><span className="small muted">{label(CATEGORY, r.category)}</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {p.referral_code && (
        <div className="card tonal cta-strip">
          <Icon name="auto_awesome" />
          <p>Dùng mã <strong>{p.referral_code}</strong> để được giảm {p.referral_pct}% lần mua gói Pro đầu tiên.</p>
          <a className="btn pill secondary" href={`/nang-cap?ma=${p.referral_code}`}>Xem gói Pro</a>
        </div>
      )}
      {p.business && p.commission_pct && <p className="small muted">Muốn bán cùng {name}? Cửa hàng trả {p.commission_pct}% hoa hồng cho <Link href="/my/tiep-thi">người tiếp thị</Link>.</p>}
      {(promoting.length > 0 || p.referral_code) && <p className="small muted">{p.display_name} được hưởng hoa hồng khi bạn mua qua liên kết hoặc mã trên trang này.</p>}
      {kits.length + promoting.length + recipes.length === 0 && <div className="empty-state"><Icon name="science" /><p>Chưa có công thức hay bộ kit nào.</p></div>}

      {isStaff && !mine && (
        <form action={hidePage} className="promo-form">
          <input type="hidden" name="handle" value={p.handle} />
          {p.hidden_reason
            ? <button className="btn secondary pill" type="submit">Hiện lại trang</button>
            : <><label className="field"><span>Lý do ẩn trang</span><input name="reason" required maxLength={300} /></label><button className="btn secondary pill" type="submit">Ẩn trang</button></>}
        </form>
      )}
    </article>
  )
}
