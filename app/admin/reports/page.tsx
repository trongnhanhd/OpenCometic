import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { fmtTime } from '@/lib/forum'
import { REPORT_ENTITY, REPORT_REASON, REPORT_STATUS } from '@/lib/reports'
import { hideAndResolveReport, resolveReport } from '@/app/reports/actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Báo cáo vi phạm' }

type Report = {
  id: number
  entity_type: string
  entity_id: string
  reason: string
  note: string | null
  status: string
  resolution: string | null
  created_at: string
  resolved_at: string | null
  reporter: { display_name: string } | null
}
type Target = { href: string; title: string; excerpt: string; status?: string }

const cut = (s: string | null | undefined, n = 300) => (s && s.length > n ? `${s.slice(0, n)}…` : s ?? '')

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/reports')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>
  const status = sp.s === 'closed' ? 'closed' : 'open'

  let q = supabase
    .from('content_reports')
    .select('id, entity_type, entity_id, reason, note, status, resolution, created_at, resolved_at, reporter:profiles!content_reports_reporter_id_fkey(display_name)')
    .limit(200)
  q = status === 'open' ? q.eq('status', 'open').order('created_at') : q.neq('status', 'open').order('resolved_at', { ascending: false })
  const { data, error } = await q
  const reports = (data ?? []) as unknown as Report[]

  // Gom báo cáo theo nội dung, lấy nội dung để điều hành viên xem nhanh
  const ids = (t: string) => [...new Set(reports.filter((r) => r.entity_type === t).map((r) => r.entity_id))]
  const nums = (t: string) => ids(t).filter((x) => /^\d+$/.test(x)).map(Number)
  const ratingKeys = ids('rating')
  const ratingRecipes = [...new Set(ratingKeys.map((k) => k.split(':')[0]))]
  const [rc, cm, fp, fr, ir, rt] = await Promise.all([
    ids('recipe').length ? supabase.from('recipes').select('id, slug, title_vi, status').in('id', ids('recipe')) : { data: [] },
    nums('comment').length ? supabase.from('comments').select('id, body, status, recipe:recipes(slug, title_vi)').in('id', nums('comment')) : { data: [] },
    nums('forum_post').length ? supabase.from('forum_posts').select('id, title, body, status').in('id', nums('forum_post')) : { data: [] },
    nums('forum_reply').length ? supabase.from('forum_replies').select('id, post_id, body, status').in('id', nums('forum_reply')) : { data: [] },
    nums('ingredient_review').length
      ? supabase.from('ingredient_reviews').select('id, ingredient_id, body, where_to_buy, status, ingredient:ingredients(name_vi)').in('id', nums('ingredient_review'))
      : { data: [] },
    ratingRecipes.length
      ? supabase.from('ratings').select('recipe_id, user_id, stars, body, status, recipe:recipes(slug, title_vi)').in('recipe_id', ratingRecipes)
      : { data: [] },
  ])
  const targets = new Map<string, Target>()
  type R = Record<string, unknown> & { id: number | string }
  for (const x of (rc.data ?? []) as R[]) targets.set(`recipe:${x.id}`, { href: `/recipes/${x.slug}`, title: String(x.title_vi), excerpt: '', status: String(x.status) })
  for (const x of (cm.data ?? []) as R[]) {
    const rec = x.recipe as { slug: string; title_vi: string } | null
    targets.set(`comment:${x.id}`, { href: rec ? `/recipes/${rec.slug}#cong-dong` : '#', title: `Bình luận ở “${rec?.title_vi ?? '?'}”`, excerpt: cut(String(x.body)), status: String(x.status) })
  }
  for (const x of (fp.data ?? []) as R[]) targets.set(`forum_post:${x.id}`, { href: `/community/${x.id}`, title: String(x.title), excerpt: cut(String(x.body)), status: String(x.status) })
  for (const x of (fr.data ?? []) as R[]) targets.set(`forum_reply:${x.id}`, { href: `/community/${x.post_id}#tra-loi`, title: `Trả lời trong bài #${x.post_id}`, excerpt: cut(String(x.body)), status: String(x.status) })
  for (const x of (ir.data ?? []) as R[]) {
    const ing = x.ingredient as { name_vi: string } | null
    targets.set(`ingredient_review:${x.id}`, {
      href: `/ingredients/${encodeURIComponent(String(x.ingredient_id))}`,
      title: `Đánh giá nguyên liệu ${ing?.name_vi ?? ''}`,
      excerpt: cut([x.body, x.where_to_buy ? `Nơi mua: ${x.where_to_buy}` : ''].filter(Boolean).join(' · ')),
      status: String(x.status),
    })
  }

  for (const x of (rt.data ?? []) as unknown as (R & { recipe_id: string; user_id: string })[]) {
    const k = `rating:${x.recipe_id}:${x.user_id}`
    if (!ratingKeys.includes(`${x.recipe_id}:${x.user_id}`)) continue
    const rec = x.recipe as { slug: string; title_vi: string } | null
    targets.set(k, {
      href: rec ? `/recipes/${rec.slug}#danh-gia` : '#',
      title: `Đánh giá ${x.stars}★ cho “${rec?.title_vi ?? x.recipe_id}”`,
      excerpt: cut(String(x.body ?? '')),
      status: String(x.status),
    })
  }

  const groups = new Map<string, Report[]>()
  for (const r of reports) {
    const k = `${r.entity_type}:${r.entity_id}`
    groups.set(k, [...(groups.get(k) ?? []), r])
  }

  return (
    <>
      <header className="page-head">
        <h1>Báo cáo vi phạm</h1>
      <p className="lead">
        Thành viên báo cáo công thức, bình luận, bài và trả lời cộng đồng, đánh giá nguyên liệu. Xử lý một báo cáo sẽ đóng mọi báo cáo
        đang mở của cùng nội dung. Công thức bị báo cáo được gỡ hoặc trả về ở <Link href="/admin/recipes?nhom=dang-dang">trang kiểm duyệt công thức</Link>.
      </p>
      </header>
      <Flash />
      <p className="chips admin-filter">
        <Link className={`chip big${status === 'open' ? ' active' : ''}`} href="/admin/reports">Đang mở</Link>
        <Link className={`chip big${status === 'closed' ? ' active' : ''}`} href="/admin/reports?s=closed">Đã đóng</Link>
      </p>
      {error && <p className="error">Không tải được báo cáo: {error.message}</p>}
      {groups.size === 0 && <p className="muted">{status === 'open' ? 'Không có báo cáo nào đang mở.' : 'Chưa có báo cáo nào được đóng.'}</p>}
      <h2 className="sr-only">Nội dung bị báo cáo</h2>
      <ul className="forum-list">
        {[...groups.entries()].map(([k, rs]) => {
          const t = targets.get(k)
          const first = rs[0]
          return (
            <li key={k} className="card admin-item">
              <div className="chips m-0">
                <span className="chip">{REPORT_ENTITY[first.entity_type] ?? first.entity_type}</span>
                <span className="chip danger">{rs.length} báo cáo</span>
                {t?.status && t.status !== 'visible' && t.status !== 'published' && <span className="chip">Nội dung: {t.status === 'hidden' ? 'đã ẩn' : t.status}</span>}
              </div>
              <h3 className="admin-item-title">
                {t ? <Link href={t.href}>{t.title}</Link> : <span className="muted">Nội dung đã bị xoá ({k})</span>}
              </h3>
              {t?.excerpt && <p className="small prewrap m-0">{t.excerpt}</p>}
              <ul className="small report-lines">
                {rs.map((r) => (
                  <li key={r.id}>
                    <strong>{REPORT_REASON[r.reason] ?? r.reason}</strong> · {r.reporter?.display_name ?? 'Thành viên'} · {fmtTime(r.created_at)}
                    {r.note && <> – <span className="prewrap">{r.note}</span></>}
                    {r.status !== 'open' && <> · <em>{REPORT_STATUS[r.status]}</em>{r.resolution && <>: {r.resolution}</>}</>}
                  </li>
                ))}
              </ul>
              {status === 'open' && (
                <form action={resolveReport} className="row-actions admin-actions">
                  <input type="hidden" name="id" value={first.id} />
                  <input name="note" placeholder="Ghi chú xử lý (không bắt buộc)" maxLength={500} />
                  {first.entity_type !== 'recipe' && t && t.status !== 'hidden' && (
                    <button className="btn small-btn" type="submit" name="status" value="resolved" formAction={hideAndResolveReport}>Ẩn nội dung</button>
                  )}
                  <button className="btn secondary small-btn" type="submit" name="status" value="resolved">Đã xử lý</button>
                  <button className="btn secondary small-btn" type="submit" name="status" value="dismissed">Không vi phạm</button>
                </form>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

