import Empty from '@/components/Empty'
import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { redirect } from 'next/navigation'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getViewer } from '@/lib/supabase/server'
import { missingPrices } from '@/lib/journey-load'
import { loadApproved } from '@/lib/approved-ingredients'
import Flash from '@/components/Flash'
import { PRICE_STAT_SELECT, cheapestByIngredient, per100g, type PriceStat } from '@/lib/suppliers'
import PriceBulkBox from '@/components/PriceBulkBox'
import NeedPrices from '@/components/NeedPrices'
import PriceNameInput from '@/components/PriceNameInput'
import { ingLabel, type Matchable } from '@/lib/ingredient-names'
import { deletePrice, savePrices } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Bảng giá nguyên liệu', robots: { index: false } }

type Row = { ingredient_id: string; price_vnd: number; pack_g: number; supplier: string | null; updated_at: string; ingredient: { name_vi: string } | null }

/** Các nguyên liệu của một công thức chưa có giá; null khi không đọc được công thức (không có, riêng tư, hoặc công thức Pro chưa mở) */
async function loadNeed(supabase: SupabaseClient, slug: string) {
  const { data } = await supabase.from('recipes').select('slug, title_vi, recipe_items(position, ingredient:ingredients(id, name_vi, inci_name))').eq('slug', slug).maybeSingle()
  const r = data as unknown as { slug: string; title_vi: string; recipe_items: { position: number; ingredient: { id: string; name_vi: string; inci_name: string | null } | null }[] } | null
  if (!r?.recipe_items.length) return null
  const ings = new Map(r.recipe_items.flatMap((x) => (x.ingredient ? [[x.ingredient.id, x.ingredient] as const] : [])))
  const missing = await missingPrices(supabase, [...ings.keys()])
  return { slug: r.slug, title: r.title_vi, items: missing.map((id) => ings.get(id)!) }
}

