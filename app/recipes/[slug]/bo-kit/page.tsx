import type { Metadata } from 'next'
import Form from 'next/form'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import RecipeJourney from '@/components/journey/RecipeJourney'
import { KIT_MAX_G, KIT_MIN_G, KIT_SIZES, fmtG, needText, packText, type KitOrder, type KitQuote } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { paymentConfigured } from '@/lib/payment'
import { loadRecipe } from '@/lib/recipes'
import { loadProvinces, myArea } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'
import KitCheckout from './KitCheckout'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Mua bộ kit nguyên liệu', robots: { index: false } }

export default async function RecipeKitPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ g?: string; dc?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const { supabase, user, isPremium, isStaff } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r || r.status !== 'published') notFound()
  const path = `/recipes/${r.slug}/bo-kit`
  const typed = Number(String(sp.g ?? '').replace(',', '.'))
  const grams = typed >= KIT_MIN_G && typed <= KIT_MAX_G ? Math.round(typed * 100) / 100 : KIT_SIZES[0]
  const equipment = sp.dc === '1'
  const href = (g: number, dc: boolean) => `${path}?g=${g}${dc ? '&dc=1' : ''}`
  if (!user) redirect(`/login?next=${encodeURIComponent(href(grams, equipment))}`)

  const head = (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/">Công thức</Link><span aria-hidden="true">/</span><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Mua bộ kit</span>
      </nav>
      <RecipeJourney slug={r.slug} />
    </>
  )
  if (r.visibility === 'premium' && !isPremium && !isStaff && r.author_id !== user.id) {
    return (
      <article>
        {head}
        <header className="page-head"><h1>Mua bộ kit nguyên liệu</h1></header>
        <div className="card paywall">
          <strong>Bộ kit của công thức Pro dành cho thành viên Pro.</strong>
          <p className="small">Lượng từng món trong bộ kit cho biết tỷ lệ của công thức, nên chỉ thành viên Pro xem và đặt được.</p>
          <Link className="btn pill" href="/nang-cap#goi">Nâng cấp Pro</Link>
        </div>
      </article>
    )
  }

  const [{ data, error }, provinces, area, { data: lastRow }] = await Promise.all([
    supabase.rpc('generate_recipe_kit', { p_recipe_id: r.id, p_batch_size_gram: grams, p_include_equipment: equipment }),
    loadProvinces(supabase),
    myArea(supabase, user.id),
    // Điền sẵn thông tin giao hàng của đơn gần nhất
    supabase.from('kit_orders').select('recipient, phone, province, address, payment_method').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ])
  const kit = data as KitQuote | null
  const last = lastRow as Pick<KitOrder, 'recipient' | 'phone' | 'province' | 'address' | 'payment_method'> | null
  const unsold = kit?.items.filter((i) => !i.sellable) ?? []
  const short = kit?.items.filter((i) => i.sellable && !i.in_stock) ?? []
  const pays: KitOrder['payment_method'][] = paymentConfigured() ? ['VIETQR', 'COD'] : ['COD']
  const custom = !KIT_SIZES.includes(grams)

  return (
    <article>
      {head}
      <header className="page-head">
        <h1>Mua bộ kit nguyên liệu</h1>
        <p className="lead">Đủ nguyên liệu để làm mẻ <strong>{fmtG(grams)}</strong> “{r.title_vi}”.</p>
        <div className="chips shop-batch" role="group" aria-label="Cỡ mẻ">
          {KIT_SIZES.map((g) => <Link key={g} className={`chip big${g === grams ? ' active' : ''}`} aria-current={g === grams ? 'true' : undefined} href={href(g, equipment)} replace scroll={false}>{g} g</Link>)}
          <Form action={path} replace scroll={false} className="chips">
            {equipment && <input type="hidden" name="dc" value="1" />}
            <label className="field inline-field"><span className="sr-only">Cỡ mẻ khác (g)</span><input key={grams} name="g" type="number" min={KIT_MIN_G} max={KIT_MAX_G} step="any" required defaultValue={custom ? grams : ''} placeholder="Khác (g)" className="input-xs kit-size" /></label>
            <button className="btn secondary pill small-btn" type="submit">Tính</button>
          </Form>
        </div>
      </header>

      {error || !kit ? <p className="error">{error?.message ?? 'Chưa tính được bộ kit. Hãy tải lại trang.'}</p> : (
        <div className="layout-side">
          <section>
            <div className="section-head"><h2>Trong bộ kit</h2><span className="count-pill">{kit.items.length} món</span></div>
            <div className="table-wrap data-table"><table className="kit-table">
              <thead><tr><th>Món</th><th className="num">Cần</th><th className="num">Bạn nhận</th><th className="num">Tiền</th></tr></thead>
              <tbody>
                {kit.items.map((i) => (
                  <tr key={`${i.kind}-${i.id}`}>
                    <td>
                      <Link className="row-title" href={i.kind === 'ingredient' ? `/ingredients/${i.id}` : `/equipment#${i.id}`}>{i.name_vi}</Link>
                      <div className="row-sub">{i.kind === 'ingredient' ? i.inci_name : 'Dụng cụ'}{!i.sellable ? <strong className="kit-out"> Chưa bán</strong> : !i.in_stock && <strong className="kit-out"> Không đủ hàng</strong>}</div>
                    </td>
                    <td className="num" data-label="Cần">{needText(i.needed_gram)}</td>
                    <td className="num" data-label="Bạn nhận">{i.sellable ? packText(i) : '–'}</td>
                    <td className="num" data-label="Tiền">{i.sellable ? formatVnd(i.line_total_vnd!) : '–'}</td>
                  </tr>
                ))}
              </tbody>
              {kit.total_vnd != null && (
                <tfoot>
                  <tr><td colSpan={3}>Tiền hàng</td><td className="num">{formatVnd(kit.goods_total_vnd!)}</td></tr>
                  <tr><td colSpan={3}>Phí gửi</td><td className="num">{kit.ship_fee_vnd ? formatVnd(kit.ship_fee_vnd) : 'Miễn phí'}</td></tr>
                  <tr className="kit-total"><th scope="row" colSpan={3}>Tổng cộng</th><td className="num"><strong>{formatVnd(kit.total_vnd)}</strong></td></tr>
                </tfoot>
              )}
            </table></div>
            <p className="chips"><Link className={`chip big${equipment ? ' active' : ''}`} href={href(grams, !equipment)} replace scroll={false}><Icon name={equipment ? 'check_circle' : 'add_circle'} /> {equipment ? 'Đã kèm dụng cụ, bấm để bỏ' : 'Thêm dụng cụ cơ bản'}</Link></p>
            {equipment && !kit.items.some((i) => i.kind === 'equipment') && <p className="small">Chưa bán dụng cụ nào của công thức này. Bộ kit chỉ gồm nguyên liệu.</p>}
            <p className="small muted">
              Mỗi món đóng theo gói nên có thể dư một ít cho lần sau. Cân lại trước khi pha.
              {kit.self_prepared.map((w) => ` ${w.name_vi} (${fmtG(w.needed_gram)}) không có trong bộ kit, bạn tự chuẩn bị.`)}
            </p>
          </section>

          <aside>
            {kit.available ? (
              <KitCheckout slug={r.slug} recipeId={r.id} grams={grams} equipment={equipment} total={kit.total_vnd!} provinces={provinces} pays={pays}
                last={{ recipient: last?.recipient ?? '', phone: last?.phone ?? '', province: last?.province ?? area ?? '', address: last?.address ?? '', payment: last?.payment_method ?? '' }} />
            ) : (
              <div className="card side-panel">
                <h2 className="aside-title"><Icon name="inventory_2" /> Chưa đặt được bộ này</h2>
                {unsold.length > 0
                  ? <p>Chưa bán: {unsold.map((i) => i.name_vi).join(', ')}.</p>
                  : short.length > 0 ? <p>Không đủ hàng cho mẻ {fmtG(grams)}: {short.map((i) => i.name_vi).join(', ')}. Hãy thử cỡ mẻ nhỏ hơn{short.some((i) => i.kind === 'equipment') && ' hoặc bỏ dụng cụ'}.</p>
                    : <p>Công thức này chưa có nguyên liệu nào để đóng bộ kit.</p>}
                <Link className="btn secondary pill block" href={`/recipes/${r.slug}/mua?g=${grams}`}>Tự đi chợ nguyên liệu</Link>
              </div>
            )}
          </aside>
        </div>
      )}
    </article>
  )
}
