import Link from 'next/link'
import Icon from '@/components/Icon'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { PRICE_STAT_SELECT, cheapestByIngredient, per100g, type PriceStat } from '@/lib/suppliers'
import PriceBulkBox from '@/components/PriceBulkBox'
import { ingLabel, type Matchable } from '@/lib/ingredient-names'
import { deletePrice, savePrices } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Bảng giá nguyên liệu', robots: { index: false } }

type Row = { ingredient_id: string; price_vnd: number; pack_g: number; supplier: string | null; updated_at: string; ingredient: { name_vi: string } | null }

const vnd = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`

export default async function PricesPage({ searchParams }: { searchParams: Promise<{ ing?: string }> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/prices')
  const [{ data }, { data: ingData }] = await Promise.all([
    supabase.from('my_ingredient_prices').select('ingredient_id, price_vnd, pack_g, supplier, updated_at, ingredient:ingredients(name_vi)').order('updated_at', { ascending: false }),
    supabase.from('ingredients').select('id, name_vi, inci_name, name_en').eq('status', 'approved').order('name_vi'),
  ])
  const rows = (data ?? []) as unknown as Row[]
  const ings = (ingData ?? []) as { id: string; name_vi: string; inci_name: string; name_en: string | null }[]
  // Nguyên liệu tự nhập của chính người dùng (từ tủ, công thức hoặc bảng giá) cũng khớp được theo tên
  const { data: ownData } = await supabase.from('ingredients').select('id, name_vi').eq('status', 'draft').eq('created_by', user.id)
  const own = (ownData ?? []) as { id: string; name_vi: string }[]
  const options: Matchable[] = [
    ...ings.map((i) => ({ id: i.id, label: ingLabel(i.name_vi, i.inci_name), inci: i.inci_name, names: [i.name_vi, i.name_en ?? ''].filter(Boolean) })),
    ...own.map((i) => ({ id: i.id, label: i.name_vi, names: [i.name_vi], custom: true })),
  ]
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
  const preset = options.find((o) => o.id === sp.ing && !o.custom)?.label ?? ''

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Bảng giá</span></nav>
      <header className="page-head">
      <h1>Bảng giá nguyên liệu của tôi</h1>
      <p className="lead">
        Ghi giá bạn mua mỗi nguyên liệu (giá cả gói và khối lượng gói). Trang công thức sẽ ước tính chi phí mẻ theo bảng giá này. Chỉ bạn thấy
        bảng giá của mình.
      </p>
      </header>
      <Flash />

      <div className="layout-side">
      <div>
      <section className="card panel mb-m" id="nhap-hang-loat" aria-labelledby="nhap-hang-loat-h">
        <h2 id="nhap-hang-loat-h" className="aside-title"><Icon name="playlist_add" /> Thêm nhiều giá một lúc</h2>
        <form action={savePrices}>
          <PriceBulkBox options={options} />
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
                    if (!k) return <span className="muted">—</span>
                    return (
                      <>
                        <Link className="mono" href={`/ingredients/${r.ingredient_id}#noi-mua`}>{per100g(k.c.vndPerG)}</Link>
                        <span className="small muted"> / 100 g</span>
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
        <datalist id="price-ing-options">{options.map((o) => <option key={o.id} value={o.label} />)}</datalist>
        <label className="field">
          <span>Nguyên liệu</span>
          <input name="name" list="price-ing-options" required autoComplete="off" maxLength={120} defaultValue={preset}
            placeholder="Gõ tên tiếng Việt, tiếng Anh hoặc INCI" />
        </label>
        <div className="form-row">
          <label className="field"><span>Giá gói (đồng)</span><input name="price_vnd" required inputMode="numeric" placeholder="120000" /></label>
          <label className="field"><span>Khối lượng (g)</span><input name="pack_g" required inputMode="decimal" placeholder="500" /></label>
        </div>
        <label className="field"><span>Nơi mua <span className="muted">(không bắt buộc)</span></span><input name="supplier" maxLength={120} /></label>
        <p className="tiny muted m-0">Tên chưa có trong thư viện vẫn lưu được, dưới dạng nguyên liệu tự nhập.</p>
        <button className="btn pill" type="submit">Lưu giá</button>
      </form>
      </aside>
      </div>
    </>
  )
}
