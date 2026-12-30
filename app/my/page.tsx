import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import LinkCards from '@/components/LinkCards'
import { CAMPAIGN_PATH, MAKER_DESK, WORKSPACE_PATH } from '@/lib/campaign'
import { GENTLE_PATH, gentleBySlug } from '@/lib/gentle-list'
import Icon from '@/components/Icon'
import Plant from '@/components/Plant'
import DateList from '@/components/journey/DateList'
import PendingRecipes from '@/components/recipes/PendingRecipes'
import RecipeTabs from '@/components/recipes/RecipeTabs'
import type { RecipeAudit } from '@/lib/recipe-audit'
import { loadMarketOpen } from '@/lib/market-open'
import { section } from '@/lib/sections'
import { RECIPE_STATUS, SEVERITY, WARNING_CATEGORY, WARNING_STATUS, label } from '@/lib/labels'
import { updateMyWarning, updateProfile } from './actions'
import { loadJourneys } from '@/lib/journey-load'
import { researchTodos, type TodoCheck, type TodoMake, type TodoSource, type TodoUse } from '@/lib/research-todo'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Của tôi' }

type MyWarning = {
  id: string
  scope: string
  target_id: string | null
  severity: string
  category: string
  text_vi: string
  status: string
  review_note: string | null
  created_at: string
  reviewed_at: string | null
}

