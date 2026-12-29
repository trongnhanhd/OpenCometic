import Link from '@/components/Link'
import AutoSubmitSearch from '@/components/AutoSubmitSearch'
import { Pager } from '@/components/NavIcon'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { readAll } from '@/lib/read-all'
import BulkList, { type BulkAction, type BulkRow } from '@/components/admin/BulkList'
import RecipesModeration, { type ReviewCard } from '@/components/admin/RecipesModeration'
import AuditReport from '@/components/admin/AuditReport'
import AutoSubmitSelect from '@/components/AutoSubmitSelect'
import Icon from '@/components/Icon'
import { duplicateReason, type Duplicate } from '@/lib/duplicates'
import { RECIPE_STATUS, WARNING_CATEGORY, label } from '@/lib/labels'
import { gateNotes, gateStop, gateText, regionName, type LegalGate } from '@/lib/legal'
import type { AuditLevel, RecipeAudit } from '@/lib/recipe-audit'
import { loadReviewDetail, loadReviewHistory } from '@/lib/review-detail'
import { RECIPE_GROUPS, matches, recipeGroup, waited, type RecipeGroup } from '@/lib/review-queue'
import { moderateRecipes } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Kiểm duyệt công thức' }

const PAGE = 30
const NOTES = ['Trùng công thức đã có', 'Cách làm chưa đủ bước', 'Tỷ lệ chưa hợp lý', 'Thiếu mô tả công dụng', 'Tên chưa rõ']
const ACTIONS: Record<string, BulkAction> = {
  publish: { key: 'published', label: 'Đăng', icon: 'check_circle', past: 'Đã đăng', ask: { preset: ['preservation'], text: 'Xác nhận những phần máy không tự kết luận được rồi mới đăng.', approve: {
    preservation: 'Tôi đã xem chất bảo quản và pH, duyệt luôn cảnh báo bảo quản do hệ thống viết',
    legal: 'Tôi đã đối chiếu văn bản gốc của khu vực, các thành phần trên được phép dùng',
  } } },
  regions: { key: 'regions', label: 'Ghi khu vực đạt', icon: 'gavel', past: 'Đã ghi khu vực cho' },
  unpublish: { key: 'pending_review', label: 'Gỡ xuống', icon: 'remove_circle', past: 'Đã gỡ' },
  reject: { key: 'rejected', label: 'Trả về để sửa', icon: 'edit', past: 'Đã trả về', ask: { text: 'Tác giả thấy ghi chú này trên trang công thức và trong thông báo.', note: true, quick: NOTES } },
  archive: { key: 'archived', label: 'Lưu trữ', icon: 'inventory_2', past: 'Đã lưu trữ' },
  remove: { key: 'delete', label: 'Xoá hẳn', icon: 'delete_forever', past: 'Đã xoá', danger: true, ask: { text: 'Xoá rồi không lấy lại được. Mẻ làm, đánh giá, bình luận và ảnh của mọi thành viên ở công thức này cũng mất theo.', confirm: 'xoá' } },
}

type R = {
  id: string; slug: string; title_vi: string; status: string; version: number; created_at: string; updated_at: string; visibility: string
  target_regions: string[]; published_at: string | null; author_id: string | null; author_name: string | null; superseded_by: string | null; audit_level: AuditLevel | null
}
type Search = { xem?: string; ct?: string; nhom?: string; q?: string; loai?: string; loc?: string; sx?: string; trang?: string }

