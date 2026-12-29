import Link from '@/components/Link'
import AutoSubmitSearch from '@/components/AutoSubmitSearch'
import { Pager } from '@/components/NavIcon'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { readAll } from '@/lib/read-all'
import BulkList, { type BulkAction, type BulkRow } from '@/components/admin/BulkList'
import AutoSubmitSelect from '@/components/AutoSubmitSelect'
import Icon from '@/components/Icon'
import { SEVERITY, WARNING_CATEGORY, WARNING_STATUS, label } from '@/lib/labels'
import { matches } from '@/lib/review-queue'
import { moderateWarnings } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Duyệt cảnh báo an toàn' }

const PAGE = 30
const GROUPS = [
  { key: 'can-xu-ly', label: 'Cần xử lý', status: ['pending_review', 'needs_changes'] },
  { key: 'da-duyet', label: 'Đã duyệt', status: ['approved'] },
  { key: 'tu-choi', label: 'Từ chối', status: ['rejected'] },
]
const APPROVE: BulkAction = { key: 'approved', label: 'Duyệt', icon: 'check_circle', past: 'Đã duyệt' }
const CHANGES: BulkAction = { key: 'needs_changes', label: 'Cần sửa', icon: 'edit', past: 'Đã báo cần sửa', ask: { text: 'Ghi rõ chỗ cần sửa để người viết cảnh báo biết.', note: true } }
const REJECT: BulkAction = { key: 'rejected', label: 'Từ chối', icon: 'remove_circle', past: 'Đã từ chối', ask: { text: 'Cảnh báo bị từ chối không còn chặn đăng công thức.', note: true } }
const BACK: BulkAction = { key: 'pending_review', label: 'Đưa về chờ duyệt', icon: 'history', past: 'Đã đưa về chờ duyệt' }

type W = {
  id: string; scope: string; target_id: string | null; severity: string; category: string; text_vi: string; status: string
  created_by: string | null; created_by_name: string | null; created_at: string; review_note: string | null; creator: { display_name: string } | null
}
type Search = { nhom?: string; q?: string; muc?: string; trang?: string }

