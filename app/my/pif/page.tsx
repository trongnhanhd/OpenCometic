import Link from 'next/link'
import Term from '@/components/Term'
import { redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import { PifChecklist, PifProgress } from '@/components/pif/Readiness'
import { getViewer } from '@/lib/supabase/server'
import { progress } from '@/lib/pif'
import { PLAN_CAPS } from '@/lib/plans'
import { DOSSIER_SELECT, activeDossierId, loadReadiness, normSnapshot, scopeError, type DossierRow } from '@/lib/pif-load'
import type { Snapshot } from '@/lib/pif'
import { createDossier } from './actions'
import TrialStep, { hasSamples, type TrialMake } from '@/components/pif/TrialStep'
import RecipeJourney from '@/components/journey/RecipeJourney'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Hồ sơ sản phẩm (PIF)', robots: { index: false } }

const STATUS = { draft: { cls: 'info', text: 'Bản nháp' }, ready: { cls: 'pass', text: 'Sẵn sàng' }, archived: { cls: 'warn', text: 'Lưu trữ' } } as const
const vnDate = (s: string) => new Date(s).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })

type Row = { id: string; product_name: string | null; brand: string | null; recipe_version: number; status: keyof typeof STATUS; updated_at: string; snapshot: { recipe: { title_vi: string; slug: string } } }

