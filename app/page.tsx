import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import { CATEGORY, DIFFICULTY, PRODUCT_TYPE, SKIN_TYPE, label } from '@/lib/labels'
import { verdictClass } from '@/lib/skin'
import { REGIONS, REGION_CODES, regionName } from '@/lib/legal'
import { plainPattern } from '@/lib/search'

export const dynamic = 'force-dynamic'

type Search = { q?: string; category?: string; tag?: string; difficulty?: string; kv?: string; da?: string }

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const { supabase, isStaff } = await getViewer()

  let query = supabase
    .from('recipes')
    .select(
      'id, slug, title_vi, title_en, description_vi, category, product_type, difficulty, allergen_flags, target_regions' +
        (sp.tag ? ', recipe_tags!inner(tag_id)' : ''),
    )
    .eq('status', 'published')
    .eq('visibility', 'public')
    .order('title_vi')
  if (sp.q?.trim()) query = query.ilike('search_plain', plainPattern(sp.q.slice(0, 100)))
  if (sp.category) query = query.eq('category', sp.category)
  if (sp.difficulty) query = query.eq('difficulty', sp.difficulty)
  if (sp.kv && REGION_CODES.includes(sp.kv)) query = query.contains('target_regions', [sp.kv])
  if (sp.tag) query = query.eq('recipe_tags.tag_id', sp.tag)

  const skin = sp.da && sp.da in SKIN_TYPE ? sp.da : null
  const [{ data: recipes, error }, { data: tags }, { data: fitData }] = await Promise.all([
    query,
    supabase.from('tags').select('id, label_vi, group').order('group'),
    skin ? supabase.rpc('recipes_for_skin', { p_skin: skin, p_limit: 200 }) : Promise.resolve({ data: null }),
  ])
  type Fit = { recipe_id: string; score: number; verdict: string }
  const fit = new Map(((fitData ?? []) as Fit[]).map((f) => [f.recipe_id, f]))

  type Row = {
    id: string; slug: string; title_vi: string; title_en: string | null; description_vi: string | null
    category: string; product_type: string; difficulty: string; allergen_flags: string[]; target_regions: string[]
  }
  type Stat = { recipe_id: string; avg_stars: number | null; rating_count: number; make_count: number }
  // Lọc theo loại da: chỉ giữ công thức từ mức "Cân nhắc" trở lên, xếp điểm cao trước
  const rows = ((recipes ?? []) as unknown as Row[])
    .filter((r) => !skin || (fit.get(r.id)?.score ?? 0) >= 50)
    .sort((a, b) => (skin ? (fit.get(b.id)?.score ?? 0) - (fit.get(a.id)?.score ?? 0) : 0))
  const { data: statRows } = rows.length
    ? await supabase.from('recipe_stats').select('recipe_id, avg_stars, rating_count, make_count').in('recipe_id', rows.map((r) => r.id))
    : { data: [] as Stat[] }
  const stats = new Map(((statRows ?? []) as Stat[]).map((s) => [s.recipe_id, s]))

  return (
    <>
      <h1>Công thức mở</h1>
      <p className="muted">
        Công thức do cộng đồng đóng góp: xem, tải về và tự làm. Mọi công thức đều kèm cảnh báo an toàn do điều hành viên kiểm duyệt,
        và được chia sẻ theo giấy phép CC BY-SA 4.0. Cần công thức được biên soạn chi tiết hơn về quy trình, công dụng và đối tượng
        sử dụng? Xem <Link href="/premium">công thức premium</Link>. Muốn công thức thiết kế riêng cho làn da của bạn? Xem{' '}
        <Link href="/exclusive">công thức độc quyền</Link>.
      </p>

      <form className="filters" method="get">
        <input name="q" placeholder="Tìm theo tên, nguyên liệu, INCI…" defaultValue={sp.q ?? ''} style={{ flex: '1 1 240px' }} />
        <select name="category" defaultValue={sp.category ?? ''}>
          <option value="">Mọi nhóm</option>
          {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="kv" defaultValue={sp.kv ?? ''} aria-label="Khu vực pháp lý">
          <option value="">Mọi khu vực pháp lý</option>
          {REGIONS.map((g) => <option key={g.code} value={g.code}>Tuân thủ {g.name}</option>)}
        </select>
        <select name="da" defaultValue={skin ?? ''} aria-label="Hợp với loại da">
          <option value="">Mọi loại da</option>
          {Object.entries(SKIN_TYPE).map(([k, v]) => <option key={k} value={k}>Hợp {v.toLowerCase()}</option>)}
        </select>
        <select name="difficulty" defaultValue={sp.difficulty ?? ''}>
          <option value="">Mọi độ khó</option>
          {Object.entries(DIFFICULTY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="tag" defaultValue={sp.tag ?? ''}>
          <option value="">Mọi tag</option>
          {(tags ?? []).map((t) => <option key={t.id} value={t.id}>{t.label_vi}</option>)}
        </select>
        <button className="btn" type="submit">Lọc</button>
      </form>

      {error && <p className="error">Không tải được danh sách: {error.message}</p>}

      {!error && rows.length === 0 && (
        <div className="notice">
          Chưa có công thức nào được xuất bản{sp.q || sp.category || sp.tag || sp.difficulty || skin ? ' khớp bộ lọc' : ''}.
          {isStaff && (
            <> Vào <Link href="/admin">trang kiểm duyệt</Link> để duyệt cảnh báo và xuất bản công thức.</>
          )}
        </div>
      )}

      {skin && rows.length > 0 && (
        <p className="muted small">
          Xếp theo độ tương thích với {label(SKIN_TYPE, skin).toLowerCase()}, chấm tự động từ bảng thành phần (không gồm nhóm tóc và môi).{' '}
          <Link href="/about#tuong-thich-da">Cách tính</Link>
        </p>
      )}

      <div className="grid">
        {rows.map((r) => {
          const s = stats.get(r.id)
          const f = fit.get(r.id)
          return (
            <article className="card" key={r.id}>
              <h3><Link className="title" href={`/recipes/${r.slug}`}>{r.title_vi}</Link></h3>
              {r.title_en && <div className="muted small">{r.title_en}</div>}
              <div className="chips">
                {f && <span className={`chip ${verdictClass(f.score)}`} title={`Độ tương thích ${f.score}/100`}>{f.verdict} · {f.score}</span>}
                <span className="chip">{label(CATEGORY, r.category)}</span>
                <span className="chip">{label(DIFFICULTY, r.difficulty)}</span>
                <span className="chip">{label(PRODUCT_TYPE, r.product_type)}</span>
                {r.allergen_flags.map((a) => <span key={a} className="chip danger">Dị ứng: {a}</span>)}
                {r.target_regions?.length > 0 && <span className="chip">Pháp lý: {r.target_regions.map(regionName).join(", ")}</span>}
              </div>
              {r.description_vi && <p className="small" style={{ margin: '0.3rem 0' }}>{r.description_vi}</p>}
              <div className="muted small">
                {s?.rating_count ? <><span className="stars">★</span> {Number(s.avg_stars).toFixed(1)} ({s.rating_count}) · </> : null}
                {s?.make_count ?? 0} người đã làm thử
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
