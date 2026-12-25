import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon, { type IconName } from '@/components/Icon'
import DateList from '@/components/journey/DateList'
import PendingRecipes from '@/components/recipes/PendingRecipes'
import RecipeTabs from '@/components/recipes/RecipeTabs'
import type { RecipeAudit } from '@/lib/recipe-audit'
import { loadMarketOpen } from '@/lib/market-open'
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
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/my')
  const [{ data }, { data: warnData }, { data: me }, market, { count: businessPlans }, { data: businessUntil }] = await Promise.all([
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
  ])
  // Khu cửa hàng và tiếp thị hiện khi gói Business đã mở bán
  const shopsOpen = isStaff || !!businessPlans || !!businessUntil
  // Việc đang dở trong vòng nghiên cứu
  const [{ data: tSrc }, { data: tMakes }, { data: tPantry }] = await Promise.all([
    supabase.from('my_ingredient_sources').select('id, name, stage, ingredient_id'),
    supabase.from('recipe_makes').select('id, made_on, recipe:recipes(slug, title_vi)').eq('user_id', user.id).order('made_on', { ascending: false }).limit(60),
    supabase.from('my_pantry').select('ingredient_id, expires_on, ingredient:ingredients(name_vi)'),
  ])
  const tMakeIds = ((tMakes ?? []) as { id: number }[]).map((m) => m.id)
  const [{ data: tChecks }, { data: tUses }] = tMakeIds.length
    ? await Promise.all([
        supabase.from('make_checks').select('make_id, week, separated, mold, smell_changed, color_changed').in('make_id', tMakeIds),
        supabase.from('make_ingredient_sources').select('make_id, source_id').in('make_id', tMakeIds),
      ])
    : [{ data: [] }, { data: [] }]
  const todos = researchTodos({
    sources: (tSrc ?? []) as TodoSource[],
    makes: (tMakes ?? []) as unknown as TodoMake[],
    checks: (tChecks ?? []) as TodoCheck[],
    uses: (tUses ?? []) as TodoUse[],
    pantry: ((tPantry ?? []) as unknown as { ingredient_id: string; expires_on: string | null; ingredient: { name_vi: string } | null }[])
      .map((p) => ({ ingredient_id: p.ingredient_id, expires_on: p.expires_on, name: p.ingredient?.name_vi ?? p.ingredient_id })),
  })
  const recipes = data ?? []
  const journeys = await loadJourneys(supabase, user.id, recipes)
  const dates = recipes.flatMap((r) => (journeys.get(r.id)?.dates ?? []).map((d) => ({ ...d, note: r.title_vi }))).sort((a, b) => a.day.localeCompare(b.day))
  const rejected = recipes.filter((r) => r.status === 'rejected')
  const waiting = recipes.filter((r) => r.status === 'pending_review')
  const { data: sentRows } = waiting.length
    ? await supabase.from('recipe_reviews_history').select('recipe_id, from_status, created_at').eq('to_status', 'pending_review').in('recipe_id', waiting.map((r) => r.id)).order('id')
    : { data: [] }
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
        { href: '/my/favorites', icon: 'favorite', title: 'Yêu thích', hint: 'Công thức đã lưu' },
        { href: '/my/collections', icon: 'bookmarks', title: 'Bộ sưu tập', hint: 'Công thức gom theo chủ đề' },
        { href: '/feed', icon: 'dynamic_feed', title: 'Bảng tin', hint: 'Bài và công thức của người bạn theo dõi' },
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
  const skinTab = (
    <LinkCards links={[
      { href: '/my/skin', icon: 'face', title: 'Hồ sơ da', hint: 'Loại da và vấn đề da, để trang gợi ý công thức hợp' },
      { href: '/skin-match', icon: 'biotech', title: 'Nguyên liệu hợp làn da', hint: 'Gợi ý theo hồ sơ và phản hồi của bạn' },
    ]} />
  )
  const workshopTab = (
    <LinkCards links={[
      { href: '/my/pantry', icon: 'inventory_2', title: 'Tủ nguyên liệu', hint: 'Đang có gì, hạn dùng, làm được công thức nào' },
      { href: '/my/equipment', icon: 'handyman', title: 'Bộ dụng cụ', hint: 'Dụng cụ bạn có' },
      { href: '/my/batches', icon: 'menu_book', title: 'Nhật ký mẻ', hint: 'pH, mùi, màu theo tuần' },
      { href: '/shopping', icon: 'shopping_cart', title: 'Giỏ đi chợ', hint: 'Danh sách mua cho nhiều công thức' },
      { href: '/my/prices', icon: 'payments', title: 'Giá của tôi', hint: 'Tính chi phí mỗi mẻ' },
      { href: '/my/sources', icon: 'eco', title: 'Nguồn nguyên liệu riêng', hint: 'Tự tìm, tự chiết, tự ngâm' },
      { href: '/my/watches', icon: 'notifications', title: 'Theo dõi nguyên liệu', hint: 'Báo khi giảm giá hoặc có nguồn gần bạn' },
      { href: '/my/pif', icon: 'assignment', title: 'Hồ sơ sản phẩm (PIF)', hint: 'Bộ giấy tờ trước khi gia công' },
      ...(market.group_buys ? [{ href: '/group-buys#cua-toi', icon: 'groups' as const, title: 'Mua chung', hint: 'Đợt bạn tổ chức và tham gia' }] : []),
      ...(market.orders ? [{ href: '/cua-toi/don-hang', icon: 'local_shipping' as const, title: 'Đơn bộ kit', hint: 'Đã đặt và khách đặt' }] : []),
    ]} />
  )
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
        { href: '/my/account', icon: 'manage_accounts', title: 'Tài khoản và bảo mật', hint: 'Email đăng nhập, tải dữ liệu, xoá tài khoản' },
        { href: '/notifications', icon: 'notifications', title: 'Thông báo', hint: 'Phản hồi, kết quả duyệt, nhắc việc' },
        { href: '/nang-cap', icon: 'workspace_premium', title: 'Các gói và giá', hint: 'So sánh Miễn phí, Pro, Business' },
        { href: '/my/trang-rieng', icon: 'storefront', title: 'Trang riêng', hint: 'Địa chỉ @ten để đặt ở mạng xã hội, gói Pro' },
        { href: '/my/gioi-thieu', icon: 'share', title: 'Giới thiệu bạn bè', hint: 'Mã của bạn, hoa hồng và rút tiền' },
        ...(shopsOpen ? [
          { href: '/my/cua-hang', icon: 'storefront' as const, title: 'Cửa hàng của tôi', hint: 'Khuyến mãi và hoa hồng, gói Business' },
          { href: '/my/tiep-thi', icon: 'sell' as const, title: 'Tiếp thị liên kết', hint: 'Giới thiệu bộ kit, nhận hoa hồng' },
        ] : []),
        { href: '/community?mine=1', icon: 'forum', title: 'Bài viết của tôi', hint: 'Bài đã đăng ở diễn đàn' },
        ...(market.sharing ? [{ href: '/sharing#cua-toi', icon: 'share' as const, title: 'Chia lẻ và tin cần', hint: 'Tin bạn đã đăng' }] : []),
        { href: '/my/appeals', icon: 'gavel', title: 'Kháng nghị', hint: 'Quyết định kiểm duyệt bạn chưa đồng ý' },
      ]} />
    </>
  )

  return (
    <>
      <header className="page-head">
        <h1>Xin chào, {me?.display_name ?? 'bạn'}</h1>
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
      <RecipeTabs label="Các phần của trang Của tôi" tabs={[
        { key: 'cong-thuc', label: 'Công thức', content: recipesTab },
        { key: 'da', label: 'Da', content: skinTab },
        { key: 'xuong', label: 'Xưởng', content: workshopTab },
        { key: 'tai-khoan', label: 'Tài khoản', content: accountTab },
      ]} />
    </>
  )
}

/** Các lối vào của một thẻ: cả ô bấm được */
function LinkCards({ links }: { links: { href: string; icon: IconName; title: string; hint: string }[] }) {
  return (
    <ul className="my-links">
      {links.map((l) => (
        <li key={l.href}><Link prefetch={false} href={l.href}><Icon name={l.icon} className="tile-icon" /><span><strong>{l.title}</strong><span className="small muted">{l.hint}</span></span></Link></li>
      ))}
    </ul>
  )
}