const vnd = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`

export default async function PricesPage({ searchParams }: { searchParams: Promise<{ ing?: string; recipe?: string }> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/prices')
  const [{ data }, { data: ingData }, { data: ownData }, need] = await Promise.all([
    supabase.from('my_ingredient_prices').select('ingredient_id, price_vnd, pack_g, supplier, updated_at, ingredient:ingredients(name_vi)').order('updated_at', { ascending: false }),
    loadApproved(),
    // Nguyên liệu tự nhập của chính người dùng (từ tủ, công thức hoặc bảng giá) cũng khớp được theo tên
    supabase.from('ingredients').select('id, name_vi').eq('status', 'draft').eq('created_by', user.id),
    sp.recipe ? loadNeed(supabase, sp.recipe) : null,
  ])
  const rows = (data ?? []) as unknown as Row[]
  const ings = ingData
  const own = (ownData ?? []) as { id: string; name_vi: string }[]
  const custom: Matchable[] = own.map((i) => ({ id: i.id, label: i.name_vi, names: [i.name_vi], custom: true }))
  const libIds = new Set(ings.map((i) => i.id))
  const { data: commData } = rows.length
    ? await supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).in('ingredient_id', rows.map((r) => r.ingredient_id))
    : { data: [] }
  const community = cheapestByIngredient((commData ?? []) as PriceStat[])
  const compare = (r: Row) => {
    const c = community.get(r.ingredient_id)
    if (!c || !c.vndPerG) return null
    const diff = Math.round(((r.price_vnd / r.pack_g) / c.vndPerG - 1) * 100)
    return { c, diff }
  }
  const pricier = rows.filter((r) => (compare(r)?.diff ?? 0) >= 15)
  const presetIng = ings.find((i) => i.id === sp.ing)
  const preset = presetIng ? ingLabel(presetIng.name_vi, presetIng.inci_name) : ''

  return (
    <>
      <header className="page-head">
      <h1>Bảng giá nguyên liệu của tôi</h1>
      <p className="lead">Ghi giá và khối lượng gói bạn mua để trang công thức ước tính chi phí mỗi mẻ; chỉ bạn thấy bảng giá này.</p>
      </header>
      <Flash />

      {need && need.items.length > 0 && (
        <section className="card panel mb-m" id="gia-cong-thuc" aria-labelledby="gia-cong-thuc-h">
          <h2 id="gia-cong-thuc-h" className="aside-title"><Icon name="payments" /> Còn {need.items.length} nguyên liệu của “{need.title}” chưa có giá</h2>
          <p className="small muted m-0">Điền món nào bạn biết giá, món chưa biết cứ để trống.</p>
          <NeedPrices key={need.items.length} slug={need.slug} items={need.items} />
        </section>
      )}
      {need && need.items.length === 0 && (
        <div className="status-card mb-m" id="gia-cong-thuc">
          <Icon name="check_circle" />
          <p className="m-0">“{need.title}” đã có giá cho mọi nguyên liệu. <Link href={`/recipes/${need.slug}#muc-thanh-phan`}>Xem chi phí mẻ</Link> hoặc <Link href={`/recipes/${need.slug}/mua`}>đi chợ</Link>.</p>
        </div>
      )}

      <div className="layout-side">
      <div>
      <section className="card panel mb-m" id="nhap-hang-loat" aria-labelledby="nhap-hang-loat-h">
        <h2 id="nhap-hang-loat-h" className="aside-title"><Icon name="playlist_add" /> Thêm nhiều giá một lúc</h2>
        <form action={savePrices}>
          <PriceBulkBox custom={custom} />
        </form>
      </section>
      {pricier.length > 0 && (
        <div className="status-card mb-m">
          <Icon name="payments" />
          <p className="m-0">
            Có {pricier.length} nguyên liệu bạn đang mua đắt hơn giá cộng đồng từ 15% trở lên:{' '}
            {pricier.map((r, i) => (
              <span key={r.ingredient_id}>{i > 0 && ', '}<Link href={`/ingredients/${r.ingredient_id}#noi-mua`}>{r.ingredient?.name_vi ?? r.ingredient_id}</Link></span>
            ))}
            . Xem nơi bán rẻ hơn trên trang nguyên liệu.
          </p>
        </div>
      )}
      <div className="section-head"><h2>Đã ghi</h2><span className="count-pill">{rows.length}</span></div>
      {rows.length === 0 ? (
        <div className="empty-state"><Icon name="payments" /><p>Chưa có giá nào. Thêm giá ở khung bên để trang công thức ước tính chi phí mẻ.</p></div>
      ) : (
        <div className="table-wrap data-table"><table>
          <thead><tr><th>Nguyên liệu</th><th className="num">Giá gói</th><th className="num">Gói</th><th className="num">Mỗi gam</th><th className="num">Rẻ nhất cộng đồng</th><th>Nơi mua</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.ingredient_id}>
                <td>
                  {libIds.has(r.ingredient_id)
                    ? <Link className="row-title" href={`/ingredients/${r.ingredient_id}`}>{r.ingredient?.name_vi ?? r.ingredient_id}</Link>
                    : <><span className="row-title">{r.ingredient?.name_vi ?? r.ingredient_id}</span> <span className="chip names-new tiny">tự nhập</span></>}
                </td>
                <td className="num">{vnd(r.price_vnd)}</td>
                <td className="num">{Number(r.pack_g).toLocaleString('vi-VN')} g</td>
                <td className="num"><strong>{(r.price_vnd / r.pack_g).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} đ</strong></td>
                <td className="num">
                  {(() => {
                    const k = compare(r)
                    if (!k) return <Empty />
                    return (
                      <>
                        <Link className="mono" href={`/ingredients/${r.ingredient_id}#noi-mua`}>{per100g(k.c.vndPerG)}</Link>
                        <span className="small muted">/100 g</span>
                        <div className={`row-sub${k.diff >= 15 ? ' price-up' : k.diff <= -5 ? ' price-down' : ''}`}>
                          {k.diff > 0 ? `bạn mua đắt hơn ${k.diff}%` : k.diff < 0 ? `bạn mua rẻ hơn ${-k.diff}%` : 'ngang giá'}
                        </div>
                      </>
                    )
                  })()}
                </td>
                <td className="small supplier-cell">{r.supplier ?? ''}</td>
                <td className="right">
                  <form action={deletePrice}>
                    <input type="hidden" name="ingredient_id" value={r.ingredient_id} />
                    <button className="icon-btn" type="submit" aria-label={`Xoá giá ${r.ingredient?.name_vi ?? ''}`} title="Xoá"><Icon name="delete" /></button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      </div>

      <aside className="side-panel">
      <form action={savePrices} className="card panel review-form" id="them-gia">
        <h3 className="aside-title"><Icon name="add_circle" /> Thêm hoặc cập nhật một giá</h3>
        <label className="field">
          <span>Nguyên liệu</span>
          <PriceNameInput custom={custom.map((o) => o.label)} preset={preset} />
        </label>
        <div className="form-row">
          <label className="field"><span>Giá gói (đồng)</span><input name="price_vnd" required inputMode="numeric" placeholder="120000" /></label>
          <label className="field"><span>Khối lượng (g)</span><input name="pack_g" required inputMode="decimal" placeholder="500" /></label>
        </div>
        <label className="field"><span>Nơi mua <span className="muted">(không bắt buộc)</span></span><input name="supplier" maxLength={120} /></label>
        <p className="tiny muted m-0">Tên chưa có trong thư viện vẫn lưu được, dưới dạng nguyên liệu tự nhập.</p>
        <button className="btn" type="submit">Lưu giá</button>
      </form>
      </aside>
      </div>
    </>
  )
}
