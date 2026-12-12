import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import { plainPattern } from '@/lib/search'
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
    <>
      <h1>Thư viện nguyên liệu</h1>
      <p className="muted">
        Các nguyên liệu đã được duyệt dùng trong công thức OpenCosmetic: chức năng, pha thêm vào, liều thường dùng, giới hạn pháp lý và
        cảnh báo an toàn. Thành viên chấm sao và chia sẻ kinh nghiệm dùng, nơi mua cho từng nguyên liệu.
        Chưa thấy nguyên liệu bạn cần? <Link href="/ingredients/propose">Đề xuất nguyên liệu mới</Link>. Định phối nhiều nguyên liệu? <Link href="/ingredients/check">Kiểm tra kết hợp</Link>.
      </p>

      <form method="get" action="/ingredients" className="forum-search">
        {fn && <input type="hidden" name="fn" value={fn} />}
        <input type="search" name="q" defaultValue={q} placeholder="Tìm theo tên tiếng Việt, tiếng Anh hoặc INCI" aria-label="Tìm nguyên liệu" />
        <button className="btn secondary" type="submit">Tìm</button>
      </form>
      <div className="chips">
        <Link className={`chip${!fn ? ' active' : ''}`} href={href({ fn: undefined })}>Tất cả chức năng</Link>
        {Object.entries(ING_FUNCTION).map(([k, v]) => (
          <Link key={k} className={`chip${fn === k ? ' active' : ''}`} href={href({ fn: k })}>{v}</Link>
        ))}
      </div>

      {error && <p className="error">Không tải được thư viện: {error.message}</p>}
      {!error && (
        <p className="small muted">
          {items.length} nguyên liệu{fn ? ` · chức năng: ${fnLabel(fn)}` : ''}{q ? ` · khớp “${q}”` : ''}
          {(fn || q) && <> · <Link href="/ingredients">Bỏ lọc</Link></>}
        </p>
      )}
      {!error && items.length === 0 && (
        <p className="muted">Không có nguyên liệu nào khớp. <Link href="/ingredients/propose">Đề xuất thêm nguyên liệu này</Link>.</p>
      )}

      {items.length > 0 && (
        <table className="small">
          <thead>
            <tr><th>Nguyên liệu</th><th>Chức năng</th><th>Pha</th><th className="num">Liều thường dùng</th><th>Đánh giá</th></tr>
          </thead>
          <tbody>
            {items.map((i) => {
              const s = stats.get(i.id)
              return (
                <tr key={i.id}>
                  <td>
                    <Link href={`/ingredients/${i.id}`}><strong>{i.name_vi}</strong></Link>
                    <div className="muted">{i.inci_name}</div>
                  </td>
                  <td>{i.functions.map(fnLabel).join(', ')}</td>
                  <td>{i.phase_hint ? ING_PHASE[i.phase_hint] ?? i.phase_hint : ''}</td>
                  <td className="num">{doseRange(i.typical_use_min, i.typical_use_max)}</td>
                  <td>{s?.review_count ? <><span className="stars">★</span> {avg(s.avg_stars)} ({s.review_count})</> : <span className="muted">Chưa có</span>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      <p className="muted small">
        Liều thường dùng là khoảng tham khảo trong công thức tự làm, không thay cho giới hạn pháp lý. Muốn tra cứu chất không có trong thư viện,
        dùng <Link href="/legal">Pháp lý và chức năng</Link> (danh mục INCI hơn 2000 chất).
      </p>
    </>
  )
}
