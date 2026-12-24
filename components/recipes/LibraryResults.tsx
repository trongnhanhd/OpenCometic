import Link from 'next/link'
import Icon from '@/components/Icon'
import { CATEGORY, DIFFICULTY, PRODUCT_TYPE, SKIN_TYPE, label } from '@/lib/labels'
import { regionName } from '@/lib/legal'
import { filtersHref, isFiltered, type LibraryFilters } from '@/lib/library-filters'
import { foldVi, plainPatterns } from '@/lib/search'
import { verdictClass } from '@/lib/skin'
import { getViewer } from '@/lib/supabase/server'
import { categoryIcon } from '@/lib/tile-icons'

/** Mỗi lần hiện thêm bao nhiêu công thức */
export const LIBRARY_PAGE = 12

type Fit = { recipe_id: string; score: number; verdict: string }
type Row = {
  recipe_id: string; rating_avg: number | null; rating_count: number; make_count: number
  recipe: {
    id: string; slug: string; title_vi: string; title_en: string | null; description_vi: string | null
    category: string; product_type: string; difficulty: string; allergen_flags: string[]; target_regions: string[]
  }
}

/** Danh sách công thức khớp bộ lọc, nguyên liệu khớp từ khoá và nút xem thêm */
export default async function LibraryResults({ filters, size }: { filters: LibraryFilters; size: number }) {
  const { supabase, isStaff } = await getViewer()
  const { q, da: skin } = filters
  const listRecipes = async () => {
    // Lọc theo loại da: chỉ giữ công thức từ mức "Cân nhắc" trở lên, xếp điểm cao trước
    const fit = new Map<string, Fit>()
    if (skin) {
      const { data } = await supabase.rpc('recipes_for_skin', { p_skin: skin, p_limit: 200 })
      for (const f of (data ?? []) as Fit[]) if (f.score >= 50) fit.set(f.recipe_id, f)
    }
    // recipe_facets gom sẵn mọi trường lọc và điểm đánh giá, có chỉ mục riêng; phần chữ lấy từ recipes trong cùng lần đọc
    let query = supabase
      .from('recipe_facets')
      .select(
        'recipe_id, rating_avg, rating_count, make_count, recipe:recipes!inner(id, slug, title_vi, title_en, description_vi, category, product_type, difficulty, allergen_flags, target_regions)',
        { count: 'exact' },
      )
      .eq('is_pro', false)
    if (q) query = query.ilikeAnyOf('recipe.search_plain', plainPatterns(q))
    if (filters.category) query = query.eq('category', filters.category)
    if (filters.difficulty) query = query.eq('difficulty', filters.difficulty)
    if (filters.kv.length) query = query.contains('target_regions', filters.kv)
    if (filters.tag.length) query = query.contains('tags', filters.tag)
    if (skin) query = query.in('recipe_id', [...fit.keys()])
    // Điểm ★ trung bình: chưa có đánh giá xếp cuối; hoà thì nhiều đánh giá hơn trước
    if (filters.sort === 'diem') query = query.order('rating_avg', { ascending: false, nullsFirst: false }).order('rating_count', { ascending: false })
    query = query.order('title_vi').order('recipe_id')
    // Điểm hợp da không nằm trong bảng nên đọc hết (tối đa 200) rồi mới xếp
    const { data, error, count } = await (skin ? query : query.range(0, size - 1))
    const rows = (data ?? []) as unknown as Row[]
    if (skin && filters.sort !== 'diem') rows.sort((a, b) => fit.get(b.recipe_id)!.score - fit.get(a.recipe_id)!.score)
    return { shown: rows.slice(0, size), total: count ?? rows.length, error, fit }
  }

  const [{ shown, total, error, fit }, { data: ingData, count: ingCount }] = await Promise.all([
    listRecipes(),
    q ? supabase.from('ingredients').select('id, name_vi, inci_name', { count: 'exact' }).eq('status', 'approved').ilikeAnyOf('search_plain', plainPatterns(q)).order('name_vi').limit(200) : Promise.resolve({ data: [], count: 0 }),
  ])
  // Tên bắt đầu bằng từ khoá lên trước, rồi tên ngắn (gần đúng ý nhất) trước tên dài
  const key = foldVi(q)
  const starts = (i: { name_vi: string; inci_name: string }) => (foldVi(i.name_vi).startsWith(key) || foldVi(i.inci_name).startsWith(key) ? 0 : 1)
  const ings = ((ingData ?? []) as { id: string; name_vi: string; inci_name: string }[])
    .sort((a, b) => starts(a) - starts(b) || a.name_vi.length - b.name_vi.length)
    .slice(0, 6)
  const filtered = isFiltered(filters)

  return (
    <div>
      {!error && filtered && (
        <p className="small home-count" role="status">Tìm thấy <strong>{total}</strong> công thức.</p>
      )}

      {ings.length > 0 && (
        <section className="home-ings" aria-labelledby="nguyen-lieu-khop">
          <h2 id="nguyen-lieu-khop"><Icon name="biotech" /> Nguyên liệu khớp “{q}”</h2>
          <div className="chips">
            {ings.map((i) => <Link key={i.id} className="chip big" href={`/ingredients/${encodeURIComponent(i.id)}`} title={i.inci_name}>{i.name_vi}</Link>)}
            {(ingCount ?? 0) > ings.length && <Link className="chip big" href={`/ingredients?q=${encodeURIComponent(q)}`}>Xem cả {(ingCount ?? 0).toLocaleString('vi-VN')} nguyên liệu</Link>}
          </div>
        </section>
      )}

      {error && <p className="error">Không tải được danh sách: {error.message}</p>}

      {!error && total === 0 && (
        <div className="empty-state">
          <Icon name="science" />
          <p>{filtered ? 'Không có công thức nào khớp. Hãy bỏ bớt điều kiện lọc hoặc thử từ khoá khác.' : 'Chưa có công thức nào được xuất bản.'}</p>
          {isStaff && !filtered && <p className="small">Vào <Link href="/admin">trang kiểm duyệt</Link> để duyệt cảnh báo và xuất bản công thức.</p>}
        </div>
      )}

      {skin && total > 0 && (
        <p className="muted small">
          {filters.sort ? 'Gồm các công thức tương thích' : 'Xếp theo độ tương thích'} với {label(SKIN_TYPE, skin).toLowerCase()}, chấm tự động từ bảng thành phần (không gồm nhóm tóc và môi).{' '}
          <Link href="/about#tuong-thich-da">Cách tính</Link>
        </p>
      )}

      <h2 className="sr-only">Danh sách công thức</h2>
      <div className="card-grid">
        {shown.map(({ recipe: r, ...s }) => {
          const f = fit.get(r.id)
          return (
            <article className="card recipe-tile" key={r.id}>
              <div className="tile-head">
                <Icon name={categoryIcon(r.category)} className="tile-icon" />
                <div>
                  <h3><Link className="title" href={`/recipes/${r.slug}`}>{r.title_vi}</Link></h3>
                  <div className="tile-meta">{label(CATEGORY, r.category)} · {label(PRODUCT_TYPE, r.product_type)} · {label(DIFFICULTY, r.difficulty)}</div>
                </div>
                {f && <span className={`chip ${verdictClass(f.score)}`} title={`Độ tương thích ${f.score}/100`}>{f.verdict} · {f.score}</span>}
              </div>
              {r.description_vi && <p className="tile-desc">{r.description_vi}</p>}
              {(s.rating_count > 0 || s.make_count > 0) && (
                <p className="small m-0">
                  {!!s.rating_count && <>★ {Number(s.rating_avg).toFixed(1)} <span className="muted">({s.rating_count} đánh giá)</span> </>}
                  {!!s.make_count && <span className="muted">{s.make_count} lượt làm thử</span>}
                </p>
              )}
              {(r.allergen_flags.length > 0 || r.target_regions?.length > 0) && (
                <div className="chips">
                  {r.allergen_flags.length > 0 && <span className="chip danger">Dị ứng: {r.allergen_flags.join(', ')}</span>}
                  {r.target_regions?.length > 0 && <span className="chip"><Icon name="verified" /> {r.target_regions.map(regionName).join(', ')}</span>}
                </div>
              )}
              <div className="tile-foot">
                {r.title_en ? <span className="muted small">{r.title_en}</span> : <span />}
                <Link className="btn pill small" href={`/recipes/${r.slug}`}>Xem công thức</Link>
              </div>
            </article>
          )
        })}
      </div>
      {shown.length < total && (
        <p className="home-more">
          <Link className="btn secondary pill" href={filtersHref(filters, shown.length + LIBRARY_PAGE)} scroll={false}>Xem thêm công thức (còn {total - shown.length})</Link>
        </p>
      )}
    </div>
  )
}
