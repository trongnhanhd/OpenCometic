import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import { plainPattern } from '@/lib/search'
import Icon from '@/components/Icon'
import { PRICE_STAT_SELECT, cheapestByIngredient, per100g, type PriceStat } from '@/lib/suppliers'
import { ING_FUNCTION, ING_PHASE, avg, doseRange, fnLabel, type LibraryIngredient, type ReviewStats } from '@/lib/ingredients'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Thư viện nguyên liệu',
  description: 'Nguyên liệu mỹ phẩm dùng trong công thức OpenCosmetic: chức năng, liều thường dùng, giới hạn pháp lý, cảnh báo và đánh giá của thành viên.',
}

type SP = { q?: string; fn?: string; sold?: string; sort?: string }
const SORTS: Record<string, string> = { name: 'Tên A–Z', price: 'Giá thấp trước', rating: 'Đánh giá cao trước', sellers: 'Nhiều nơi bán' }

export default async function IngredientsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase } = await getViewer()
  const q = (sp.q ?? '').trim().slice(0, 100)
  const fn = sp.fn && sp.fn in ING_FUNCTION ? sp.fn : null
  const sold = sp.sold === '1'
  const sort = sp.sort && sp.sort in SORTS ? sp.sort : 'name'

  let query = supabase
    .from('ingredients')
    .select('id, name_vi, name_en, inci_name, functions, phase_hint, typical_use_min, typical_use_max, allergens, is_vegan')
    .eq('status', 'approved')
    .order('name_vi')
  if (q) {
    query = query.ilike('search_plain', plainPattern(q))
  }
  if (fn) query = query.contains('functions', [fn])

  const [{ data, error }, { data: statData }, { data: priceData }, { data: sellerData }] = await Promise.all([
    query,
    supabase.from('ingredient_review_stats').select('ingredient_id, review_count, avg_stars'),
    supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT),
    supabase.from('supplier_ingredients').select('ingredient_id'),
  ])
  const stats = new Map(((statData ?? []) as ReviewStats[]).map((s) => [s.ingredient_id, s]))
  const cheapest = cheapestByIngredient((priceData ?? []) as PriceStat[])
  const sellers = new Map<string, number>()
  for (const r of (sellerData ?? []) as { ingredient_id: string }[]) sellers.set(r.ingredient_id, (sellers.get(r.ingredient_id) ?? 0) + 1)
  const all = (data ?? []) as LibraryIngredient[]
  const items = all.filter((i) => !sold || (sellers.get(i.id) ?? 0) > 0)
  const big = Number.MAX_SAFE_INTEGER
  if (sort === 'price') items.sort((a, b) => (cheapest.get(a.id)?.vndPerG ?? big) - (cheapest.get(b.id)?.vndPerG ?? big))
  if (sort === 'rating') items.sort((a, b) => Number(stats.get(b.id)?.avg_stars ?? 0) - Number(stats.get(a.id)?.avg_stars ?? 0))
  if (sort === 'sellers') items.sort((a, b) => (sellers.get(b.id) ?? 0) - (sellers.get(a.id) ?? 0))
  const href = (over: Partial<SP>) => {
    const u = new URLSearchParams()
    const m = { q: q || undefined, fn: fn ?? undefined, sold: sold ? '1' : undefined, sort: sort === 'name' ? undefined : sort, ...over }
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, String(v))
    const s = u.toString()
    return `/ingredients${s ? `?${s}` : ''}`
  }

  return (
    <div className="layout-side">
      <div>
        <header className="page-head">
          <h1>Thư viện nguyên liệu</h1>
          <p className="lead">
            Tra cứu chức năng, liều thường dùng, pha thêm vào và cảnh báo an toàn của các nguyên liệu đã được duyệt. Thành viên chấm sao
            và chia sẻ kinh nghiệm dùng, nơi mua cho từng nguyên liệu.
          </p>
        </header>

        <div className="filter-panel">
          <form method="get" action="/ingredients" className="filter-top">
            {fn && <input type="hidden" name="fn" value={fn} />}
            {sold && <input type="hidden" name="sold" value="1" />}
            {sort !== 'name' && <input type="hidden" name="sort" value={sort} />}
            <label className="search-pill">
              <Icon name="search" />
              <input type="search" name="q" defaultValue={q} placeholder="Tìm theo tên tiếng Việt, tiếng Anh hoặc INCI" aria-label="Tìm nguyên liệu" />
            </label>
            {!error && <span className="count-pill"><Icon name="biotech" /> {items.length} nguyên liệu</span>}
          </form>
          <div className="chips">
            <Link className={`chip big${!fn ? ' active' : ''}`} href={href({ fn: undefined })}>Tất cả</Link>
            {Object.entries(ING_FUNCTION).map(([k, v]) => (
              <Link key={k} className={`chip big${fn === k ? ' active' : ''}`} href={href({ fn: k })}>{v}</Link>
            ))}
          </div>
          <div className="chips mt-s" role="group" aria-label="Lọc và sắp xếp">
            <Link className={`chip${sold ? ' active' : ''}`} href={href({ sold: sold ? undefined : '1' })}>
              <Icon name="storefront" /> Có nơi bán
            </Link>
            <span className="small muted chip-label">Sắp xếp:</span>
            {Object.entries(SORTS).map(([k, v]) => (
              <Link key={k} className={`chip${sort === k ? ' active' : ''}`} href={href({ sort: k === 'name' ? undefined : k })}>{v}</Link>
            ))}
          </div>
          {(fn || q || sold) && (
            <p className="small muted mt-s">
              {[fn ? `Chức năng: ${fnLabel(fn)}` : '', q ? `khớp “${q}”` : '', sold ? 'có nơi bán' : ''].filter(Boolean).join(' · ')} · <Link href="/ingredients">Bỏ lọc</Link>
            </p>
          )}
        </div>

        {error && <p className="error">Không tải được thư viện: {error.message}</p>}
        {!error && items.length === 0 && (
          <div className="empty-state">
            <Icon name="biotech" />
            <p>Không có nguyên liệu nào khớp.</p>
            <p className="small"><Link href="/ingredients/propose">Đề xuất thêm nguyên liệu này</Link></p>
          </div>
        )}

        {items.length > 0 && (
          <div className="table-wrap data-table">
            <table>
              <thead>
                <tr><th>Tên INCI và chức năng</th><th className="num">Liều dùng</th><th>Pha</th><th className="num">Giá / 100 g</th><th>Đánh giá</th></tr>
              </thead>
              <tbody>
                {items.map((i) => {
                  const s = stats.get(i.id)
                  const c = cheapest.get(i.id)
                  const n = sellers.get(i.id) ?? 0
                  return (
                    <tr key={i.id}>
                      <td>
                        <Link className="row-title" href={`/ingredients/${i.id}`}>{i.name_vi}</Link>
                        <div className="row-sub">{i.inci_name}{i.functions.length ? ` · ${i.functions.map(fnLabel).join(', ')}` : ''}</div>
                      </td>
                      <td className="num">{doseRange(i.typical_use_min, i.typical_use_max) || <span className="muted">—</span>}</td>
                      <td>{i.phase_hint ? ING_PHASE[i.phase_hint] ?? i.phase_hint : <span className="muted">—</span>}</td>
                      <td className="num">
                        {c ? (
                          <>
                            <span className="mono">từ {per100g(c.vndPerG)}</span>
                            <div className="row-sub">{n} nơi bán</div>
                          </>
                        ) : n > 0 ? (
                          <span className="muted small">{n} nơi bán, chưa có giá</span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td className="mono">{s?.review_count ? <>★ {avg(s.avg_stars)} <span className="muted">({s.review_count})</span></> : <span className="muted">Chưa có</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted small">
          Liều thường dùng là khoảng tham khảo trong công thức tự làm, không thay cho giới hạn pháp lý.
        </p>
      </div>

      <aside className="side-panel">
        <div className="panel">
          <div className="panel-head">
            <span className="spark"><Icon name="compare_arrows" /></span>
            <div>
              <h2>Kiểm tra kết hợp</h2>
              <p className="small muted">Khoảng pH chung, cặp nên tránh và lưu ý cấu trúc</p>
            </div>
          </div>
          <p className="small">Chọn nhiều nguyên liệu để xem chúng có dùng chung trong một công thức được không trước khi pha.</p>
          <Link className="btn pill block" href="/ingredients/check">Mở công cụ kiểm tra</Link>
          <hr />
          <h3>Tra cứu thêm</h3>
          <ul className="tool-list">
            <li><Link href="/giai-ma-nhan"><Icon name="verified" /> Giải mã nhãn: danh mục INCI hơn 2700 chất</Link></li>
            <li><Link href="/suppliers"><Icon name="storefront" /> Nơi mua nguyên liệu</Link></li>
            <li><Link href="/ingredients/compare"><Icon name="compare_arrows" /> So sánh nguyên liệu</Link></li>
            <li><Link href="/shopping"><Icon name="storefront" /> Giỏ đi chợ nhiều công thức</Link></li>
            <li><Link href="/ingredients/propose"><Icon name="add_circle" /> Đề xuất nguyên liệu mới</Link></li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
