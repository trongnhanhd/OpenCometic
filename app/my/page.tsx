import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon, { type IconName } from '@/components/Icon'
import { RECIPE_STATUS, SEVERITY, WARNING_CATEGORY, WARNING_STATUS, label } from '@/lib/labels'
import { updateMyWarning, updateProfile } from './actions'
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
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my')
  const [{ data }, { data: warnData }, { data: me }] = await Promise.all([
    supabase
      .from('recipes')
      .select('id, slug, title_vi, status, version, updated_at')
      .eq('author_id', user.id)
      .order('updated_at', { ascending: false }),
    supabase
      .from('safety_warnings')
      .select('id, scope, target_id, severity, category, text_vi, status, review_note, created_at, reviewed_at')
      .eq('created_by', user.id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.from('profiles').select('display_name, bio').eq('id', user.id).maybeSingle(),
  ])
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
  // Ghi chú duyệt mới nhất của các công thức bị trả về
  const rejected = recipes.filter((r) => r.status === 'rejected')
  const notes = new Map<string, string>()
  await Promise.all(
    rejected.map(async (r) => {
      const { data: n } = await supabase.rpc('recipe_review_notes', { p_recipe_id: r.id })
      const first = ((n ?? []) as { note: string | null }[]).find((x) => x.note)
      if (first?.note) notes.set(r.id, first.note)
    }),
  )
  const warnings = (warnData ?? []) as MyWarning[]
  const recipeSlug = new Map(recipes.map((r) => [r.id, r.slug]))
  const needsChanges = warnings.filter((w) => w.status === 'needs_changes').length

  const count = (st: string) => recipes.filter((r) => r.status === st).length
  const STATUS_CHIP: Record<string, string> = { published: 'mint', pending_review: '', draft: '', rejected: 'danger', archived: '' }
  const groups: { title: string; icon: IconName; links: { href: string; title: string; hint: string }[] }[] = [
    { title: 'Làn da và công thức', icon: 'face', links: [
      { href: '/my/skin', title: 'Hồ sơ da', hint: 'gợi ý công thức hợp' },
      { href: '/skin-match', title: 'Nguyên liệu hợp làn da', hint: 'kèm học từ phản hồi' },
      { href: '/my/favorites', title: 'Yêu thích', hint: 'công thức đã lưu' },
      { href: '/my/collections', title: 'Bộ sưu tập', hint: 'và người bạn theo dõi' },
    ] },
    { title: 'Xưởng của tôi', icon: 'inventory_2', links: [
      { href: '/my/pantry', title: 'Tủ nguyên liệu', hint: 'đang có, hạn dùng' },
      { href: '/my/sources', title: 'Nguồn nguyên liệu riêng', hint: 'tự tìm, tự chiết, tự ngâm' },
      { href: '/my/equipment', title: 'Bộ dụng cụ', hint: 'công thức làm được ngay' },
      { href: '/mau-cong-thuc', title: 'Mẫu hồ sơ công thức', hint: '% từng pha, pH, ổn định, vi sinh' },
      { href: '/my/batches', title: 'Nhật ký mẻ', hint: 'pH, mùi, màu theo tuần' },
      { href: '/my/prices', title: 'Giá của tôi', hint: 'chi phí mỗi mẻ' },
      { href: '/my/pif', title: 'Hồ sơ PIF', hint: 'hồ sơ sản phẩm trước khi gia công' },
    ] },
    { title: 'Mua và chia sẻ', icon: 'storefront', links: [
      { href: '/shopping', title: 'Giỏ đi chợ', hint: 'gộp nhiều công thức' },
      { href: '/my/watches', title: 'Theo dõi nguyên liệu', hint: 'giảm giá, nguồn gần bạn' },
      { href: '/sharing#cua-toi', title: 'Chia lẻ và tin cần', hint: 'tin của bạn' },
      { href: '/group-buys#cua-toi', title: 'Mua chung', hint: 'đợt tổ chức và tham gia' },
      { href: '/my/orders', title: 'Đơn bộ kit', hint: 'đã đặt và khách đặt' },
    ] },
    { title: 'Cộng đồng', icon: 'forum', links: [
      { href: '/feed', title: 'Bảng tin', hint: 'người bạn theo dõi' },
      { href: '/community?mine=1', title: 'Bài viết của tôi', hint: 'bài đã đăng' },
      { href: '#canh-bao', title: 'Cảnh báo tôi đề xuất', hint: `${warnings.length} cảnh báo` },
      { href: '/my/appeals', title: 'Kháng nghị', hint: 'quyết định kiểm duyệt' },
    ] },
  ]

  return (
    <div className="layout-side">
      <div>
        <header className="page-head">
          <h1>Xin chào, {me?.display_name ?? 'bạn'}</h1>
          <p className="lead">Công thức, nhật ký pha chế và hồ sơ của bạn ở cùng một nơi.</p>
        </header>
        <Flash />
        {(rejected.length > 0 || needsChanges > 0) && (
          <p className="notice">
            Bạn có {rejected.length > 0 && <>{rejected.length} công thức bị trả về</>}
            {rejected.length > 0 && needsChanges > 0 && ' và '}
            {needsChanges > 0 && <><a href="#canh-bao">{needsChanges} cảnh báo cần sửa</a></>}. Đọc ghi chú của người duyệt, sửa rồi gửi lại.
          </p>
        )}
        <dl className="hero-stats">
          <div><dt>Công thức</dt><dd className="mono">{recipes.length}</dd></div>
          <div><dt>Đã xuất bản</dt><dd className="mono accent">{count('published')}</dd></div>
          <div><dt>Chờ duyệt</dt><dd className="mono">{count('pending_review')}</dd></div>
          <div><dt>Nháp</dt><dd className="mono">{count('draft')}</dd></div>
          {count('rejected') > 0 && <div><dt>Bị trả về</dt><dd className="mono error-text">{count('rejected')}</dd></div>}
        </dl>

        <section className="card research-todo mb-l" aria-labelledby="viec-dang-do">
          <div className="section-head">
            <h2 id="viec-dang-do" className="m-0"><Icon name="science" /> Việc đang dở</h2>
            <span className="count-pill">{todos.length}</span>
          </div>
          {todos.length === 0 ? (
            <p className="small muted m-0">
              Chưa có việc nào treo. Bắt đầu một ý tưởng mới từ <Link href="/ingredients#khay">khay nguyên liệu</Link>,{' '}
              <Link href="/skin-match">nguyên liệu hợp làn da</Link> hoặc <Link href="/my/sources#them">sổ nguồn riêng</Link>.
            </p>
          ) : (
            <ul className="todo-list">
              {todos.slice(0, 8).map((t) => (
                <li key={t.key} className={`todo-${t.level}`}>
                  <span className="todo-dot" aria-hidden />
                  <span className="todo-text">{t.text}</span>
                  <Link className="btn secondary pill small-btn" href={t.href}>{t.action}</Link>
                </li>
              ))}
            </ul>
          )}
          {todos.length > 8 && <p className="small muted m-0 mt-s">Còn {todos.length - 8} việc nữa ở <Link href="/my/batches">Nhật ký mẻ</Link> và <Link href="/my/sources">Sổ nguồn</Link>.</p>}
        </section>

        <div className="my-groups">
          {groups.map((g) => (
            <section key={g.title} className="card my-group">
              <h2 className="my-group-head"><Icon name={g.icon} /> {g.title}</h2>
              <ul>
                {g.links.map((l) => <li key={l.href}><Link href={l.href}>{l.title}</Link> <span className="small muted">{l.hint}</span></li>)}
              </ul>
            </section>
          ))}
        </div>


        <div className="section-head">
          <h2>Công thức của tôi</h2>
          <Link className="btn pill" href="/recipes/new"><Icon name="add_circle" /> Đăng công thức mới</Link>
        </div>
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
                      {notes.has(r.id) && <div className="row-sub">Ghi chú duyệt: {notes.get(r.id)}</div>}
                      {r.status === 'rejected' && <div className="small"><Link href={`/recipes/${r.slug}/edit`}>Sửa và gửi lại</Link></div>}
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

      <h2 id="canh-bao">Cảnh báo tôi đề xuất</h2>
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
      </div>

      <aside className="side-panel">
        <div className="panel" id="gioi-thieu">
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
          <p className="small m-0"><Link href="/my/account"><Icon name="manage_accounts" /> Tài khoản và bảo mật</Link> <span className="muted">email đăng nhập, tải dữ liệu, xoá tài khoản</span></p>
        </div>
      </aside>
    </div>
  )
}
