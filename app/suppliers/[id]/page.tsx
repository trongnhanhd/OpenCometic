import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { fmtTime } from '@/lib/forum'
import { stars } from '@/lib/ingredients'
import { SUPPLIER_SELECT, SUPPLIER_STATUS, host, type Supplier } from '@/lib/suppliers'
import { addSupplierIngredient, deleteSupplierReview, hideSupplierReview, moderateSupplier, removeSupplierIngredient, saveSupplierReview } from '../actions'

export const dynamic = 'force-dynamic'

type Params = { id: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params
  const { supabase } = await getViewer()
  const { data } = /^\d{1,18}$/.test(id) ? await supabase.from('suppliers').select('name, status, description').eq('id', id).maybeSingle() : { data: null }
  if (!data) return { title: 'Không tìm thấy' }
  return {
    title: `${data.name}: nơi mua nguyên liệu`,
    description: data.description ?? undefined,
    alternates: { canonical: `/suppliers/${id}` },
    robots: data.status === 'visible' ? undefined : { index: false },
  }
}

type Review = { user_id: string; stars: number; body: string | null; status: string; updated_at: string; author: { display_name: string } | null }

export default async function SupplierPage({ params }: { params: Promise<Params> }) {
  const { id } = await params
  if (!/^\d{1,18}$/.test(id)) notFound()
  const { supabase, user, isStaff } = await getViewer()
  const { data } = await supabase.from('suppliers').select(SUPPLIER_SELECT).eq('id', id).maybeSingle()
  const s = data as Supplier | null
  if (!s) notFound()
  const [{ data: ingRows }, { data: reviewRows }, { data: allIngs }] = await Promise.all([
    supabase.from('supplier_ingredients').select('ingredient_id, added_by, ingredient:ingredients(name_vi, inci_name)').eq('supplier_id', s.id),
    supabase.from('supplier_reviews').select('user_id, stars, body, status, updated_at, author:profiles(display_name)').eq('supplier_id', s.id).order('updated_at', { ascending: false }),
    user && s.status === 'visible' ? supabase.from('ingredients').select('id, name_vi, inci_name').order('name_vi').limit(1000) : Promise.resolve({ data: [] }),
  ])
  const ings = ((ingRows ?? []) as unknown as { ingredient_id: string; added_by: string | null; ingredient: { name_vi: string; inci_name: string } | null }[])
    .sort((a, b) => (a.ingredient?.name_vi ?? '').localeCompare(b.ingredient?.name_vi ?? '', 'vi'))
  const reviews = (reviewRows ?? []) as unknown as Review[]
  const visible = reviews.filter((r) => r.status === 'visible')
  const avgStars = visible.length ? visible.reduce((n, r) => n + r.stars, 0) / visible.length : null
  const mine = reviews.find((r) => r.user_id === user?.id)
  const listed = new Set(ings.map((i) => i.ingredient_id))
  const options = ((allIngs ?? []) as { id: string; name_vi: string; inci_name: string }[]).filter((i) => !listed.has(i.id))
  const isOwner = !!user && s.created_by === user.id

  return (
    <article>
      <p><Link href="/suppliers">← Nơi mua nguyên liệu</Link></p>
      <h1>{s.name}</h1>
      {s.status !== 'visible' && <p className="chip">{SUPPLIER_STATUS[s.status]}</p>}
      <p className="small muted">
        {[s.city, s.ships_nationwide ? 'giao toàn quốc' : null].filter(Boolean).join(' · ')}
        {s.url && <> · <a href={s.url} rel="nofollow noopener ugc" target="_blank">{host(s.url)}</a></>}
        {avgStars != null && <> · <span className="stars">{stars(avgStars)}</span> {avgStars.toFixed(1)} từ {visible.length} đánh giá</>}
      </p>
      <Flash />
      {s.description && <p className="prewrap">{s.description}</p>}

      {isStaff && (
        <form action={moderateSupplier} className="row-actions card">
          <input type="hidden" name="id" value={s.id} />
          <input type="hidden" name="back" value="detail" />
          <input name="note" maxLength={1000} placeholder="Lý do (bắt buộc khi ẩn)" />
          {s.status !== 'visible' && <button className="btn small-btn" type="submit" name="status" value="visible">Duyệt / hiện</button>}
          {s.status !== 'hidden' && <button className="btn secondary small-btn" type="submit" name="status" value="hidden">Ẩn</button>}
        </form>
      )}

      <h2 id="nguyen-lieu">Nguyên liệu có bán ({ings.length})</h2>
      {ings.length === 0 && <p className="muted">Chưa ai ghi nguyên liệu cho cửa hàng này.</p>}
      <ul className="chips">
        {ings.map((i) => (
          <li key={i.ingredient_id} className="chip">
            <Link href={`/ingredients/${i.ingredient_id}`}>{i.ingredient?.name_vi ?? i.ingredient_id}</Link>
            {user && (i.added_by === user.id || isStaff) && (
              <form action={removeSupplierIngredient} style={{ display: 'inline' }}>
                <input type="hidden" name="supplier_id" value={s.id} />
                <input type="hidden" name="ingredient_id" value={i.ingredient_id} />
                {' '}<button className="linkish small" type="submit" aria-label="Gỡ">×</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      {user && s.status === 'visible' && options.length > 0 && (
        <form action={addSupplierIngredient} className="row-actions">
          <input type="hidden" name="supplier_id" value={s.id} />
          <select name="ingredient_id" required defaultValue="">
            <option value="" disabled>Chọn nguyên liệu cửa hàng có bán…</option>
            {options.map((o) => <option key={o.id} value={o.id}>{o.name_vi} ({o.inci_name})</option>)}
          </select>
          <button className="btn secondary small-btn" type="submit">Thêm</button>
        </form>
      )}

      <h2 id="danh-gia">Đánh giá</h2>
      {reviews.length === 0 && <p className="muted">Chưa có đánh giá.</p>}
      <ul className="forum-list">
        {reviews.map((r) => (
          <li key={r.user_id} className="card">
            <span className="stars">{stars(r.stars)}</span> <UserLink id={r.user_id} name={r.author?.display_name} />
            <span className="small muted"> · {fmtTime(r.updated_at)}{r.status === 'hidden' && ' · đã ẩn'}</span>
            {r.body && <div className="prewrap small">{r.body}</div>}
            {isStaff && (
              <form action={hideSupplierReview} style={{ display: 'inline' }}>
                <input type="hidden" name="supplier_id" value={s.id} />
                <input type="hidden" name="user_id" value={r.user_id} />
                <button className="linkish small" type="submit" name="status" value={r.status === 'hidden' ? 'visible' : 'hidden'}>
                  {r.status === 'hidden' ? 'Hiện lại' : 'Ẩn'}
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
      {user && s.status === 'visible' && !isOwner && mine?.status !== 'hidden' && (
        <form action={saveSupplierReview} className="card stack">
          <input type="hidden" name="supplier_id" value={s.id} />
          <label>
            {mine ? 'Sửa đánh giá của bạn' : 'Bạn đã mua ở đây? Chấm điểm'}
            <select name="stars" required defaultValue={mine?.stars ?? ''}>
              <option value="" disabled>Chọn số sao</option>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)} {n}</option>)}
            </select>
          </label>
          <textarea name="body" rows={3} maxLength={1000} defaultValue={mine?.body ?? ''} placeholder="Chất lượng hàng, đóng gói, thời gian giao, có COA không…" />
          <div className="row-actions">
            <button className="btn" type="submit">Lưu đánh giá</button>
            {mine && <button className="btn secondary small-btn" type="submit" formAction={deleteSupplierReview}>Xoá đánh giá</button>}
          </div>
        </form>
      )}
      {!user && <p className="small"><Link href={`/login?next=/suppliers/${s.id}`}>Đăng nhập</Link> để thêm nguyên liệu hoặc đánh giá.</p>}
    </article>
  )
}
