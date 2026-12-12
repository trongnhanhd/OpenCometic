import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import { plainPattern } from '@/lib/search'
import Icon from '@/components/Icon'
import { ING_FUNCTION, ING_PHASE, avg, doseRange, fnLabel, type LibraryIngredient, type ReviewStats } from '@/lib/ingredients'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Thư viện nguyên liệu',
  description: 'Nguyên liệu mỹ phẩm dùng trong công thức OpenCosmetic: chức năng, liều thường dùng, giới hạn pháp lý, cảnh báo và đánh giá của thành viên.',
}

type SP = { q?: string; fn?: string }

export default async function IngredientsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase } = await getViewer()
  const q = (sp.q ?? '').trim().slice(0, 100)
  const fn = sp.fn && sp.fn in ING_FUNCTION ? sp.fn : null

  let query = supabase
    .from('ingredients')
    .select('id, name_vi, name_en, inci_name, functions, phase_hint, typical_use_min, typical_use_max, allergens, is_vegan')
    .eq('status', 'approved')
    .order('name_vi')
  if (q) {
    query = query.ilike('search_plain', plainPattern(q))
  }
  if (fn) query = query.contains('functions', [fn])

  const [{ data, error }, { data: statData }] = await Promise.all([
    query,
    supabase.from('ingredient_review_stats').select('ingredient_id, review_count, avg_stars'),
  ])
  const items = (data ?? []) as LibraryIngredient[]
  const stats = new Map(((statData ?? []) as ReviewStats[]).map((s) => [s.ingredient_id, s]))
  const href = (over: Partial<SP>) => {
    const u = new URLSearchParams()
    const m = { q: q || undefined, fn: fn ?? undefined, ...over }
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
          {(fn || q) && (
            <p className="small muted" style={{ margin: '0.6rem 0 0' }}>
              {fn ? `Chức năng: ${fnLabel(fn)}` : ''}{fn && q ? ' · ' : ''}{q ? `khớp “${q}”` : ''} · <Link href="/ingredients">Bỏ lọc</Link>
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
                <tr><th>Tên INCI và chức năng</th><th className="num">Liều dùng</th><th>Pha</th><th>Đánh giá</th><th className="right">Chi tiết</th></tr>
              </thead>
              <tbody>
                {items.map((i) => {
                  const s = stats.get(i.id)
                  return (
                    <tr key={i.id}>
                      <td>
                        <Link className="row-title" href={`/ingredients/${i.id}`}>{i.name_vi}</Link>
                        <div className="row-sub">{i.inci_name}{i.functions.length ? ` · ${i.functions.map(fnLabel).join(', ')}` : ''}</div>
                      </td>
                      <td className="num">{doseRange(i.typical_use_min, i.typical_use_max) || <span className="muted">—</span>}</td>
                      <td>{i.phase_hint ? ING_PHASE[i.phase_hint] ?? i.phase_hint : <span className="muted">—</span>}</td>
                      <td className="mono">{s?.review_count ? <>★ {avg(s.avg_stars)} <span className="muted">({s.review_count})</span></> : <span className="muted">Chưa có</span>}</td>
                      <td className="right"><Link className="chip big" href={`/ingredients/${i.id}`}>Xem</Link></td>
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
            <li><Link href="/legal"><Icon name="verified" /> Danh mục INCI hơn 2000 chất</Link></li>
            <li><Link href="/suppliers"><Icon name="storefront" /> Nơi mua nguyên liệu</Link></li>
            <li><Link href="/ingredients/propose"><Icon name="add_circle" /> Đề xuất nguyên liệu mới</Link></li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
