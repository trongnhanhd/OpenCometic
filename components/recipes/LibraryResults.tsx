import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { SKIN_TYPE, label } from '@/lib/labels'
import { filtersHref, isFiltered, NO_FILTERS, type LibraryFilters } from '@/lib/library-filters'
import { searchRecipes, type RecipeCard } from '@/lib/api/recipes.service'
import { filterGentleLibrary, mergeSorted, sortsBySkin } from '@/lib/gentle-library'
import { loadFirstPage } from '@/lib/home-load'
import { loadGentleLab } from '@/lib/lab-load'
import { foldVi, plainPatterns } from '@/lib/search'
import type { MySkin } from '@/lib/my-skin'
import { getViewer } from '@/lib/supabase/server'
import { loadTemplateIngredients } from '@/lib/template-load'
import { loadVials } from '@/lib/vial-load'
import GentleTile from './GentleTile'
import RecipeTile from './RecipeTile'

/** Mỗi lần hiện thêm bao nhiêu công thức */
export const LIBRARY_PAGE = 12

/** Danh sách công thức khớp bộ lọc (công thức trong cơ sở dữ liệu trộn với công thức dịu nhẹ), nguyên liệu khớp từ khoá và nút xem thêm */
export default async function LibraryResults({ filters, size, mine }: { filters: LibraryFilters; size: number; /** Làn da của người xem, để chấm điểm từng thẻ */ mine: MySkin | null }) {
  const { supabase, user, isStaff } = await getViewer()
  const { q, da: skin } = filters
  // Đang lọc một loại da thì chấm theo loại đó, vẫn giữ mục tiêu và chất cần tránh của người xem: mỗi thẻ chỉ có một điểm
  const viewer = mine ? { ...mine.profile, skin_type: skin || mine.profile.skin_type } : undefined
  // Khách mở trang chủ, chưa lọc gì: mọi người thấy như nhau nên dùng bản đệm chung
  const plain = !user && !mine && size === LIBRARY_PAGE && filtersHref(filters) === filtersHref(NO_FILTERS)
  const [{ items, total: recipeTotal, error }, { data: ingData, count: ingCount }, gentleData, templateIngs] = await Promise.all([
    (plain ? loadFirstPage(size) : searchRecipes(supabase, {
      isPro: false, search: q, category: filters.category, skinType: skin, difficulty: filters.difficulty, regions: filters.kv, tags: filters.tag,
      sort: filters.sort === 'diem' ? 'rating' : viewer && (filters.sort === 'da' || skin) ? 'skin_match' : undefined, skin: viewer, limit: size,
    })).then((r) => ({ ...r, error: null }), (e: { message: string }) => { console.error(e); return { items: [] as RecipeCard[], total: 0, error: e.message } }),
    q ? supabase.from('ingredients').select('id, name_vi, inci_name', { count: 'exact' }).eq('status', 'approved').ilikeAnyOf('search_plain', plainPatterns(q)).order('name_vi').limit(200) : Promise.resolve({ data: [], count: 0 }),
    loadGentleLab(),
    loadTemplateIngredients(),
  ])
  // Bản dịu nhẹ chưa có đánh giá nên khi xếp theo ★ thì đứng sau; còn lại xếp chung theo điểm hợp da hoặc theo tên
  const gentle = error ? [] : filterGentleLibrary(filters, gentleData, viewer)
  const bySkin = sortsBySkin(filters)
  const scoreOf = (r: RecipeCard) => r.skinMatch?.score ?? r.skinFit?.score ?? -1
  const shown = mergeSorted(items, gentle, (g, r) => (filters.sort === 'diem' ? false
    : bySkin && (g.match?.score ?? -1) !== scoreOf(r) ? (g.match?.score ?? -1) > scoreOf(r) : g.gentle.name.localeCompare(r.title, 'vi') < 0)).slice(0, size)
  const total = recipeTotal + gentle.length
  // Tên bắt đầu bằng từ khoá lên trước, rồi tên ngắn (gần đúng ý nhất) trước tên dài
  const key = foldVi(q)
  const starts = (i: { name_vi: string; inci_name: string }) => (foldVi(i.name_vi).startsWith(key) || foldVi(i.inci_name).startsWith(key) ? 0 : 1)
  const ings = ((ingData ?? []) as { id: string; name_vi: string; inci_name: string }[])
    .sort((a, b) => starts(a) - starts(b) || a.name_vi.length - b.name_vi.length)
    .slice(0, 6)
  const filtered = isFiltered(filters)
  const vials = await loadVials(shown.flatMap((r) => ('gentle' in r ? [] : [r.id])))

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

      {error && <p className="error">Không tải được danh sách: {error}</p>}

      {!error && total === 0 && (
        <div className="empty-state">
          <Icon name="science" />
          <p>{filtered ? 'Không có công thức nào khớp. Hãy bỏ bớt điều kiện lọc hoặc thử từ khoá khác.' : 'Chưa có công thức nào được xuất bản.'}</p>
          {isStaff && !filtered && <p className="small">Vào <Link href="/admin">trang kiểm duyệt</Link> để duyệt cảnh báo và xuất bản công thức.</p>}
        </div>
      )}

      {skin && total > 0 && (
        <p className="muted small">
          {filters.sort === 'diem' ? 'Gồm các công thức tương thích' : 'Xếp theo độ tương thích'} với {label(SKIN_TYPE, skin).toLowerCase()}, chấm tự động từ bảng thành phần{mine && ', tính cả mục tiêu và chất bạn cần tránh'} (không gồm nhóm tóc và môi).{' '}
          <Link href="/about#tuong-thich-da">Cách tính</Link>
        </p>
      )}

      {!skin && total > 0 && mine && (
        <p className="skin-bar small">
          <Icon name="face" />
          <span>Điểm hợp da theo {mine.name ? <>hồ sơ “{mine.name}”</> : 'lựa chọn của bạn'} ({label(SKIN_TYPE, mine.profile.skin_type).toLowerCase()})</span>
          {filters.sort === 'da'
            ? <Link href={filtersHref({ ...filters, sort: '' })} scroll={false}>Xếp lại theo tên</Link>
            : <Link href={filtersHref({ ...filters, sort: 'da' })} scroll={false}>Xếp hợp da nhất trước</Link>}
          <Link href="/skin-match">Đổi làn da</Link>
        </p>
      )}

      <h2 className="sr-only">Danh sách công thức</h2>
      <div className="card-grid">
        {shown.map((r) => ('gentle' in r
          ? <GentleTile key={r.gentle.slug} formula={r.gentle} ings={templateIngs} library={{ match: r.match, skinType: skin || viewer?.skin_type }} />
          : <RecipeTile key={r.id} recipe={r} art={vials[r.id]} skinType={skin || viewer?.skin_type} />))}
      </div>
      {shown.length < total && (
        <p className="home-more">
          <Link className="btn secondary" href={filtersHref(filters, shown.length + LIBRARY_PAGE)} scroll={false}>Xem thêm công thức (còn {total - shown.length})</Link>
        </p>
      )}
    </div>
  )
}