export default async function AdminWarningsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const { supabase, user, isStaff, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/warnings')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>
  const one = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const [q, muc] = [one(sp.q).slice(0, 100), one(sp.muc)]
  const group = GROUPS.find((g) => g.key === sp.nhom) ?? GROUPS[0]
  const [{ data: warnings }, { data: recipes }, { data: ingredients }, { data: soleAdmin }] = await Promise.all([
    readAll<W>((a, b) => supabase.from('safety_warnings')
      .select('id, scope, target_id, severity, category, text_vi, status, created_by, created_by_name, created_at, review_note, creator:profiles!safety_warnings_created_by_fkey(display_name)')
      .order('created_at').order('id').range(a, b)),
    readAll<{ id: string; slug: string; title_vi: string; author_id: string | null }>((a, b) => supabase.from('recipes').select('id, slug, title_vi, author_id').order('id').range(a, b)),
    readAll<{ id: string; name_vi: string }>((a, b) => supabase.from('ingredients').select('id, name_vi').order('id').range(a, b)),
    isAdmin ? supabase.rpc('is_sole_admin') : Promise.resolve({ data: false }),
  ])
  const recipeById = new Map(recipes.map((r) => [r.id, r]))
  const ingName = new Map(ingredients.map((i) => [i.id, i.name_vi]))
  const about = (w: W) => (w.scope === 'global' ? 'Mọi công thức' : (recipeById.get(w.target_id!)?.title_vi ?? ingName.get(w.target_id!) ?? w.target_id ?? ''))

  const found = warnings.filter((w) => (!muc || w.severity === muc) && (!q || matches(q, about(w), w.text_vi, w.id)))
  const rank: Record<string, number> = { danger: 0, warning: 1, info: 2 }
  const list = found.filter((w) => group.status.includes(w.status)).sort((a, b) => rank[a.severity] - rank[b.severity])
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const page = Math.min(pages, Math.max(1, Number.parseInt(one(sp.trang), 10) || 1))
  const rows: BulkRow[] = list.slice((page - 1) * PAGE, page * PAGE).map((w) => {
    const r = w.scope === 'recipe' ? recipeById.get(w.target_id!) : undefined
    const can: BulkRow['can'] = {}
    // Cùng luật với CSDL: người viết cảnh báo và tác giả công thức không tự xử lý được, chỉ đưa về chờ duyệt
    const own = r?.author_id === user.id
    const stop = own && soleAdmin ? 'Cảnh báo của công thức bạn: chỉ duyệt được, không trả về hay từ chối được'
      : w.created_by === user.id ? 'Cảnh báo của bạn, cần một người khác trong ban điều hành xử lý'
      : own ? 'Cảnh báo của công thức bạn, cần một người khác trong ban điều hành xử lý' : true
    // Quản trị viên duy nhất duyệt được cảnh báo của công thức mình, nhưng không gạt đi được
    if (w.status !== 'approved') can.approved = own && soleAdmin ? true : stop
    if (w.status !== 'needs_changes') can.needs_changes = stop
    if (w.status !== 'rejected') can.rejected = stop
    if (group.key !== 'can-xu-ly') can.pending_review = true
    return {
      id: w.id, title: about(w), can,
      body: (
        <>
          <div className="bulk-title">
            {r ? <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link> : w.scope === 'ingredient' && w.target_id ? <Link href={`/ingredients/${w.target_id}`}>{about(w)}</Link> : <strong>{about(w)}</strong>}
            <span className={`chip ${w.severity === 'danger' ? 'danger' : w.severity === 'warning' ? 'warn' : ''}`}>{label(SEVERITY, w.severity)}</span>
            <span className="chip">{label(WARNING_CATEGORY, w.category)}</span>
            {w.status === 'needs_changes' && <span className="chip">{label(WARNING_STATUS, w.status)}</span>}
          </div>
          <details className="warn-text small"><summary>{w.text_vi}</summary></details>
          <div className="muted small">{w.creator?.display_name ?? w.created_by_name ?? 'Không rõ người viết'} · {new Date(w.created_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}{w.review_note && <> · Ghi chú duyệt: {w.review_note}</>}</div>
        </>
      ),
    }
  })
  const href = (o: Partial<Record<keyof Search, string>>) => `/admin/warnings?${new URLSearchParams(Object.entries({ nhom: group.key, q, muc, ...o }).filter(([, v]) => v) as [string, string][])}`

  return (
    <div>
      <header className="page-head"><h1>Duyệt cảnh báo an toàn</h1></header>
      <nav className="group-tabs" aria-label="Nhóm cảnh báo">
        {GROUPS.map((g) => (
          <Link key={g.key} href={href({ nhom: g.key })} aria-current={g.key === group.key ? 'page' : undefined}>{g.label} <span>{found.filter((w) => g.status.includes(w.status)).length}</span></Link>
        ))}
      </nav>
      <form method="get" className="review-find" key={`${group.key}|${muc}`}>
        <input type="hidden" name="nhom" value={group.key} />
        <AutoSubmitSearch name="q" value={q} placeholder="Tìm công thức, nguyên liệu hoặc nội dung" aria-label="Tìm cảnh báo" />
        <AutoSubmitSelect name="muc" defaultValue={muc} aria-label="Mức độ">
          <option value="">Mọi mức độ</option>{Object.entries(SEVERITY).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </AutoSubmitSelect>
        <button className="btn secondary small pill" type="submit"><Icon name="search" /> Tìm</button>
      </form>
      {rows.length === 0
        ? <p className="empty-state">{q || muc ? 'Không có cảnh báo nào khớp.' : 'Không có cảnh báo nào trong nhóm này.'}{(q || muc) && <> <Link href={href({ q: '', muc: '' })}>Bỏ lọc</Link></>}</p>
        : <BulkList key={`${group.key}|${page}|${q}|${muc}`} rows={rows} actions={group.key === 'can-xu-ly' ? [APPROVE, CHANGES, REJECT] : [APPROVE, BACK, CHANGES, REJECT]} primary="approved" run={moderateWarnings} noun="cảnh báo" />}
      {pages > 1 && (
        <Pager prev={page > 1 ? href({ trang: String(page - 1) }) : null} next={page < pages ? href({ trang: String(page + 1) }) : null}>
          <span className="muted small">Trang {page}/{pages}</span>
        </Pager>
      )}
    </div>
  )
}