export default async function AdminRecipesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const { supabase, user, isStaff, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/recipes')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>
  const one = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const [q, loai, loc, sx] = [one(sp.q).slice(0, 100), one(sp.loai), one(sp.loc), one(sp.sx)]

  const { data: recipes } = await readAll<R>((a, b) =>
    supabase.from('recipes').select('id, slug, title_vi, status, version, created_at, updated_at, visibility, target_regions, published_at, author_id, author_name, superseded_by, audit_level:safety_audit_log->>level').order('title_vi').order('id').range(a, b))
  const found = recipes.filter((r) => (!q || matches(q, r.title_vi, r.id, r.slug, r.author_name)) && (!loai || r.visibility === loai))
  const count = new Map<RecipeGroup, number>()
  for (const r of found) count.set(recipeGroup(r), (count.get(recipeGroup(r)) ?? 0) + 1)
  // Tìm mà nhóm đang mở không có kết quả thì mở nhóm có kết quả đầu tiên
  const asked = RECIPE_GROUPS.find((g) => g.key === sp.nhom)
  const group = asked ?? RECIPE_GROUPS.find((g) => q && count.get(g.key)) ?? RECIPE_GROUPS[0]
  const waiting = group.key === 'cho-duyet' || group.key === 'da-go'
  // Bài chờ duyệt mở từng bài kèm bảng đối chiếu; cần xử lý nhiều bài một lúc thì đổi sang danh sách
  const single = group.key === 'cho-duyet' && sp.xem !== 'nhieu'
  const inGroup = found.filter((r) => recipeGroup(r) === group.key)

  const publishable = group.key !== 'dang-dang' && group.key !== 'nhap'
  // Bản đang đăng có thể rất nhiều nên chỉ kiểm những bản hiện trên trang (bên dưới)
  const loadGates = async (ids: string[]) => new Map((await Promise.all(Array.from({ length: Math.ceil(ids.length / 500) }, (_, i) =>
    supabase.rpc('recipe_legal_state', { p_ids: ids.slice(i * 500, i * 500 + 500) })))).flatMap(({ data, error }) => {
    if (error) throw new Error(error.message)
    return (data ?? []) as LegalGate[]
  }).map((g) => [g.recipe_id, g]))
  const [{ data: blockerRows }, { data: dupRows }, { data: soleAdmin }, waitingGates, sentRows] = await Promise.all([
    publishable ? supabase.rpc('recipe_publish_blockers_all') : Promise.resolve({ data: [] }),
    waiting ? supabase.rpc('recipe_duplicates_all') : Promise.resolve({ data: [] }),
    isAdmin ? supabase.rpc('is_sole_admin') : Promise.resolve({ data: false }),
    loadGates(waiting ? inGroup.map((r) => r.id) : []),
    // Xếp theo lúc gửi, không theo lần sửa gần nhất: ghi khu vực hay sửa chính tả không làm bài tụt xuống cuối
    waiting ? readAll<{ entity_id: string; from_status: string | null; created_at: string }>((a, b) =>
      supabase.from('moderation_events').select('entity_id, from_status, created_at').eq('entity_type', 'recipe').eq('to_status', 'pending_review').order('id').range(a, b)).then((x) => x.data) : [],
  ])
  // Ghi khu vực cũng để lại một dòng chờ duyệt sang chờ duyệt, không phải lượt gửi
  const sentAt = new Map(sentRows.filter((e) => e.from_status !== 'pending_review').map((e) => [e.entity_id, e.created_at]))
  const sentOf = (r: R) => sentAt.get(r.id) ?? r.created_at
  const blockers = new Map(((blockerRows ?? []) as { recipe_id: string; blockers: string[] | null }[]).map((b) => [b.recipe_id, b.blockers ?? []]))
  const dupsOf = new Map<string, Duplicate[]>()
  for (const d of (dupRows ?? []) as (Duplicate & { recipe_id: string })[]) dupsOf.set(d.recipe_id, [...(dupsOf.get(d.recipe_id) ?? []), d])
  const published = new Set(recipes.filter((r) => r.status === 'published').map((r) => r.id))

  // Lọc nhanh trong nhóm đang chờ
  const mine = (r: R) => r.author_id === user.id
  // Trang chỉ có một quản trị viên thì người đó tự đăng được công thức của mình (cùng luật với CSDL)
  const barred = (r: R) => mine(r) && !soleAdmin
  const legalStop = (id: string) => { const g = waitingGates.get(id); return g ? gateStop(g) : null }
  const flags: Record<string, (r: R) => boolean> = {
    'san-sang': (r) => !legalStop(r.id) && !blockers.get(r.id)?.length && !dupsOf.has(r.id) && !barred(r),
    'canh-bao': (r) => !!blockers.get(r.id)?.length,
    trung: (r) => dupsOf.has(r.id),
    'phap-ly': (r) => !!legalStop(r.id),
    'quet-do': (r) => r.audit_level === 'red',
    'chua-khu-vuc': (r) => r.target_regions.length === 0,
  }
  const FLAGS = !waiting ? [['quet-do', 'Quét ra lỗi đỏ'], ['chua-khu-vuc', 'Chưa có khu vực pháp lý']] as const : [['san-sang', 'Sẵn sàng đăng'], ['quet-do', 'Quét ra lỗi đỏ'], ['phap-ly', 'Vướng pháp lý'], ['canh-bao', 'Còn cảnh báo'], ['trung', 'Có thể trùng']] as const
  const flagged = waiting || group.key === 'dang-dang'
  const active = flagged && FLAGS.some(([k]) => k === loc) ? loc : ''
  const list = active ? inGroup.filter(flags[active]) : inGroup
  if (sx !== 'ten') list.sort((a, b) => (waiting ? sentOf(a).localeCompare(sentOf(b)) : b.updated_at.localeCompare(a.updated_at)))
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const page = Math.min(pages, Math.max(1, Number.parseInt(one(sp.trang), 10) || 1))
  const shown = list.slice((page - 1) * PAGE, page * PAGE)
  const ids = shown.map((r) => r.id)

  const warnIds = [...new Set(ids.flatMap((id) => blockers.get(id) ?? []))]
  const opened = shown.find((r) => r.id === sp.ct) ?? shown[0]
  const [gates, { data: warnRows }, { data: impactRows }, { data: auditRows }, history, detail] = await Promise.all([
    waiting ? Promise.resolve(waitingGates) : loadGates(ids),
    warnIds.length
      ? supabase.from('safety_warnings').select('id, scope, category, text_vi, created_by, created_by_name, status').in('id', warnIds)
      : Promise.resolve({ data: [] }),
    ids.length && isAdmin && group.key === 'luu-tru' ? supabase.rpc('recipe_delete_impact', { p_ids: ids }) : Promise.resolve({ data: [] }),
    ids.length && !single ? supabase.from('recipes').select('id, safety_audit_log').in('id', ids) : Promise.resolve({ data: [] }),
    loadReviewHistory(supabase, single ? [] : ids),
    single && opened ? loadReviewDetail(supabase, opened.id) : null,
  ])
  type W = { id: string; scope: string; category: string; text_vi: string; created_by: string | null; created_by_name: string | null; status: string }
  const warnings = new Map(((warnRows ?? []) as W[]).map((w) => [w.id, w]))
  const audits = new Map(((auditRows ?? []) as { id: string; safety_audit_log: RecipeAudit | null }[]).map((a) => [a.id, a.safety_audit_log]))
  type I = { recipe_id: string; makes: number; ratings: number; comments: number; photos: number; blocked: string | null }
  const impact = new Map(((impactRows ?? []) as I[]).map((i) => [i.recipe_id, i]))
  const auto = (id: string) => { const w = warnings.get(id); return !!w && w.scope === 'recipe' && w.category === 'preservation' && !w.created_by && w.created_by_name === 'Hệ thống OpenCosmetic' && w.status === 'pending_review' }
  // eslint-disable-next-line react-hooks/purity -- trang dựng trên máy chủ cho mỗi lượt xem
  const now = Date.now()

  const again = group.key === 'da-go' || group.key === 'luu-tru'
  /** Công thức còn vướng gì trước khi đăng, và khoản nào người duyệt tự xác nhận được */
  const stateOf = (r: R) => {
    const b = blockers.get(r.id) ?? []
    const gate = gates.get(r.id)
    const legal = gate ? gateStop(gate) : null
    const stop = barred(r) ? 'Công thức của bạn, cần một người khác trong ban điều hành đăng'
      : r.superseded_by && published.has(r.superseded_by) ? 'Đã có phiên bản mới đang đăng'
        : gate && ['none', 'fail'].includes(gate.state) ? legal
          : b.length ? `Còn ${b.length} cảnh báo nguy hiểm chưa duyệt` : legal
    // Vướng những khoản người duyệt xác nhận được thì nút Đăng mở hộp xác nhận
    const hard = barred(r) || !!(r.superseded_by && published.has(r.superseded_by)) || (!!gate && ['none', 'fail'].includes(gate.state)) || !b.every(auto)
    const needs = hard ? [] : [...(b.length ? ['preservation'] : []), ...(legal ? ['legal'] : [])]
    const sent = sentOf(r)
    return { b, dups: dupsOf.get(r.id) ?? [], gate, legal, stop, hard, needs, notes: needs.includes('legal') && gate ? gateNotes(gate) : [], sent, since: waited(sent, now) }
  }
  const cards: ReviewCard[] = !single ? [] : shown.map((r) => {
    const { b, dups, gate, stop, hard, needs, notes, sent, since } = stateOf(r)
    return {
      id: r.id, slug: r.slug, title: r.title_vi, author: r.author_name ?? 'OpenCosmetic', author_id: r.author_id, version: r.version, visibility: r.visibility, mine: mine(r),
      updated_at: r.updated_at, sent_at: sent, since: since ?? '', level: r.audit_level, stop, hard, needs, notes, suggest: gate?.state === 'none' ? gate.suggest : [],
      dups: dups.slice(0, 3).map((d) => ({ id: d.id, slug: d.slug, title: d.title_vi, reason: duplicateReason(d) })),
      warnings: b.filter((id) => !auto(id)).map((id) => ({ id, text: warnings.get(id)?.text_vi ?? id })),
    }
  })
  const rows: BulkRow[] = single ? [] : shown.map((r) => {
    const { b, dups, gate, legal, stop, needs, notes, since } = stateOf(r)
    const i = impact.get(r.id)
    const can: BulkRow['can'] = {}
    if (publishable) can.published = stop ?? true
    if (group.key === 'dang-dang') can.pending_review = true
    if (waiting) can.rejected = true
    if (gate?.state === 'none') can.regions = gate.suggest.length ? true : 'Chưa đạt trọn vẹn khu vực nào trong Việt Nam, ASEAN, EU'
    if (group.key !== 'luu-tru' && group.key !== 'nhap') can.archived = true
    if (group.key === 'luu-tru' && isAdmin) can.delete = i?.blocked ?? true
    const lost = i ? [[i.makes, 'mẻ làm'], [i.ratings, 'đánh giá'], [i.comments, 'bình luận'], [i.photos, 'ảnh']].filter(([n]) => Number(n) > 0).map(([n, t]) => `${n} ${t}`).join(', ') : ''
    return {
      id: r.id, title: r.title_vi, can, needs, notes: notes.length ? notes : undefined, impact: lost ? `mất ${lost}` : undefined,
      body: (
        <>
          <div className="bulk-title"><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link>
            {r.visibility === 'exclusive' && <span className="chip ai">Độc quyền</span>}{r.visibility === 'premium' && <span className="chip mint">Pro</span>}
            {mine(r) && <span className="chip">Của bạn</span>}
          </div>
          <div className="muted small">{r.author_name ?? 'OpenCosmetic'} · v{r.version} · {waiting ? (since === 'vừa xong' ? 'vừa gửi' : `chờ ${since}`) : `cập nhật ${new Date(r.updated_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`}</div>
          {(gate || b.length > 0 || dups.length > 0) && (
            <span className="chips m-0 dup-chips">
              {gate && (
                <Link className={`chip ${!legal ? 'mint' : gate.state === 'fail' ? 'danger' : 'warn'}`} href={`/recipes/${r.slug}#${gate.state === 'none' ? 'gui-duyet' : 'tuan-thu'}`} title={gateNotes(gate).join('\n') || undefined}>
                  <Icon name="gavel" /> {gateText(gate)}{gate.state === 'review' && !legal && ' (đã xác nhận)'}
                </Link>
              )}
              {gate?.state === 'none' && gate.suggest.length > 0 && <span className="chip">Tự kiểm: đạt {gate.suggest.map(regionName).join(', ')}</span>}
              {b.map((id) => {
                const w = warnings.get(id)
                return <Link key={id} className="chip danger" href={`/admin/warnings#${id}`} title={w?.text_vi}><Icon name="warning" /> {w ? label(WARNING_CATEGORY, w.category) : id}</Link>
              })}
              {dups.slice(0, 3).map((d) => (
                <Link key={d.id} className="chip warn" href={`/recipes/${r.slug}/compare?with=${d.slug}`} title={`${d.title_vi} (${label(RECIPE_STATUS, d.status)}${d.author_name ? `, ${d.author_name}` : ''}). Bấm để so sánh.`}>
                  <Icon name="content_copy" /> {d.title_vi}: {duplicateReason(d)}
                </Link>
              ))}
              {dups.length > 3 && <span className="chip">và {dups.length - 3} công thức khác</span>}
            </span>
          )}
          <AuditReport audit={audits.get(r.id) ?? null} history={history.get(r.id) ?? []} />
        </>
      ),
    }
  })
  const publish = again ? { ...ACTIONS.publish, label: 'Đăng lại', past: 'Đã đăng lại' } : ACTIONS.publish
  const actions: Record<RecipeGroup, BulkAction[]> = {
    'cho-duyet': [publish, ACTIONS.regions, ACTIONS.reject, ACTIONS.archive],
    'da-go': [publish, ACTIONS.regions, ACTIONS.reject, ACTIONS.archive],
    'dang-dang': [ACTIONS.unpublish, ACTIONS.regions, ACTIONS.archive],
    'tra-ve': [publish, ACTIONS.regions, ACTIONS.archive],
    'luu-tru': isAdmin ? [publish, ACTIONS.regions, ACTIONS.remove] : [publish, ACTIONS.regions],
    nhap: [],
  }
  const href = (o: Partial<Record<keyof Search, string>>) => {
    const u = new URLSearchParams(Object.entries({ nhom: group.key, xem: group.key === 'cho-duyet' && !single ? 'nhieu' : '', q, loai, loc: active, sx, ...o }).filter(([, v]) => v) as [string, string][])
    return `/admin/recipes?${u}`
  }

  return (
    <div>
      <header className="page-head"><h1>Kiểm duyệt công thức</h1></header>
      <nav className="group-tabs" aria-label="Nhóm công thức">
        {RECIPE_GROUPS.map((g) => (
          <Link key={g.key} href={href({ nhom: g.key, loc: '' })} aria-current={g.key === group.key ? 'page' : undefined}>{g.label} <span>{count.get(g.key) ?? 0}</span></Link>
        ))}
      </nav>
      <form method="get" className="review-find" key={`${group.key}|${loai}|${sx}`}>
        <input type="hidden" name="nhom" value={group.key} />
        {active && <input type="hidden" name="loc" value={active} />}
        {group.key === 'cho-duyet' && !single && <input type="hidden" name="xem" value="nhieu" />}
        <AutoSubmitSearch name="q" value={q} placeholder="Tìm tên, tác giả hoặc mã" aria-label="Tìm công thức" />
        <AutoSubmitSelect name="loai" defaultValue={loai} aria-label="Loại công thức">
          <option value="">Mọi loại</option><option value="public">Mở</option><option value="premium">Pro</option><option value="exclusive">Độc quyền</option>
        </AutoSubmitSelect>
        <AutoSubmitSelect name="sx" defaultValue={sx} aria-label="Sắp xếp">
          <option value="">{waiting ? 'Chờ lâu trước' : 'Mới cập nhật'}</option><option value="ten">Theo tên</option>
        </AutoSubmitSelect>
        <button className="btn secondary small pill" type="submit"><Icon name="search" /> Tìm</button>
      </form>
      {flagged && inGroup.length > 0 && (
        <div className="chips review-flags">
          <Link className={`chip${active ? '' : ' active'}`} href={href({ loc: '' })}>Tất cả {inGroup.length}</Link>
          {FLAGS.map(([k, t]) => <Link key={k} className={`chip${active === k ? ' active' : ''}`} href={href({ loc: k })}>{t} {inGroup.filter(flags[k]).length}</Link>)}
        </div>
      )}
      {group.key === 'cho-duyet' && shown.length > 0 && (
        <p className="small m-s">{single ? <Link href={href({ xem: 'nhieu' })}>Duyệt nhiều bài một lúc</Link> : <Link href={href({ xem: '' })}>Duyệt từng bài kèm bảng đối chiếu</Link>}</p>
      )}
      {shown.length === 0 ? (
        <p className="empty-state">{q || loai || active ? 'Không có công thức nào khớp trong nhóm này.' : group.empty}{(q || loai || active) && <> <Link href={href({ q: '', loai: '', loc: '' })}>Bỏ lọc</Link></>}</p>
      ) : single ? (
        <RecipesModeration key={`${page}|${active}|${q}|${loai}|${sx}`} cards={cards} first={detail} confirms={ACTIONS.publish.ask!.approve!} quickNotes={NOTES} />
      ) : (
        <BulkList key={`${group.key}|${page}|${active}|${q}|${loai}`} rows={rows} actions={actions[group.key]} primary={group.key === 'dang-dang' ? 'pending_review' : 'published'} run={moderateRecipes} noun="công thức" />
      )}
      {pages > 1 && (
        <Pager prev={page > 1 ? href({ trang: String(page - 1) }) : null} next={page < pages ? href({ trang: String(page + 1) }) : null}>
          <span className="muted small">Trang {page}/{pages}</span>
        </Pager>
      )}
    </div>
  )
}
