import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import KitForm from '@/components/KitForm'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import { loadProvinces, myArea } from '@/lib/sharing'
import { loadDesignPlan } from '@/lib/editor-data'
import { createKit } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Đăng bán bộ kit', robots: { index: false } }

export default async function NewKitPage({ searchParams }: { searchParams: Promise<{ recipe?: string }> }) {
  const sp = await searchParams
  const slug = String(sp.recipe ?? '')
  if (!/^[a-z0-9-]{1,200}$/.test(slug)) notFound()
  const { supabase, user, isPremium } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  const back = `/kits/new?recipe=${slug}`
  const eligible = r.status === 'published' && (r.visibility === 'public' || r.visibility === 'premium')

  const crumbs = (
    <nav className="crumbs small" aria-label="Đường dẫn">
      <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><Link href={`/recipes/${r.slug}#bo-kit`}>Bộ kit</Link><span aria-hidden="true">/</span><span>Đăng bán</span>
    </nav>
  )
  const head = (
    <header className="page-head">
      <h1>Đăng bán bộ kit cho “{r.title_vi}”</h1>
      <p className="lead">Bộ nguyên liệu cân sẵn theo đúng tỷ lệ công thức, để người mua về tự làm. Mỗi công thức có thể có nhiều bộ kit của nhiều thành viên.</p>
    </header>
  )

  if (!user) {
    return <article>{crumbs}{head}<p><Link className="btn pill" href={`/login?next=${encodeURIComponent(back)}`}>Đăng nhập để đăng bán</Link></p></article>
  }
  if (!isPremium) {
    return (
      <article>
        {crumbs}{head}
        <div className="card paywall">
          <strong>Đăng bán bộ kit dành cho thành viên gói Pro.</strong>
          <p className="small">Thành viên gói Miễn phí vẫn xem và đặt mua bộ kit của người khác. Nâng cấp Pro để đăng bán bộ kit cho công thức bạn làm thành thạo.</p>
          <Link className="btn pill" href="/nang-cap#goi" data-pro="kit" aria-haspopup="dialog">Nâng cấp Pro</Link>
        </div>
      </article>
    )
  }
  if (!eligible) {
    return <article>{crumbs}{head}<p className="notice">Chỉ đăng bộ kit cho công thức mở hoặc công thức Pro đã xuất bản.</p></article>
  }

  const [{ data: limit }, { count: selling }] = await Promise.all([
    supabase.rpc('kit_limit'),
    supabase.from('recipe_kits').select('id', { count: 'exact', head: true }).eq('seller_id', user.id).eq('status', 'open'),
  ])
  if (typeof limit === 'number' && (selling ?? 0) >= limit) {
    return (
      <article>
        {crumbs}{head}
        <div className="card paywall">
          <strong>Bạn đang bán {selling} bộ kit, đủ mức của gói Pro.</strong>
          <p className="small">Tạm dừng một bộ kit để đăng bộ mới, hoặc lên Business để bán không giới hạn.</p>
          <div className="row">
            <Link className="btn pill" href="/nang-cap#business">Xem gói Business</Link>
            <Link className="btn secondary pill" href="/cua-toi/don-hang?ban=1#bo-kit">Bộ kit của tôi</Link>
          </div>
        </div>
      </article>
    )
  }

  const [provinces, area, plan] = await Promise.all([loadProvinces(supabase), myArea(supabase, user.id), loadDesignPlan(supabase, r.id)])
  const seen = new Set<string>()
  const ingredients = r.phases.flatMap((p) => p.items.map((i) => i.ingredient)).filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
    .map((i) => ({ id: i.id, name_vi: i.name_vi, inci_name: i.inci_name }))

  return (
    <div className="layout-side">
      <article>
        {crumbs}
        <Flash />
        {head}
        {plan && <p className="notice">Đã điền sẵn theo kế hoạch bộ kit bạn lưu khi tạo công thức. Kiểm lại giá trước khi đăng.</p>}
        <div className="card">
          <KitForm
            action={createKit}
            provinces={provinces}
            ingredients={ingredients}
            area={area}
            defaultBatch={Number(r.default_batch_g ?? 100)}
            preset={plan ? {
              title: `Bộ kit ${r.title_vi}`.slice(0, 120), batch_g: plan.kit.batch_g, price_vnd: plan.kit_price,
              excluded_ids: plan.kit.excluded, includes_packaging: plan.kit.packaging > 0,
            } : undefined}
            hidden={{ recipe_id: r.id, slug: r.slug }}
            submit="Đăng bán bộ kit"
          />
        </div>
      </article>
      <aside className="side-panel">
        <div className="card panel tonal small">
          <h2 className="aside-title"><Icon name="warning" /> Cam kết của người bán</h2>
          <ul className="tight-list m-0">
            <li>Cân đúng tỷ lệ của phiên bản công thức đang xuất bản; ghi rõ nếu bạn thay nguyên liệu.</li>
            <li>Mỗi gói có nhãn tên INCI, khối lượng, hạn dùng; chất bảo quản và hoạt chất mạnh đóng riêng.</li>
            <li>Không quảng cáo công dụng chữa bệnh. Người mua tự làm theo hướng dẫn của công thức.</li>
            {r.visibility === 'premium' && <li>Công thức Pro: không in kèm tỷ lệ hay quy trình trong bộ kit; người mua xem công thức trên trang.</li>}
          </ul>
        </div>
      </aside>
    </div>
  )
}