export default async function PifListPage({ searchParams }: { searchParams: Promise<{ recipe?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const back = sp.recipe ? `/my/pif?recipe=${encodeURIComponent(sp.recipe)}` : '/my/pif'
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`)

  const [{ data: rows }, { data: limit }] = await Promise.all([
    supabase
      .from('pif_dossiers')
      .select('id, product_name, brand, recipe_version, status, updated_at, snapshot->recipe')
      .order('updated_at', { ascending: false }),
    supabase.rpc('pif_limit'),
  ])
  const list = ((rows ?? []) as unknown as (Omit<Row, 'snapshot'> & { recipe: Row['snapshot']['recipe'] })[])
  // Đủ số hồ sơ của gói thì chỉ đường lên Business thay cho nút lập hồ sơ
  const full = isPremium && typeof limit === 'number' && list.length >= limit
  const canCreate = isPremium && !full

  // Xem trước danh mục kiểm tra cho một công thức (mọi gói)
  let preview: null | {
    recipe: { id: string; slug: string; title_vi: string; version: number }
    scope: string | null
    dossier: DossierRow | null
    rules: Awaited<ReturnType<typeof loadReadiness>>['rules']
    makes: TrialMake[]
  } = null
  if (sp.recipe && /^[\w-]{1,200}$/.test(sp.recipe)) {
    const { data: r } = await supabase.from('recipes').select('id, slug, title_vi, version, author_id, visibility, status, license').eq('slug', sp.recipe).maybeSingle()
    if (r) {
      const scope = scopeError(r, user.id)
      // Đã có hồ sơ cho công thức này: chấm theo hồ sơ đó, không báo thiếu những mục đã điền
      const dossierId = await activeDossierId(supabase, r.id)
      const { data: row } = dossierId ? await supabase.from('pif_dossiers').select(DOSSIER_SELECT).eq('id', dossierId).maybeSingle() : { data: null }
      const dossier = row as unknown as DossierRow | null
      const { data: snap } = dossier ? { data: dossier.snapshot } : scope ? { data: null } : await supabase.rpc('pif_snapshot', { p_recipe_id: r.id })
      const rules = snap ? (await loadReadiness(supabase, normSnapshot(snap as Snapshot), dossier)).rules : []
      const { data: makes } = await supabase.from('recipe_makes').select('id, made_on, stability_plans(id)').eq('recipe_id', r.id).eq('user_id', user.id).order('made_on', { ascending: false }).limit(20)
      preview = { makes: (makes ?? []) as TrialMake[], recipe: r, scope: dossier ? null : scope, dossier, rules }
    }
  }

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Hồ sơ sản phẩm (PIF)</span>
      </nav>
      <RecipeJourney
        slug={preview?.recipe.slug}
        next={preview && !preview.dossier && preview.rules.length > 0
          ? isPremium
            ? { text: 'Lưu thành hồ sơ', why: 'Lưu rồi bổ sung từng mục còn thiếu lúc nào cũng được.', cta: 'Lưu hồ sơ', href: undefined, form: 'luu-ho-so' }
            : { text: 'Lưu hồ sơ cần gói Pro', why: 'Danh sách mục còn thiếu bên dưới xem miễn phí. Chỉ làm để dùng thì kết thúc ở đây được.', cta: 'Xem gói Pro', href: '/nang-cap#goi' }
          : undefined}
      />
      <header className="page-head">
        <h1>Hồ sơ sản phẩm (PIF)</h1>
        <p className="lead">
          Bản nháp hồ sơ theo quy định ASEAN (<Term k="pif">PIF là gì?</Term>) và danh sách việc còn thiếu, để mang tới xưởng gia công đạt CGMP-ASEAN.
          Trang không công bố sản phẩm và không thay cho đánh giá an toàn có chữ ký.
        </p>
      </header>
      <div className="pif-flash"><Flash /></div>

      {preview && (
        <section className="card pif-preview" id="xem-truoc">
          <div className="section-head">
            <h2 className="mt-0">{preview.recipe.title_vi} <span className="muted small">phiên bản {preview.dossier?.recipe_version ?? preview.recipe.version}</span></h2>
            {preview.dossier && <Link className="btn pill" href={`/my/pif/${preview.dossier.id}#san-sang`}>Mở hồ sơ để bổ sung</Link>}
            {!preview.dossier && isPremium && preview.rules.length > 0 && !preview.makes.some(hasSamples) && (
              <form action={createDossier} id="luu-ho-so">
                <input type="hidden" name="recipe_id" value={preview.recipe.id} />
                <input type="hidden" name="slug" value={preview.recipe.slug} />
                <button className="btn pill" type="submit"><Icon name="add_circle" /> Lưu hồ sơ</button>
              </form>
            )}
          </div>
          {preview.scope || preview.rules.length === 0 ? (
            <p className="status-card"><Icon name="lock" /><span>{preview.scope ?? 'Không đọc được công thức này.'}</span></p>
          ) : (
            <>
              <TrialStep slug={preview.recipe.slug} makes={preview.makes} linkedId={preview.dossier?.stability_make_id} save={isPremium ? { id: preview.dossier?.id, recipeId: preview.recipe.id } : undefined} />
              <PifProgress rules={preview.rules} />
              <p className="small muted">
                {preview.dossier
                  ? 'Bạn đã có hồ sơ cho công thức này. Bấm “Bổ sung” ở mục còn thiếu để mở đúng bảng cần điền.'
                  : 'Chưa lập hồ sơ nên mục cần nhập hoặc tải tệp đều đang thiếu.'}
              </p>
              <PifChecklist rules={preview.rules} action={(x) => (preview!.dossier ? (
                <Link className="btn secondary small pill" href={`/my/pif/${preview!.dossier.id}#muc-${x.no}`}>{x.status === 'fail' ? 'Sửa' : 'Bổ sung'}</Link>
              ) : canCreate && x.no > 2 ? (
                <form action={createDossier}>
                  <input type="hidden" name="recipe_id" value={preview!.recipe.id} />
                  <input type="hidden" name="slug" value={preview!.recipe.slug} />
                  <input type="hidden" name="focus" value={x.no} />
                  <button className="btn secondary small pill" type="submit">Lập hồ sơ và bổ sung</button>
                </form>
              ) : null)} />
              {preview.dossier && preview.dossier.recipe_version === preview.recipe.version ? null : canCreate ? (
                <form action={createDossier} className="row">
                  <input type="hidden" name="recipe_id" value={preview.recipe.id} />
                  <input type="hidden" name="slug" value={preview.recipe.slug} />
                  <button className="btn pill" type="submit"><Icon name="add_circle" /> Lập hồ sơ từ phiên bản {preview.recipe.version}</button>
                  <span className="small muted">Hồ sơ chụp lại công thức lúc này; sửa công thức sau đó không đổi hồ sơ.</span>
                </form>
              ) : full ? (
                <div className="card paywall">
                  <p className="m-0">Bạn đã lập {list.length} hồ sơ, đủ mức của gói. {limit === PLAN_CAPS.pif.pro ? `Xoá hồ sơ cũ, hoặc lên Business để lập tới ${PLAN_CAPS.pif.business} hồ sơ.` : 'Xoá hồ sơ cũ để lập hồ sơ mới.'}</p>
                  {limit === PLAN_CAPS.pif.pro && <div className="row"><Link className="btn" href="/nang-cap#business">Xem gói Business</Link></div>}
                </div>
              ) : (
                <div className="card paywall">
                  <p className="m-0">Lập, lưu, tải COA, SDS, phiếu kiểm nghiệm và in hồ sơ dành cho thành viên Pro.</p>
                  <div className="row"><Link className="btn" href="/nang-cap#goi" data-pro="pif" aria-haspopup="dialog">Nâng cấp Pro</Link></div>
                </div>
              )}
              {progress(preview.rules).printable ? null : (
                <p className="small error-text">Lời trên nhãn có lời của thuốc: sửa ở <Link href={`/recipes/${preview.recipe.slug}/label`}>trang nhãn</Link> trước khi lập hồ sơ để in được.</p>
              )}
            </>
          )}
        </section>
      )}

      <section>
        <div className="section-head"><h2>Hồ sơ của tôi</h2><span className="count-pill">{limit === PLAN_CAPS.pif.pro ? `${list.length}/${limit}` : list.length}</span></div>
        {list.length === 0 ? (
          <p className="muted">
            Chưa có hồ sơ. Mở một công thức của bạn hoặc công thức mở CC BY-SA 4.0 rồi bấm “Lập hồ sơ PIF”.
          </p>
        ) : (
          <ul className="pif-list">
            {list.map((d) => (
              <li key={d.id} className="card">
                <Link href={`/my/pif/${d.id}`}><strong>{d.product_name || d.recipe?.title_vi}</strong></Link>
                {d.brand && <span className="muted"> · {d.brand}</span>}
                <span className={`verdict ${STATUS[d.status].cls}`}>{STATUS[d.status].text}</span>
                <span className="small muted">{d.recipe?.title_vi}, phiên bản {d.recipe_version} · cập nhật {vnDate(d.updated_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="small muted">
        Hồ sơ và tệp chỉ bạn xem được; điều hành viên cũng không đọc được. Mỹ phẩm đem bán tại Việt Nam cần số tiếp nhận Phiếu công bố,
        sản xuất tại cơ sở đủ điều kiện và có PIF lưu ít nhất 3 năm.
      </p>
    </>
  )
}
