import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import { CATEGORY, DIFFICULTY, PRODUCT_TYPE, SKIN_TYPE, label } from '@/lib/labels'
import { verdictClass } from '@/lib/skin'
import { REGIONS, REGION_CODES, regionName } from '@/lib/legal'
import { foldVi, plainPatterns } from '@/lib/search'
import Icon, { type IconName } from '@/components/Icon'
import ProTab from '@/components/recipes/ProTab'
import RankStrip from '@/components/recipes/RankStrip'
import PromoBanner from '@/components/PromoBanner'
import HomeStart from '@/components/recipes/HomeStart'
import JsonLd from '@/components/JsonLd'
import { SITE_URL } from '@/lib/supabase/env'
import { redirect } from 'next/navigation'
import { categoryIcon } from '@/lib/tile-icons'

export const dynamic = 'force-dynamic'

type Search = { q?: string; category?: string; tag?: string; difficulty?: string; kv?: string; da?: string; tab?: string; hs?: string; dat?: string; sort?: string; n?: string; loai?: string }

/** Tên trang và logo cho máy tìm kiếm */
const SITE_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: 'OpenCosmetic', url: `${SITE_URL}/`, inLanguage: 'vi' },
    { '@type': 'Organization', name: 'OpenCosmetic', url: `${SITE_URL}/`, logo: `${SITE_URL}/brand/logo.png` },
  ],
}

/** Mỗi lần hiện thêm bao nhiêu công thức */
const PAGE = 12
/** Các ô lọc nằm ngoài thẻ form nhưng cùng gửi với ô tìm kiếm */
const FORM = 'tim-cong-thuc'

/** Bốn phần của trang công thức, chuyển bằng ?tab= */
const TABS: { key: string; label: string; icon: IconName; pro?: boolean; title: string }[] = [
  { key: '', label: 'Thư viện mở', icon: 'science', title: 'Thư viện công thức mỹ phẩm mở' },
  { key: 'pro', label: 'Công thức Pro', icon: 'auto_awesome', pro: true, title: 'Công thức Pro' },
]
const tabOf = (t?: string) => TABS.find((x) => x.key === (t ?? '')) ?? TABS[0]

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }) {
  const t = tabOf((await searchParams).tab)
  return t.key
    ? { title: `${t.title} · OpenCosmetic`, description: 'Công thức ý tưởng dành cho thành viên Pro và công thức thiết kế riêng theo làn da.', alternates: { canonical: `/?tab=${t.key}` } }
    : { alternates: { canonical: '/', languages: { vi: '/', en: '/en' } } }
}

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  // Liên kết cũ: tab Xếp hạng nay nằm trong thư viện mở, Đặt độc quyền nay là nút Đặt thiết kế trong tab Pro
  if (sp.tab === 'xep-hang') redirect('/#xep-hang')
  if (sp.tab === 'doc-quyen') redirect(`/?tab=pro&dat=1${sp.hs ? `&hs=${encodeURIComponent(sp.hs)}` : ''}#dat-thiet-ke`)
  const tab = tabOf(sp.tab)
  const browsing = !(sp.q?.trim() || sp.category || sp.tag || sp.difficulty || sp.kv || sp.da || sp.sort || sp.n)
  return (
    <>
      {tab.key === '' && browsing && <JsonLd data={SITE_LD} />}
      <header className="page-head hub-head">
        <h1>{tab.key === 'pro' ? 'Công thức Pro' : 'Công thức mỹ phẩm tự làm'}</h1>
        {tab.key === 'pro'
          ? <p className="lead">Công thức ý tưởng dành cho thành viên Pro và công thức thiết kế riêng theo làn da.</p>
          : browsing && <p className="lead">Tìm công thức mở, hiểu từng thành phần và tự pha tại nhà. Mỗi công thức đều được duyệt cảnh báo an toàn.</p>}
      </header>
      {tab.key === '' && (
        <form id={FORM} className="home-search" method="get" action="/" role="search">
          <label className="search-pill">
            <Icon name="search" />
            <input type="search" name="q" placeholder="Công thức, nguyên liệu…" defaultValue={sp.q ?? ''} maxLength={100} aria-label="Tìm công thức và nguyên liệu" />
          </label>
          <button className="btn pill" type="submit">Tìm</button>
          {sp.category && <input type="hidden" name="category" value={sp.category} />}
        </form>
      )}
      {browsing && <PromoBanner />}
      {tab.key === '' && browsing && <HomeStart />}
      <nav className="hub-tabs" aria-label="Phần của trang công thức">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key ? `/?tab=${t.key}` : '/'} className={t.key === tab.key ? 'active' : undefined} aria-current={t.key === tab.key ? 'page' : undefined}>
            <Icon name={t.icon} /> {t.label}{t.pro && <span className="mega-pro" title="Gói Pro"> ✦</span>}
          </Link>
        ))}
      </nav>
      {tab.key === 'pro' ? <ProTab dat={sp.dat === '1'} hs={sp.hs} q={sp.q} loai={sp.loai} /> : <Library sp={sp} />}
    </>
  )
}

