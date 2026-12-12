import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import UserLink from '@/components/UserLink'
import { fmtTime, initials } from '@/lib/forum'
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

  const canReview = !!user && s.status === 'visible' && !isOwner && mine?.status !== 'hidden'

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/suppliers">Nơi mua nguyên liệu</Link><span aria-hidden="true">/</span><span>{s.name}</span></nav>
        <Flash />
        <header className="supplier-hero">
          <span className="supplier-icon" aria-hidden="true"><Icon name="storefront" /></span>
          <div className="supplier-hero-main">
            <div className="chips">
              {s.city && <span className="chip">{s.city}</span>}
              {s.ships_nationwide && <span className="chip mint">Giao toàn quốc</span>}
              {s.status !== 'visible' && <span className="chip danger">{SUPPLIER_STATUS[s.status]}</span>}
            </div>
            <h1>{s.name}</h1>
            {s.description && <p className="lead prewrap">{s.description}</p>}
          </div>
        </header>
        <dl className="hero-stats">
          <div><dt>Điểm trung bình</dt><dd>{avgStars != null ? <>{avgStars.toFixed(1)} <small className="stars">{stars(avgStars)}</small></> : '–'}</dd></div>
          <div><dt>Đánh giá</dt><dd>{visible.length}</dd></div>
          <div><dt>Nguyên liệu có bán</dt><dd>{ings.length}</dd></div>
        </dl>

        <section className="detail-section">
          <div className="section-head"><h2 id="nguyen-lieu">Nguyên liệu có bán</h2><span className="count-pill">{ings.length}</span></div>
          {ings.length === 0 && <p className="muted">Chưa ai ghi nguyên liệu cho cửa hàng này.</p>}
          <ul className="chips ing-chips">
            {ings.map((i) => (
              <li key={i.ingredient_id} className="chip big">
                <Link href={`/ingredients/${i.ingredient_id}`}>{i.ingredient?.name_vi ?? i.ingredient_id}</Link>
                {user && (i.added_by === user.id || isStaff) && (
                  <form action={removeSupplierIngredient} style={{ display: 'inline' }}>
                    <input type="hidden" name="supplier_id" value={s.id} />
                    <input type="hidden" name="ingredient_id" value={i.ingredient_id} />
                    {' '}<button className="linkish small chip-x" type="submit" aria-label={`Gỡ ${i.ingredient?.name_vi ?? ''}`}>×</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {user && s.status === 'visible' && options.length > 0 && (
            <form action={addSupplierIngredient} className="inline-add">
              <input type="hidden" name="supplier_id" value={s.id} />
              <select name="ingredient_id" required defaultValue="">
                <option value="" disabled>Chọn nguyên liệu cửa hàng có bán…</option>
                {options.map((o) => <option key={o.id} value={o.id}>{o.name_vi} ({o.inci_name})</option>)}
              </select>
              <button className="btn secondary pill" type="submit"><Icon name="add_circle" /> Thêm</button>
            </form>
          )}
        </section>

        <section className="detail-section">
          <div className="section-head"><h2 id="danh-gia">Đánh giá</h2><span className="count-pill">{reviews.length}</span></div>
          {reviews.length === 0 && (
            <div className="empty-state"><Icon name="thumb_up" /><p>Chưa có đánh giá. Bạn đã mua ở đây? Hãy chấm điểm giúp mọi người.</p></div>
          )}
          <ol className="reply-list">
            {reviews.map((r) => (
              <li key={r.user_id} className={`reply-card${r.status === 'hidden' ? ' hidden-item' : ''}`}>
                <span className="avatar" aria-hidden="true">{initials(r.author?.display_name)}</span>
                <div className="reply-main">
                  <div className="reply-meta small">
                    <UserLink id={r.user_id} name={r.author?.display_name} />
                    <span className="stars">{stars(r.stars)}</span>
                    <span className="muted">{fmtTime(r.updated_at)}</span>
                    {r.status === 'hidden' && <span className="chip danger">Đã ẩn</span>}
                  </div>
                  {r.body && <div className="reply-body prewrap">{r.body}</div>}
                  {isStaff && (
                    <form action={hideSupplierReview} className="reply-tools small">
                      <input type="hidden" name="supplier_id" value={s.id} />
                      <input type="hidden" name="user_id" value={r.user_id} />
                      <button className="linkish" type="submit" name="status" value={r.status === 'hidden' ? 'visible' : 'hidden'}>
                        {r.status === 'hidden' ? 'Hiện lại' : 'Ẩn'}
                      </button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </article>

      <aside className="side-panel">
        <div className="card panel">
          <h3 className="aside-title"><Icon name="storefront" /> Thông tin cửa hàng</h3>
          <dl className="kv">
            {s.city && <><dt>Khu vực</dt><dd>{s.city}</dd></>}
            <dt>Giao hàng</dt><dd>{s.ships_nationwide ? 'Toàn quốc' : 'Hỏi cửa hàng'}</dd>
            {s.url && <><dt>Trang web</dt><dd><a href={s.url} rel="nofollow noopener ugc" target="_blank">{host(s.url)}</a></dd></>}
          </dl>
          <p className="small muted" style={{ margin: '0.75rem 0 0' }}>Thông tin do cộng đồng đóng góp. Hãy hỏi COA và hạn dùng khi mua.</p>
        </div>

        {canReview && (
          <form action={saveSupplierReview} className="card panel review-form">
            <h3 className="aside-title"><Icon name="thumb_up" /> {mine ? 'Sửa đánh giá của bạn' : 'Bạn đã mua ở đây?'}</h3>
            <input type="hidden" name="supplier_id" value={s.id} />
            <label className="field">
              <span>Số sao</span>
              <select name="stars" required defaultValue={mine?.stars ?? ''}>
                <option value="" disabled>Chọn số sao</option>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)} {n}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Nhận xét</span>
              <textarea name="body" rows={4} maxLength={1000} defaultValue={mine?.body ?? ''} placeholder="Chất lượng hàng, đóng gói, thời gian giao, có COA không…" />
            </label>
            <div className="manage-grid">
              <button className="btn pill" type="submit">Lưu đánh giá</button>
              {mine && <button className="btn secondary pill danger-btn" type="submit" formAction={deleteSupplierReview}>Xoá đánh giá</button>}
            </div>
          </form>
        )}
        {!user && (
          <div className="card panel tonal">
            <p style={{ margin: 0 }}><Link href={`/login?next=/suppliers/${s.id}`}>Đăng nhập</Link> để thêm nguyên liệu hoặc đánh giá cửa hàng.</p>
          </div>
        )}

        {isStaff && (
          <form action={moderateSupplier} className="card panel review-form">
            <h3 className="aside-title"><Icon name="gavel" /> Kiểm duyệt</h3>
            <input type="hidden" name="id" value={s.id} />
            <input type="hidden" name="back" value="detail" />
            <label className="field"><span>Lý do <span className="muted">(bắt buộc khi ẩn)</span></span><input name="note" maxLength={1000} /></label>
            <div className="manage-grid">
              {s.status !== 'visible' && <button className="btn pill" type="submit" name="status" value="visible">Duyệt / hiện</button>}
              {s.status !== 'hidden' && <button className="btn secondary pill" type="submit" name="status" value="hidden">Ẩn cửa hàng</button>}
            </div>
          </form>
        )}
      </aside>
    </div>
  )
}