export default async function MyRecipes() {
  const { supabase, user, isStaff, isPremium } = await getViewer()
  if (!user) redirect('/login?next=/my')
  const [{ data }, { data: warnData }, { data: me }, market, { count: businessPlans }, { data: businessUntil }, { data: tSrc }, { data: tMakes }, { data: tPantry }, { data: lead }] = await Promise.all([
    supabase
      .from('recipes')
      .select('id, slug, title_vi, status, version, updated_at, visibility, reviewer_notes, safety_audit_log')
      .eq('author_id', user.id)
      .order('updated_at', { ascending: false }),
    supabase
      .from('safety_warnings')
      .select('id, scope, target_id, severity, category, text_vi, status, review_note, created_at, reviewed_at')
      .eq('created_by', user.id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.from('profiles').select('display_name, bio').eq('id', user.id).maybeSingle(),
    loadMarketOpen(),
    supabase.from('premium_plans').select('id', { count: 'exact', head: true }).eq('tier', 'business').eq('active', true),
    supabase.rpc('my_business_until'),
    // Việc đang dở trong vòng nghiên cứu
    supabase.from('my_ingredient_sources').select('id, name, stage, ingredient_id'),
    supabase.from('recipe_makes').select('id, made_on, recipe:recipes(slug, title_vi), make_checks(make_id, week, separated, mold, smell_changed, color_changed), make_ingredient_sources(make_id, source_id)').eq('user_id', user.id).order('made_on', { ascending: false }).limit(60),
    supabase.from('my_pantry').select('ingredient_id, expires_on, ingredient:ingredients(name_vi)'),
    supabase.from('campaign_leads').select('segment, formula').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ])
  // Khu cửa hàng và tiếp thị hiện khi gói Business đã mở bán
  const shopsOpen = isStaff || !!businessPlans || !!businessUntil
  const myMakes = (tMakes ?? []) as unknown as (TodoMake & { make_checks: TodoCheck[]; make_ingredient_sources: TodoUse[] })[]
  const todos = researchTodos({
    sources: (tSrc ?? []) as TodoSource[],
    makes: myMakes,
    checks: myMakes.flatMap((m) => m.make_checks),
    uses: myMakes.flatMap((m) => m.make_ingredient_sources),
    pantry: ((tPantry ?? []) as unknown as { ingredient_id: string; expires_on: string | null; ingredient: { name_vi: string } | null }[])
      .map((p) => ({ ingredient_id: p.ingredient_id, expires_on: p.expires_on, name: p.ingredient?.name_vi ?? p.ingredient_id })),
  })
  const got = lead?.formula ? gentleBySlug(lead.formula) : null
  const recipes = data ?? []
  const waiting = recipes.filter((r) => r.status === 'pending_review')
  const [journeys, { data: sentRows }] = await Promise.all([
    loadJourneys(supabase, user.id, recipes),
    waiting.length
      ? supabase.from('recipe_reviews_history').select('recipe_id, from_status, created_at').eq('to_status', 'pending_review').in('recipe_id', waiting.map((r) => r.id)).order('id')
      : { data: null },
  ])
  const dates = recipes.flatMap((r) => (journeys.get(r.id)?.dates ?? []).map((d) => ({ ...d, note: r.title_vi }))).sort((a, b) => a.day.localeCompare(b.day))
  const rejected = recipes.filter((r) => r.status === 'rejected')
  const sentAt = new Map(((sentRows ?? []) as { recipe_id: string; from_status: string | null; created_at: string }[]).filter((x) => x.from_status !== 'pending_review').map((x) => [x.recipe_id, x.created_at]))
  const warnings = (warnData ?? []) as MyWarning[]
  const recipeSlug = new Map(recipes.map((r) => [r.id, r.slug]))
  const needsChanges = warnings.filter((w) => w.status === 'needs_changes').length

  const count = (st: string) => recipes.filter((r) => r.status === st).length
  const STATUS_CHIP: Record<string, string> = { published: 'mint', pending_review: '', draft: '', rejected: 'danger', archived: '' }
  const statuses = Object.keys(STATUS_CHIP).filter((st) => count(st) > 0)

  const recipesTab = (
    <>
      <div className="section-head">
        <h2 id="cong-thuc-cua-toi">Công thức của tôi</h2>
        <div className="row">
          <Link className="btn secondary pill" href="/recipes/dong-gop"><Icon name="share" /> Đóng góp công thức</Link>
          <Link className="btn pill" href="/recipes/new"><Icon name="add_circle" /> Tạo công thức</Link>
        </div>
      </div>
      {waiting.length > 0 && <PendingRecipes rows={waiting.map((r) => ({ ...r, sent_at: sentAt.get(r.id) ?? r.updated_at, audit: r.safety_audit_log as RecipeAudit | null }))} />}
      {statuses.length > 0 && <p className="small muted">{statuses.map((st) => `${count(st)} ${label(RECIPE_STATUS, st).toLowerCase()}`).join(' · ')}</p>}
      {recipes.length === 0 ? (
        <div className="empty-state">
          <Icon name="science" />
          <p>Bạn chưa có công thức nào.</p>
          <p className="small"><Link href="/recipes/new">Soạn công thức đầu tiên</Link></p>
        </div>
      ) : (
        <div className="table-wrap data-table">
          <table>
            <thead><tr><th>Công thức</th><th>Trạng thái</th><th className="num">Phiên bản</th><th>Cập nhật</th></tr></thead>
            <tbody>
              {recipes.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link className="row-title" href={`/recipes/${r.slug}`}>{r.title_vi}</Link>
                    {r.reviewer_notes && ['rejected', 'draft'].includes(r.status) && <div className="row-sub prewrap">Người duyệt nhắn: {r.reviewer_notes}</div>}
                    {r.status === 'rejected' && <div className="small"><Link href={r.visibility === 'public' ? `/recipes/dong-gop?sua=${r.slug}` : `/recipes/${r.slug}/edit`}>Sửa và gửi lại</Link></div>}
                    {journeys.get(r.id)?.task.href && <div className="small">Tiếp theo: <Link href={journeys.get(r.id)!.task.href!}>{journeys.get(r.id)!.task.text}</Link></div>}
                    {journeys.get(r.id)?.dossier && (
                      <div className="small">
                        Hồ sơ {journeys.get(r.id)!.dossier!.status === 'ready' ? 'sẵn sàng' : 'đã lưu, bản nháp'}: <Link href={`/my/pif/${journeys.get(r.id)!.dossier!.id}#san-sang`}>Mở hồ sơ</Link>
                      </div>
                    )}
                  </td>
                  <td><span className={`chip ${STATUS_CHIP[r.status] ?? ''}`}>{label(RECIPE_STATUS, r.status)}</span></td>
                  <td className="num">v{r.version}</td>
                  <td className="small muted">{new Date(r.updated_at).toLocaleDateString('vi-VN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <LinkCards links={[
        { href: '/my/collections', icon: 'bookmarks', label: 'Đã lưu', hint: 'Công thức yêu thích và bộ sưu tập' },
        { href: '/my/skin', icon: 'face', label: 'Hồ sơ da', hint: 'Để trang gợi ý công thức và nguyên liệu hợp' },
        { href: '/feed', icon: 'dynamic_feed', label: 'Đang theo dõi', hint: 'Công thức mới của tác giả bạn theo dõi' },
        { href: '/community?mine=1', icon: 'forum', label: 'Bài viết của tôi', hint: 'Bài đã đăng ở diễn đàn' },
      ]} />
      <details id="canh-bao" className="my-warnings" open={needsChanges > 0}>
        <summary>Cảnh báo tôi đề xuất ({warnings.length})</summary>
        {warnings.length === 0 ? (
          <p className="muted small">Bạn chưa đề xuất cảnh báo nào. Đề xuất cảnh báo ở cuối trang mỗi công thức.</p>
        ) : (
          warnings.map((w) => {
            const editable = w.status === 'pending_review' || w.status === 'needs_changes'
            const slug = w.scope === 'recipe' && w.target_id ? recipeSlug.get(w.target_id) : undefined
            return (
              <div key={w.id} className={`warning ${w.severity} mb-s`}>
                <div className="meta">
                  {label(SEVERITY, w.severity)} · {label(WARNING_CATEGORY, w.category)} · <strong>{label(WARNING_STATUS, w.status)}</strong>
                  {slug && <> · <Link href={`/recipes/${slug}`}>xem công thức</Link></>}
                  <span className="muted small"> · gửi {new Date(w.created_at).toLocaleString('vi-VN')}</span>
                </div>
                {w.review_note && (
                  <div className="small"><strong>Ghi chú của người duyệt:</strong> <span className="prewrap">{w.review_note}</span></div>
                )}
                {editable ? (
                  <form action={updateMyWarning} className="mt-s">
                    <input type="hidden" name="id" value={w.id} />
                    <textarea name="text_vi" required minLength={10} defaultValue={w.text_vi} />
                    <button className="btn small mt-s" type="submit">
                      {w.status === 'needs_changes' ? 'Sửa và gửi lại' : 'Lưu thay đổi'}
                    </button>
                  </form>
                ) : (
                  <div>{w.text_vi}</div>
                )}
              </div>
            )
          })
        )}
      </details>
    </>
  )
  const workshopTab = (
    <LinkCards links={[
      ...section('xuong').tabs,
      ...section('mua').tabs.filter((t) => t.hint && (!t.needs || market[t.needs])),
      ...(market.group_buys ? [{ href: '/group-buys#cua-toi', icon: 'groups' as const, label: 'Mua chung', hint: 'Đợt bạn tổ chức và tham gia' }] : []),
      ...(market.sharing ? [{ href: '/sharing#cua-toi', icon: 'share' as const, label: 'Chia lẻ và tin cần', hint: 'Tin bạn đã đăng' }] : []),
    ]} />
  )
  const sellTab = <LinkCards links={section('ban-hang').tabs.filter((t) => t.needs !== 'shops' || shopsOpen)} />
  const accountTab = (
    <>
      <div className="card panel mb-l" id="gioi-thieu">
        <div className="panel-head">
          <span className="avatar big" aria-hidden="true">{(me?.display_name ?? 'TV').trim().split(/\s+/).slice(0, 2).map((w: string) => w[0]).join('').toUpperCase()}</span>
          <div>
            <h2>Hồ sơ công khai</h2>
            <p className="small muted"><Link href={`/u/${user.id}`}>Xem trang hồ sơ của bạn</Link></p>
          </div>
        </div>
        <form action={updateProfile} className="stack">
          <label className="field">Tên hiển thị<input name="display_name" required maxLength={80} defaultValue={me?.display_name ?? ''} /></label>
          <label className="field">Giới thiệu ngắn<textarea name="bio" maxLength={500} rows={4} defaultValue={me?.bio ?? ''} placeholder="Bạn hay làm loại mỹ phẩm nào, kinh nghiệm bao lâu…" /></label>
          <button className="btn pill block" type="submit">Lưu hồ sơ</button>
        </form>
        <p className="small muted">Email không bao giờ hiện công khai.</p>
      </div>
      <LinkCards links={[
        ...section('tai-khoan').tabs,
        { href: '/nang-cap', icon: 'workspace_premium', label: 'Các gói và giá', hint: 'So sánh Miễn phí, Pro, Business' },
      ]} />
    </>
  )

  return (
    <>
      <header className="page-head bloom-head">
        <h1>Xin chào, {me?.display_name ?? 'bạn'}</h1>
        <span className="bloom-bed" aria-hidden="true">{['nu-sen', 'cuc-la-ma', 'hoa-sen', 'oai-huong', 'hoa-hong', 'nu-sen'].map((id, i) => <Plant key={i} id={id} />)}</span>
      </header>
      <div className="pif-flash"><Flash /></div>
      {(rejected.length > 0 || needsChanges > 0) && (
        <p className="notice">
          Bạn có {rejected.length > 0 && <>{rejected.length} công thức bị trả về</>}
          {rejected.length > 0 && needsChanges > 0 && ' và '}
          {needsChanges > 0 && <><a href="#canh-bao">{needsChanges} cảnh báo cần sửa</a></>}. Đọc ghi chú của người duyệt, sửa rồi gửi lại.
        </p>
      )}
      {todos.length > 0 && (
        <section className="card research-todo mb-l" aria-labelledby="viec-dang-do">
          <div className="section-head">
            <h2 id="viec-dang-do" className="m-0"><Icon name="science" /> Việc đang dở</h2>
            <span className="count-pill">{todos.length}</span>
          </div>
          <ul className="todo-list">
            {todos.slice(0, 8).map((t) => (
              <li key={t.key} className={`todo-${t.level}`}>
                <span className="todo-dot" aria-hidden />
                <span className="todo-text">{t.text}</span>
                <Link className="btn secondary pill small-btn" href={t.href}>{t.action}</Link>
              </li>
            ))}
          </ul>
          {todos.length > 8 && <p className="small muted m-0 mt-s">Còn {todos.length - 8} việc nữa ở <Link href="/my/batches">Nhật ký mẻ</Link> và <Link href="/my/sources">Sổ nguồn</Link>.</p>}
        </section>
      )}
      {dates.length > 0 && (
        <section className="mb-l" aria-labelledby="lich-hen">
          <h2 id="lich-hen">Lịch hẹn</h2>
          <DateList dates={dates.slice(0, 5)} />
        </section>
      )}
      {lead?.segment === 'maker' && (
        <section className="card mb-l my-gift" aria-labelledby="nhan-yeu-cau">
          <div><h2 id="nhan-yeu-cau" className="m-0">Nhận yêu cầu công thức</h2><p className="small muted m-0">Hồ sơ chuyên gia, yêu cầu đang chờ và đề xuất bạn đã gửi.</p></div>
          <Link className="btn pill" href={MAKER_DESK}>Mở bàn làm việc</Link>
        </section>
      )}
      {got && (
        <section className="card mb-l my-gift" aria-labelledby="da-nhan">
          <div><h2 id="da-nhan" className="m-0">{got.name}</h2><p className="small muted m-0">Công thức bạn đã nhận. Đủ số gam cho mẻ {got.batch} g và từng bước làm.</p></div>
          <div className="row wrap-row">
            <Link className="btn pill" href={`${GENTLE_PATH}/${got.slug}`}>Mở công thức</Link>
            <Link className="btn secondary pill" href={WORKSPACE_PATH}>Nhờ làm bản riêng</Link>
            <Link className="btn secondary pill" href={CAMPAIGN_PATH}>Nhận công thức khác</Link>
            {!isPremium && <Link className="btn secondary pill" href="/nang-cap?ky=12#goi" data-pro="pro" aria-haspopup="dialog">Lấy Pro 12 tháng</Link>}
          </div>
        </section>
      )}
      <RecipeTabs label="Các phần của trang Của tôi" tabs={[
        { key: 'cong-thuc', label: 'Công thức', content: recipesTab },
        { key: 'xuong', label: 'Xưởng', content: workshopTab },
        { key: 'ban-hang', label: 'Bán hàng', content: sellTab },
        { key: 'tai-khoan', label: 'Tài khoản', content: accountTab },
      ]} />
    </>
  )
}