async function Library({ sp }: { sp: Search }) {

  const { supabase, isStaff } = await getViewer()

  const q = (sp.q ?? '').trim().slice(0, 100)
  let query = supabase
    .from('recipes')
    .select(
      'id, slug, title_vi, title_en, description_vi, category, product_type, difficulty, allergen_flags, target_regions, reviewed_at, forked_from' +
        (sp.tag ? ', recipe_tags!inner(tag_id)' : ''),
    )
    .eq('status', 'published')
    .eq('visibility', 'public')
    .order('title_vi')
  if (q) query = query.ilikeAnyOf('search_plain', plainPatterns(q))
  if (sp.category) query = query.eq('category', sp.category)
  if (sp.difficulty) query = query.eq('difficulty', sp.difficulty)
  if (sp.kv && REGION_CODES.includes(sp.kv)) query = query.contains('target_regions', [sp.kv])
  if (sp.tag) query = query.eq('recipe_tags.tag_id', sp.tag)

  const skin = sp.da && sp.da in SKIN_TYPE ? sp.da : null
  const [{ data: recipes, error }, { data: tags }, { data: fitData }, { data: ingData, count: ingCount }] = await Promise.all([
    query,
    supabase.from('tags').select('id, label_vi, group').order('group'),
    skin ? supabase.rpc('recipes_for_skin', { p_skin: skin, p_limit: 200 }) : Promise.resolve({ data: null }),
    q ? supabase.from('ingredients').select('id, name_vi, inci_name', { count: 'exact' }).eq('status', 'approved').ilikeAnyOf('search_plain', plainPatterns(q)).order('name_vi').limit(200) : Promise.resolve({ data: [], count: 0 }),
  ])
  // Tên bắt đầu bằng từ khoá lên trước, rồi tên ngắn (gần đúng ý nhất) trước tên dài
  const key = foldVi(q)
  const starts = (i: { name_vi: string; inci_name: string }) => (foldVi(i.name_vi).startsWith(key) || foldVi(i.inci_name).startsWith(key) ? 0 : 1)
  const ings = ((ingData ?? []) as { id: string; name_vi: string; inci_name: string }[])
    .sort((a, b) => starts(a) - starts(b) || a.name_vi.length - b.name_vi.length)
    .slice(0, 6)
  type Fit = { recipe_id: string; score: number; verdict: string }
  const fit = new Map(((fitData ?? []) as Fit[]).map((f) => [f.recipe_id, f]))

  type Row = {
    id: string; slug: string; title_vi: string; title_en: string | null; description_vi: string | null
    category: string; product_type: string; difficulty: string; allergen_flags: string[]; target_regions: string[]
    reviewed_at: string | null; forked_from: string | null
  }
  type Stat = { recipe_id: string; avg_stars: number | null; rating_count: number; make_count: number }
  // Lọc theo loại da: chỉ giữ công thức từ mức "Cân nhắc" trở lên, xếp điểm cao trước
  const rows = ((recipes ?? []) as unknown as Row[])
    .filter((r) => !skin || (fit.get(r.id)?.score ?? 0) >= 50)
    .sort((a, b) => (skin ? (fit.get(b.id)?.score ?? 0) - (fit.get(a.id)?.score ?? 0) : 0))
  const byStars = sp.sort === 'diem'
  const { data: statRows } = rows.length
    ? await supabase.from('recipe_stats').select('recipe_id, avg_stars, rating_count, make_count').in('recipe_id', rows.map((r) => r.id))
    : { data: [] as Stat[] }
  const stats = new Map(((statRows ?? []) as Stat[]).map((s) => [s.recipe_id, s]))
  // Sắp theo điểm ★ trung bình (chưa có đánh giá xếp cuối; hoà thì nhiều đánh giá hơn trước)
  if (byStars) rows.sort((a, b) => Number(stats.get(b.id)?.avg_stars ?? -1) - Number(stats.get(a.id)?.avg_stars ?? -1) || (stats.get(b.id)?.rating_count ?? 0) - (stats.get(a.id)?.rating_count ?? 0))

  const shown = rows.slice(0, Math.max(PAGE, Math.floor(Number(sp.n)) || 0))
  // Các ô chọn nằm trong "Bộ lọc": đang dùng ô nào thì mở sẵn
  const picked = [skin, sp.kv, sp.difficulty, sp.tag, sp.sort].filter(Boolean).length
  const filtered = Boolean(q || sp.category || sp.tag || sp.difficulty || sp.kv || skin)
  const href = (over: Partial<Search>) => {
    const u = new URLSearchParams()
    const m: Search = { q: q || undefined, category: sp.category, tag: sp.tag, difficulty: sp.difficulty, kv: sp.kv, da: skin ?? undefined, sort: sp.sort, ...over }
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, String(v))
    const s = u.toString()
    return s ? `/?${s}` : '/'
  }

  return (
    <div>
        <div className="home-filter">
          <nav className="chips" aria-label="Nhóm công thức">
            <Link className={`chip big${!sp.category ? ' active' : ''}`} href={href({ category: undefined })}>Tất cả</Link>
            {Object.entries(CATEGORY).map(([k, v]) => (
              <Link key={k} className={`chip big${sp.category === k ? ' active' : ''}`} href={href({ category: k })}>{v}</Link>
            ))}
          </nav>
          <details open={picked > 0}>
            <summary><Icon name="tune" /> Bộ lọc{picked > 0 && ` (${picked})`}</summary>
            <div className="filter-selects">
              <select form={FORM} name="da" defaultValue={skin ?? ''} aria-label="Hợp với loại da">
                <option value="">Mọi loại da</option>
                {Object.entries(SKIN_TYPE).map(([k, v]) => <option key={k} value={k}>Hợp {v.toLowerCase()}</option>)}
              </select>
              <select form={FORM} name="kv" defaultValue={sp.kv ?? ''} aria-label="Khu vực pháp lý">
                <option value="">Mọi khu vực pháp lý</option>
                {REGIONS.map((g) => <option key={g.code} value={g.code}>Tuân thủ {g.name}</option>)}
              </select>
              <select form={FORM} name="difficulty" defaultValue={sp.difficulty ?? ''} aria-label="Độ khó">
                <option value="">Mọi độ khó</option>
                {Object.entries(DIFFICULTY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select form={FORM} name="tag" defaultValue={sp.tag ?? ''} aria-label="Tag">
                <option value="">Mọi tag</option>
                {(tags ?? []).map((t) => <option key={t.id} value={t.id}>{t.label_vi}</option>)}
              </select>
              <select form={FORM} name="sort" defaultValue={sp.sort ?? ''} aria-label="Sắp xếp">
                <option value="">Xếp theo tên</option>
                <option value="diem">Xếp theo điểm ★ trung bình</option>
              </select>
              <button className="btn" type="submit" form={FORM}>Lọc</button>
            </div>
          </details>
        </div>
        {!error && filtered && (
          <p className="small home-count">Tìm thấy <strong>{rows.length}</strong> công thức. <Link href="/">Xem tất cả</Link></p>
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

        {!error && rows.length === 0 && (
          <div className="empty-state">
            <Icon name="science" />
            <p>Chưa có công thức nào được xuất bản{filtered ? ' khớp bộ lọc' : ''}.</p>
            {isStaff && <p className="small">Vào <Link href="/admin">trang kiểm duyệt</Link> để duyệt cảnh báo và xuất bản công thức.</p>}
          </div>
        )}

        {skin && rows.length > 0 && (
          <p className="muted small">
            Xếp theo độ tương thích với {label(SKIN_TYPE, skin).toLowerCase()}, chấm tự động từ bảng thành phần (không gồm nhóm tóc và môi).{' '}
            <Link href="/about#tuong-thich-da">Cách tính</Link>
          </p>
        )}

        <h2 className="sr-only">Danh sách công thức</h2>
        <div className="card-grid">
          {shown.map((r) => {
            const s = stats.get(r.id)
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
                {(!!s?.rating_count || !!s?.make_count) && (
                  <p className="small m-0">
                    {!!s.rating_count && <>★ {Number(s.avg_stars).toFixed(1)} <span className="muted">({s.rating_count} đánh giá)</span> </>}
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
        {shown.length < rows.length && (
          <p className="home-more">
            <Link className="btn secondary pill" href={href({ n: String(shown.length + PAGE) })} scroll={false}>Xem thêm công thức (còn {rows.length - shown.length})</Link>
          </p>
        )}
        {!filtered && <RankStrip supabase={supabase} />}
    </div>
  )
}
