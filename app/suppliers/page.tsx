import Link from 'next/link'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { PRICE_STAT_SELECT, SUPPLIER_SELECT, cheapestCounts, host, loadActivePartners, per100g, reviewStats, type PriceStat, type Supplier } from '@/lib/suppliers'
import { submitSupplier } from './actions'
import AreaPicker from '@/components/AreaPicker'
import { REGION, loadProvinces, myArea } from '@/lib/sharing'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Nơi mua nguyên liệu',
  description: 'Danh bạ cửa hàng bán nguyên liệu làm mỹ phẩm do cộng đồng OpenCosmetic đóng góp và đánh giá.',
  alternates: { canonical: '/suppliers' },
}

export default async function SuppliersPage({ searchParams }: { searchParams: Promise<{ q?: string; tinh?: string; ship?: string; ing?: string; sort?: string; lk?: string }> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  const [{ data }, { data: reviewRows }, { data: countRows }, { data: statRows }] = await Promise.all([
    supabase.from('suppliers').select(SUPPLIER_SELECT).eq('status', 'visible').order('name').limit(500),
    supabase.from('supplier_reviews').select('supplier_id, stars').eq('status', 'visible'),
    supabase.from('supplier_ingredients').select('supplier_id, ingredient_id, ingredient:ingredients(name_vi)'),
    supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT),
  ])
  const carries = (countRows ?? []) as unknown as { supplier_id: number; ingredient_id: string; ingredient: { name_vi: string } | null }[]
  const stats = (statRows ?? []) as PriceStat[]
  const cheapFor = cheapestCounts(stats)
  const reportsOf = new Map<number, number>()
  for (const st of stats) reportsOf.set(st.supplier_id, (reportsOf.get(st.supplier_id) ?? 0) + Number(st.reports))
  const ingNames = new Map<string, string>()
  for (const c of carries) if (c.ingredient) ingNames.set(c.ingredient_id, c.ingredient.name_vi)
  const ingOptions = [...ingNames.entries()].sort((a, b) => a[1].localeCompare(b[1], 'vi'))
  const ing = sp.ing && ingNames.has(sp.ing) ? sp.ing : ''
  const sellsIng = new Set(carries.filter((c) => c.ingredient_id === ing).map((c) => c.supplier_id))
  const ingPrice = new Map(stats.filter((x) => x.ingredient_id === ing).map((x) => [x.supplier_id, Number(x.median_vnd_per_g)]))
  const SORTS: Record<string, string> = { rating: 'Đánh giá cao', cheap: 'Rẻ nhất nhiều món', items: 'Nhiều nguyên liệu', ...(ing ? { price: 'Giá nguyên liệu đã chọn' } : {}) }
  const sort = sp.sort && sp.sort in SORTS ? sp.sort : ing ? 'price' : 'rating'
  const all = (data ?? []) as Supplier[]
  const rating = reviewStats((reviewRows ?? []) as { supplier_id: number; stars: number }[])
  const ingCount = new Map<number, number>()
  for (const r of carries) ingCount.set(r.supplier_id, (ingCount.get(r.supplier_id) ?? 0) + 1)
  const [provinces, area, partners] = await Promise.all([loadProvinces(supabase), myArea(supabase, user?.id), loadActivePartners(supabase)])
  const isPartner = (s: Supplier) => partners.has(s.id)
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  const usedProv = new Set(all.map((s) => s.province).filter(Boolean) as string[])
  const tinh = sp.tinh && provName.has(sp.tinh) ? sp.tinh : ''
  const q = (sp.q ?? '').trim().toLowerCase()
  const list = all
    .filter((s) => !q || s.name.toLowerCase().includes(q) || (s.description ?? '').toLowerCase().includes(q))
    .filter((s) => !tinh || s.province === tinh)
    .filter((s) => sp.ship !== '1' || s.ships_nationwide)
    .filter((s) => sp.lk !== '1' || isPartner(s))
    .filter((s) => !ing || sellsIng.has(s.id))
    .sort((a, b) => {
      const near = !tinh && area ? Number(b.province === area) - Number(a.province === area) : 0
      if (near) return near
      const big = Number.MAX_SAFE_INTEGER
      if (sort === 'price') return (ingPrice.get(a.id) ?? big) - (ingPrice.get(b.id) ?? big)
      if (sort === 'cheap') return (cheapFor.get(b.id) ?? 0) - (cheapFor.get(a.id) ?? 0) || (reportsOf.get(b.id) ?? 0) - (reportsOf.get(a.id) ?? 0)
      if (sort === 'items') return (ingCount.get(b.id) ?? 0) - (ingCount.get(a.id) ?? 0)
      return (rating(b.id)?.avg ?? 0) - (rating(a.id)?.avg ?? 0)
    })
  const mine = user ? await supabase.from('suppliers').select('id, name, status').eq('created_by', user.id).neq('status', 'visible') : { data: [] }

  const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

  return (
    <div className="layout-side">
      <div>
        <header className="page-head">
          <h1>Nơi mua nguyên liệu</h1>
          <p className="lead">
            Danh bạ do thành viên đóng góp: cửa hàng được điều hành viên duyệt trước khi hiện, thành viên ghi cửa hàng bán nguyên liệu nào
            và chấm điểm sau khi mua. Cửa hàng không trả tiền để có mặt hay được xếp cao hơn trong danh bạ này.
          </p>
        </header>
        <Flash />
        <form className="filter-panel" method="get">
          <div className="filter-top">
            <label className="search-pill">
              <Icon name="search" />
              <input name="q" defaultValue={sp.q ?? ''} placeholder="Tên cửa hàng hoặc mô tả" aria-label="Tìm cửa hàng" />
            </label>
            <span className="count-pill"><Icon name="storefront" /> {list.length} cửa hàng</span>
          </div>
          <div className="filter-selects">
            <select name="tinh" defaultValue={tinh} aria-label="Tỉnh, thành phố">
              <option value="">Mọi tỉnh thành</option>
              {Object.keys(REGION).map((r) => (
                <optgroup key={r} label={REGION[r]}>
                  {provinces.filter((p) => p.region === r && (usedProv.has(p.code) || p.code === area)).map((p) => (
                    <option key={p.code} value={p.code}>{p.name_vi}{p.code === area ? ' (khu vực của tôi)' : ''}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <select name="ing" defaultValue={ing} aria-label="Có bán nguyên liệu">
              <option value="">Mọi nguyên liệu</option>
              {ingOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <select name="sort" defaultValue={sort} aria-label="Sắp xếp">
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <label className="check-pill"><input type="checkbox" name="ship" value="1" defaultChecked={sp.ship === '1'} /> Giao toàn quốc</label>
            <label className="check-pill"><input type="checkbox" name="lk" value="1" defaultChecked={sp.lk === '1'} /> Cửa hàng liên kết</label>
            <button className="btn" type="submit">Lọc</button>
          </div>
        </form>
        {list.length === 0 && (
          <div className="empty-state">
            <Icon name="storefront" />
            <p>Chưa có cửa hàng nào phù hợp.</p>
          </div>
        )}
        <h2 className="sr-only">Danh sách cửa hàng</h2>
        <ul className="forum-list">
          {list.map((s) => {
            const r = rating(s.id)
            return (
              <li key={s.id} className="card post-card">
                <div className="post-head">
                  <span className="avatar" aria-hidden="true">{initials(s.name)}</span>
                  <div className="post-who">
                    <h3 className="m-0"><Link className="title" href={`/suppliers/${s.id}`}>{s.name}</Link></h3>
                    <div className="small muted">
                      {[s.province ? provName.get(s.province) : s.city, s.url ? host(s.url) : null].filter(Boolean).join(' · ') || 'Chưa ghi địa chỉ'}
                    </div>
                  </div>
                  <div className="chips">
                    {isPartner(s) && <span className="chip partner-chip" title="Chủ cửa hàng đã xác minh và tự cập nhật thông tin"><Icon name="verified" fill /> Liên kết</span>}
                    {area && s.province === area && <span className="chip mint">Gần bạn</span>}
                    {(cheapFor.get(s.id) ?? 0) > 0 && <span className="chip mint">Rẻ nhất cho {cheapFor.get(s.id)} món</span>}
                    {s.ships_nationwide && <span className="chip">Giao toàn quốc</span>}
                  </div>
                </div>
                {s.description && <p className="post-excerpt">{s.description}</p>}
                <div className="post-foot">
                  <span className="mono">
                    {r ? <>★ {r.avg.toFixed(1)} <span className="muted">({r.n})</span></> : <span className="muted">Chưa có đánh giá</span>}
                    <span className="muted"> · {ingCount.get(s.id) ?? 0} nguyên liệu · {reportsOf.get(s.id) ?? 0} báo giá</span>
                  </span>
                  {ing && (
                    <span className="small">
                      {ingNames.get(ing)}: {ingPrice.has(s.id) ? <strong className="mono">{per100g(ingPrice.get(s.id))} / 100 g</strong> : <span className="muted">chưa có giá</span>}
                    </span>
                  )}
                  <Link href={`/suppliers/${s.id}`}>Xem cửa hàng</Link>
                </div>
              </li>
            )
          })}
        </ul>
        {(mine.data ?? []).length > 0 && (
          <p className="small">
            Cửa hàng bạn đã gửi: {(mine.data ?? []).map((s, i) => (
              <span key={s.id}>{i > 0 && ', '}<Link href={`/suppliers/${s.id}`}>{s.name}</Link> ({s.status === 'pending' ? 'chờ duyệt' : 'bị ẩn'})</span>
            ))}
          </p>
        )}
      </div>

      <aside className="side-panel">
        {user && (
          <div className="panel">
            <AreaPicker provinces={provinces} current={area} back="/suppliers" />
            <p className="small muted m-0 mt-s">Cửa hàng ở khu vực của bạn được xếp trước. Chỉ bạn thấy lựa chọn này.</p>
          </div>
        )}
        <div className="panel">
          <div className="panel-head">
            <span className="spark"><Icon name="groups" /></span>
            <div>
              <h2>Cần lượng nhỏ?</h2>
              <p className="small muted">Thành viên gần bạn chia lẻ, tặng, đổi</p>
            </div>
          </div>
          <Link className="btn secondary pill block" href="/sharing">Xem tin chia lẻ</Link>
          <Link className="btn secondary pill block mt-s" href="/group-buys">Mua chung gói lớn</Link>
        </div>
        <div className="panel">
          <div className="panel-head">
            <span className="spark"><Icon name="verified" /></span>
            <div>
              <h2>Bạn là chủ cửa hàng?</h2>
              <p className="small muted">Dành cho gói Pro: tự cập nhật bảng giá</p>
            </div>
          </div>
          <Link className="btn secondary pill block" href="/suppliers/lien-ket">Cửa hàng liên kết</Link>
        </div>
        <div className="panel" id="gui">
          <div className="panel-head">
            <span className="spark"><Icon name="add_circle" /></span>
            <div>
              <h2>Gửi cửa hàng</h2>
              <p className="small muted">Điều hành viên duyệt trước khi hiện</p>
            </div>
          </div>
          {user ? (
            <form action={submitSupplier} className="stack">
              <label className="field">Tên cửa hàng *<input name="name" required minLength={2} maxLength={120} /></label>
              <label className="field">Website hoặc trang bán hàng<input name="url" type="url" pattern="https://.*" placeholder="https://…" maxLength={300} /></label>
              <label className="field">Tỉnh, thành phố
                <select name="province" defaultValue={area ?? ''}>
                  <option value="">Chưa rõ / chỉ bán online</option>
                  {provinces.map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
                </select>
              </label>
              <label className="field">Địa chỉ ngắn<input name="city" maxLength={60} placeholder="Quận, phường hoặc chợ" /></label>
              <label className="small"><input type="checkbox" name="ships_nationwide" /> Giao hàng toàn quốc</label>
              <label className="field">Giới thiệu ngắn<textarea name="description" rows={3} maxLength={1000} placeholder="Chuyên loại nguyên liệu nào, có bán lẻ số lượng nhỏ không, có giấy tờ (COA, SDS) không…" /></label>
              <button className="btn pill block" type="submit">Gửi để duyệt</button>
            </form>
          ) : (
            <p className="small"><Link href="/login?next=/suppliers%23gui">Đăng nhập</Link> để gửi cửa hàng.</p>
          )}
        </div>
      </aside>
    </div>
  )
}
