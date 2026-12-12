import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { stars } from '@/lib/ingredients'
import { SUPPLIER_SELECT, host, reviewStats, type Supplier } from '@/lib/suppliers'
import { submitSupplier } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Nơi mua nguyên liệu',
  description: 'Danh bạ cửa hàng bán nguyên liệu làm mỹ phẩm do cộng đồng OpenCosmetic đóng góp và đánh giá.',
  alternates: { canonical: '/suppliers' },
}

export default async function SuppliersPage({ searchParams }: { searchParams: Promise<{ q?: string; city?: string; ship?: string }> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  const [{ data }, { data: reviewRows }, { data: countRows }] = await Promise.all([
    supabase.from('suppliers').select(SUPPLIER_SELECT).eq('status', 'visible').order('name').limit(500),
    supabase.from('supplier_reviews').select('supplier_id, stars').eq('status', 'visible'),
    supabase.from('supplier_ingredients').select('supplier_id'),
  ])
  const all = (data ?? []) as Supplier[]
  const rating = reviewStats((reviewRows ?? []) as { supplier_id: number; stars: number }[])
  const ingCount = new Map<number, number>()
  for (const r of countRows ?? []) ingCount.set(r.supplier_id, (ingCount.get(r.supplier_id) ?? 0) + 1)
  const cities = [...new Set(all.map((s) => s.city).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'vi'))
  const q = (sp.q ?? '').trim().toLowerCase()
  const list = all
    .filter((s) => !q || s.name.toLowerCase().includes(q) || (s.description ?? '').toLowerCase().includes(q))
    .filter((s) => !sp.city || s.city === sp.city)
    .filter((s) => sp.ship !== '1' || s.ships_nationwide)
    .sort((a, b) => (rating(b.id)?.avg ?? 0) - (rating(a.id)?.avg ?? 0))
  const mine = user ? await supabase.from('suppliers').select('id, name, status').eq('created_by', user.id).neq('status', 'visible') : { data: [] }

  return (
    <article>
      <h1>Nơi mua nguyên liệu</h1>
      <p className="muted">
        Danh bạ do thành viên đóng góp: cửa hàng được điều hành viên duyệt trước khi hiện, thành viên ghi cửa hàng bán nguyên liệu nào
        và chấm điểm sau khi mua. Đây không phải quảng cáo; OpenCosmetic không nhận tiền từ cửa hàng nào.
      </p>
      <Flash />
      <form className="row-actions" method="get">
        <input name="q" defaultValue={sp.q ?? ''} placeholder="Tên cửa hàng" />
        <select name="city" defaultValue={sp.city ?? ''}>
          <option value="">Mọi nơi</option>
          {cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="small"><input type="checkbox" name="ship" value="1" defaultChecked={sp.ship === '1'} /> Giao toàn quốc</label>
        <button className="btn secondary small-btn" type="submit">Lọc</button>
      </form>
      {list.length === 0 && <p className="muted">Chưa có cửa hàng nào phù hợp.</p>}
      <ul className="forum-list">
        {list.map((s) => {
          const r = rating(s.id)
          return (
            <li key={s.id} className="card">
              <strong><Link href={`/suppliers/${s.id}`}>{s.name}</Link></strong>
              {r && <> · <span className="stars">{stars(r.avg)}</span> <span className="small">{r.avg.toFixed(1)} ({r.n})</span></>}
              <div className="small muted">
                {[s.city, s.ships_nationwide ? 'giao toàn quốc' : null, s.url ? host(s.url) : null, `${ingCount.get(s.id) ?? 0} nguyên liệu`].filter(Boolean).join(' · ')}
              </div>
              {s.description && <div className="small">{s.description}</div>}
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
      <h2 id="gui">Gửi cửa hàng</h2>
      {user ? (
        <form action={submitSupplier} className="card stack">
          <label>Tên cửa hàng *<input name="name" required minLength={2} maxLength={120} /></label>
          <label>Website hoặc trang bán hàng<input name="url" type="url" pattern="https://.*" placeholder="https://…" maxLength={300} /></label>
          <label>Thành phố<input name="city" maxLength={60} placeholder="Ví dụ: Hà Nội, TP. Hồ Chí Minh" /></label>
          <label className="small"><input type="checkbox" name="ships_nationwide" /> Giao hàng toàn quốc</label>
          <label>Giới thiệu ngắn<textarea name="description" rows={3} maxLength={1000} placeholder="Chuyên loại nguyên liệu nào, có bán lẻ số lượng nhỏ không, có giấy tờ (COA, MSDS) không…" /></label>
          <div><button className="btn" type="submit">Gửi để duyệt</button></div>
        </form>
      ) : (
        <p><Link href="/login?next=/suppliers%23gui">Đăng nhập</Link> để gửi cửa hàng.</p>
      )}
    </article>
  )
}
