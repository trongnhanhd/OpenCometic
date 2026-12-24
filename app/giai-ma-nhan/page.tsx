import Link from 'next/link'
import { Pager } from '@/components/NavIcon'
import Term from '@/components/Term'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import FormulaInput from '@/components/FormulaInput'
import AnalysisView from '@/components/legal/AnalysisView'
import { getViewer } from '@/lib/supabase/server'
import { LEGAL_DISCLAIMER, REGION_CODES, regionName, type LegalRegion } from '@/lib/legal'
import { CLAIM_RULE_SELECT, MAX_CLAIM, type ClaimHit, type ClaimRule } from '@/lib/claims'
import { BuyNote } from '@/components/BuyLinks'
import { loadBuyLinks } from '@/lib/buy-links-load'
import type { BuyMap } from '@/lib/buy-links'
import SuggestedProcess from '@/components/SuggestedProcess'
import IngredientTable from '@/components/analyze/IngredientTable'
import LabelCharts from '@/components/analyze/LabelCharts'
import Overview from '@/components/analyze/Overview'
import ShareCard, { type CardData } from '@/components/analyze/ShareCard'
import SimilarRecipes from '@/components/analyze/SimilarRecipes'
import { cleanLabel } from '@/lib/clean-label'
import { SAMPLE_HREF, SAMPLE_LABEL } from '@/lib/label-sample'
import { buildView, type LabelView } from '@/lib/label-view'
import { SKIN_TYPE, label } from '@/lib/labels'
import { loadLabData } from '@/lib/lab-load'
import type { SimilarRecipe } from '@/lib/similar-recipes'
import type { Catalog } from '@/lib/optimize-plan'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Phân tích thành phần mỹ phẩm',
  description:
    'Dán bảng thành phần trên nhãn mỹ phẩm: điểm an toàn tham khảo, chất cấm và chất dễ gây dị ứng, độ hợp với 5 loại da, tỷ lệ ước lượng từng chất và công thức tự pha tương tự.',
  alternates: { canonical: '/giai-ma-nhan' },
}

// Thông báo của hàm start_label_analysis trong cơ sở dữ liệu còn dùng tên cũ của công cụ
const shownError = (m: string) => m.replaceAll('giải mã', 'phân tích')

const MAX_TEXT = 6000
const FREE_LIMIT = 5
const PLACEHOLDER = 'Aqua, Glycerin, Niacinamide, Butylene Glycol, 1,2-Hexanediol, Panthenol, Sodium Hyaluronate, Xanthan Gum, Phenoxyethanol, Ethylhexylglycerin'
const CLAIM_CLS = { error: 'fail', warn: 'warn', ok: 'pass' } as const
const CLAIM_LABEL = { error: 'Không được dùng', warn: 'Cần xem lại', ok: 'Có cơ sở' } as const

type SP = { f?: string; pt?: string; kv?: string; ph?: string; recipe?: string; c?: string; id?: string; trang?: string; mau?: string }

/** Số thành phần mỗi trang trong bảng ước lượng */
const PER_PAGE = 50

export default async function DecodePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()

  // Nhãn mẫu: ai cũng xem được báo cáo, không tính lượt
  const isSample = sp.mau === '1' || (!!sp.f && cleanLabel(sp.f.slice(0, MAX_TEXT)) === SAMPLE_LABEL)
  let text = isSample ? SAMPLE_LABEL : (sp.f ?? '').slice(0, MAX_TEXT)
  let claim = (sp.c ?? '').slice(0, MAX_CLAIM)
  let productType: 'leave_on' | 'rinse_off' = sp.pt === 'rinse_off' ? 'rinse_off' : 'leave_on'
  const kv = REGION_CODES.includes(sp.kv ?? '') ? sp.kv! : 'VN'
  const phRaw = (sp.ph ?? '').replace(',', '.').trim()
  const ph = phRaw && Number.isFinite(Number(phRaw)) && Number(phRaw) >= 0 && Number(phRaw) <= 14 ? Number(phRaw) : null
  let fromRecipe: { slug: string; title_vi: string } | null = null
  let error: string | null = null

  // Điền sẵn từ một công thức (?recipe=slug): dùng tỷ lệ thật và lời quảng cáo của công thức
  if (!text && sp.recipe) {
    if (!user) redirect(`/login?next=${encodeURIComponent(`/giai-ma-nhan?recipe=${encodeURIComponent(sp.recipe)}`)}`)
    const { data: r } = await supabase
      .from('recipes')
      .select('slug, title_vi, product_type, label_claim_vi, target_regions, recipe_items(percentage, ingredients(inci_name))')
      .eq('slug', sp.recipe)
      .maybeSingle()
    if (r) {
      fromRecipe = { slug: r.slug, title_vi: r.title_vi }
      if (r.product_type === 'rinse_off') productType = 'rinse_off'
      if (!claim && r.label_claim_vi) claim = r.label_claim_vi
      const items = (r.recipe_items ?? []) as unknown as { percentage: number; ingredients: { inci_name: string } | null }[]
      text = items
        .filter((i) => i.ingredients)
        .sort((a, b) => Number(b.percentage) - Number(a.percentage))
        .map((i) => `${i.ingredients!.inci_name} ; ${String(Number(i.percentage)).replace('.', ',')}`)
        .join('\n')
    }
  }

  // Ghi một lượt rồi chuyển sang địa chỉ ổn định ?id=, để tải lại trang không tính thêm lượt
  if (text.trim() && user && !sp.id && !fromRecipe && !isSample) {
    const { data, error: e } = await supabase.rpc('start_label_analysis', { p_text: text, p_product_type: productType, p_claim: claim || null })
    if (e) error = shownError(e.message)
    else {
      const q = new URLSearchParams({ id: String((data as { id: number }).id) })
      if (sp.kv) q.set('kv', kv)
      if (phRaw) q.set('ph', phRaw)
      redirect(`/giai-ma-nhan?${q.toString()}#ket-qua`)
    }
  }
  if (fromRecipe && user && text.trim()) {
    const { error: e } = await supabase.rpc('start_label_analysis', { p_text: text, p_product_type: productType, p_claim: claim || null })
    if (e) error = shownError(e.message)
  }

  // Mở lại nhãn đã phân tích: không tính lượt
  let savedId: number | null = null
  if (sp.id && user && !isSample) {
    const { data: row } = await supabase.from('label_analyses').select('id, label_text, product_type, claim_text').eq('id', Number(sp.id) || 0).maybeSingle()
    if (row) {
      savedId = row.id
      text = row.label_text
      productType = row.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on'
      claim = row.claim_text ?? ''
    }
  }

  const [{ data: regionRows }, quotaRes, recentRes, rulesRes] = await Promise.all([
    supabase.from('legal_regions').select('*').order('position'),
    user ? supabase.rpc('my_label_quota') : Promise.resolve({ data: null }),
    user ? supabase.from('label_analyses').select('id, label_text, created_at').order('created_at', { ascending: false }).limit(8) : Promise.resolve({ data: null }),
    supabase.from('claim_rules').select(CLAIM_RULE_SELECT).eq('active', true).order('position'),
  ])
  const regions = (regionRows ?? []) as LegalRegion[]
  const quota = quotaRes.data as { used: number; limit: number | null } | null
  const recent = (recentRes.data ?? []) as { id: number; label_text: string; created_at: string }[]
  const rules = ((rulesRes.data ?? []) as ClaimRule[]).map((r) => ({ ...r, min_pct: r.min_pct === null ? null : Number(r.min_pct) }))

  const canShow = isSample || (!!user && !!text.trim() && !error && (savedId !== null || fromRecipe !== null))
  let view: LabelView | null = null
  let cat: Catalog = new Map()
  let buyLinks: BuyMap = {}
  if (canShow) {
    const lab = loadLabData()
    const [v, { ingredients }, links] = await Promise.all([
      lab.then((d) => buildView(supabase, d, { text, productType, ph, regions: regions.filter((g) => g.code === kv), claim, rules })),
      lab,
      loadBuyLinks('ingredient'),
    ])
    view = v
    buyLinks = links
    cat = new Map(ingredients.map((i) => [i.id, {
      id: i.id, name: i.name_vi, functions: i.functions, phase_hint: i.phase_hint, typical_min: i.typical_min, typical_max: i.typical_max,
    }]))
  }

  // Lỗi ở đây thì chỉ ẩn khung công thức tương tự, phần phân tích vẫn hiện
  let similar: SimilarRecipe[] = []
  if (view?.keyIds.length) {
    const { data, error: e } = await supabase.rpc('match_similar_recipes', { p_ingredient_ids: view.keyIds, p_product_type: productType })
    if (e) console.error(e)
    similar = ((data ?? []) as SimilarRecipe[]).filter((r) => r.slug !== fromRecipe?.slug)
  }

  const card: CardData | null = view && {
    score: view.report.safety.score,
    verdict: view.report.safety.verdict,
    skin: view.report.skin.map((x) => ({ label: label(SKIN_TYPE, x.skin_type), score: x.score })).sort((a, b) => b.score - a.score),
    keys: view.keyIds.slice(0, 6).map((id) => view!.nameById[id]),
    total: view.rows.length,
    banned: view.report.flags.filter((f) => f.kind === 'banned').length,
    allergens: new Set(view.report.flags.filter((f) => f.kind === 'allergen' || f.kind === 'scent' || f.kind === 'group').flatMap((f) => f.names)).size,
  }
  const hasBuy = !!view?.rows.some((r) => r.ingId && buyLinks[r.ingId])

  // Phân trang bảng ước lượng: giữ nguyên các tham số khác, chỉ đổi ?trang=
  const rowCount = view?.rows.length ?? 0
  const pages = Math.max(1, Math.ceil(rowCount / PER_PAGE))
  const page = Math.min(Math.max(1, Number(sp.trang) || 1), pages)
  const pageHref = (n: number) => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) if (k !== 'trang' && typeof v === 'string' && v) q.set(k, v)
    if (n > 1) q.set('trang', String(n))
    return `/giai-ma-nhan?${q.toString()}#uoc-luong`
  }

  const loginNext = `/giai-ma-nhan?${new URLSearchParams({ f: cleanLabel(text).slice(0, 3000), pt: productType, ...(claim ? { c: claim } : {}) })}`
  return (
    <>
      <header className="page-head">
        <span className="chip doc-eyebrow"><Icon name="biotech" /> Nguyên liệu</span>
        <h1>Phân tích thành phần mỹ phẩm</h1>
        <p className="lead">
          Dán bảng thành phần trên nhãn một sản phẩm để biết có chất cấm hay dễ gây dị ứng không, hợp loại da nào, mỗi chất khoảng bao
          nhiêu phần trăm, và tự pha được bản tương tự ở nhà hay không.
        </p>
        <div className="chips">
          {user ? (
            quota?.limit == null ? (
              <span className="chip mint"><Icon name="verified" /> Gói Pro: không giới hạn</span>
            ) : (
              <span className="chip"><Icon name="monitoring" /> Tháng này: {quota.used}/{quota.limit} nhãn</span>
            )
          ) : (
            <span className="chip"><Icon name="monitoring" /> Gói Miễn phí: {FREE_LIMIT} nhãn mỗi tháng</span>
          )}
          <Link className="chip" href="/legal"><Icon name="gavel" /> Quy định 6 khu vực</Link>
          <Link className="chip" href="/giai-ma-nhan/so-sanh"><Icon name={isPremium ? 'compare_arrows' : 'lock'} /> So sánh hai nhãn · Pro ✦</Link>
          <Link className="chip" href="/giai-ma-nhan/danh-muc"><Icon name="search" /> Danh mục INCI</Link>
        </div>
      </header>

      <form method="get" action="/giai-ma-nhan#ket-qua" className="card post-form analyze-form">
        {fromRecipe && (
          <p className="small from-recipe"><Icon name="science" />
            Đã điền từ công thức <Link href={`/recipes/${fromRecipe.slug}`}>{fromRecipe.title_vi}</Link> (có tỷ lệ thật, không cần ước lượng).
          </p>
        )}
        <FormulaInput
          key={text}
          defaultValue={text}
          maxLength={MAX_TEXT}
          label="Bảng thành phần (dán nguyên dòng trên nhãn, hoặc mỗi dòng: tên INCI ; %)"
          placeholder={PLACEHOLDER}
          sampleHref={isSample ? undefined : SAMPLE_HREF}
        />
        <p className="small muted m-0"><Term k="inci">INCI là gì?</Term></p>
        <label className="field"><span>Lời quảng cáo trên bao bì (không bắt buộc)</span>
          <textarea name="c" rows={2} maxLength={MAX_CLAIM} defaultValue={claim} placeholder="ví dụ: Dưỡng ẩm, làm sáng da, chiết xuất rau má, không chất bảo quản" />
        </label>
        <div className="form-row even">
          <label className="field"><span>Loại sản phẩm</span>
            <select name="pt" defaultValue={productType}>
              <option value="leave_on">Lưu trên da (kem, serum, toner…)</option>
              <option value="rinse_off">Rửa trôi (sữa rửa mặt, dầu gội…)</option>
            </select>
          </label>
          {isPremium && (
            <>
              <label className="field"><span>Khu vực đối chiếu</span>
                <select name="kv" defaultValue={kv}>
                  {REGION_CODES.map((c) => <option key={c} value={c}>{regionName(c)}</option>)}
                </select>
              </label>
              <label className="field"><span>pH (không bắt buộc)</span>
                <input name="ph" inputMode="decimal" defaultValue={phRaw} placeholder="ví dụ 5,5" />
              </label>
            </>
          )}
        </div>
        <div className="form-foot">
          <button className="btn pill" type="submit"><Icon name="search" /> Phân tích</button>
          <span className="muted small">
            {isPremium ? 'Mở lại nhãn đã phân tích không tính lượt.' : `Gói Miễn phí ${FREE_LIMIT} nhãn mỗi tháng; mở lại hoặc phân tích lại đúng nhãn cũ không tính lượt.`}
          </span>
        </div>
      </form>

      {error && (
        <div className="card paywall" id="ket-qua">
          <strong id="khoang-toi-uu">{error}</strong>
          {!isPremium && <p className="small"><Link className="btn pill" href="/nang-cap#goi">Nâng cấp Pro</Link></p>}
        </div>
      )}
      {!user && !isSample && text.trim() && (
        <div className="card paywall" id="ket-qua">
          <strong id="khoang-toi-uu">Đăng nhập miễn phí để phân tích nhãn này.</strong>
          <p className="small">Nhãn vừa dán được giữ lại, đăng nhập xong là thấy kết quả.</p>
          <p className="m-0"><Link className="btn pill" href={`/login?next=${encodeURIComponent(loginNext)}`}>Đăng nhập để phân tích</Link></p>
        </div>
      )}

      {view && (
        <section id="ket-qua" className="analyze-result">
          {isSample && <p className="notice small"><Icon name="lightbulb" /> <span>Đây là báo cáo của một nhãn mẫu, không tính lượt. Dán nhãn của bạn vào ô ở trên để xem kết quả thật.</span></p>}
          <nav className="chips tier-nav" aria-label="Các phần của báo cáo">
            <a className="chip" href="#tong-quan">1. Tổng quan</a>
            <a className="chip" href="#uoc-luong">2. Từng thành phần</a>
            <a className="chip" href="#tu-pha">3. Tự pha tại nhà</a>
            <a className="chip" href="#an-toan">An toàn và pháp lý</a>
          </nav>

          <div className="section-head" id="tong-quan"><h2>Tổng quan nhanh</h2><span className="count-pill">{view.rows.length} thành phần</span></div>
          <Overview report={view.report} estimated={view.estimated} coverage={view.coverage} />
          <div className="row wrap-row decode-actions">
            {card && <ShareCard data={card} />}
            <Link className="btn secondary pill" href={`/giai-ma-nhan/so-sanh${savedId ? `?a=${savedId}` : ''}`} prefetch={false}>
              <Icon name={isPremium ? 'compare_arrows' : 'lock'} /> So sánh với nhãn khác · Pro ✦
            </Link>
          </div>

          <div className="section-head" id="uoc-luong"><h2>Giải mã từng thành phần</h2></div>
          <p className="muted small">
            {view.estimated
              ? 'Xếp theo thứ tự trên nhãn, từ cao xuống thấp. Tỷ lệ ghép từ thứ tự đó, liều thường dùng của từng chất và tổng 100%; đây là ước lượng, không phải công thức thật của nhà sản xuất.'
              : 'Xếp theo tỷ lệ ghi trong bảng, từ cao xuống thấp.'}{' '}
            Bấm tên một chất để xem thông tin chi tiết.
          </p>
          <IngredientTable rows={view.rows} from={(page - 1) * PER_PAGE} to={page * PER_PAGE} oneLine={view.oneLine} buy={buyLinks} />
          {hasBuy && <BuyNote />}
          {pages > 1 && (
            <Pager prev={page > 1 ? pageHref(page - 1) : null} next={page < pages ? pageHref(page + 1) : null}>
              <span className="small muted">
                Trang <strong>{page}</strong>/{pages} · {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, rowCount)} trong {rowCount} thành phần
                <span className="pager-pages">
                  {Array.from({ length: pages }, (_, i) => i + 1).map((n) =>
                    n === page ? <strong key={n} className="chip active">{n}</strong> : <Link key={n} className="chip" href={pageHref(n)}>{n}</Link>,
                  )}
                </span>
              </span>
            </Pager>
          )}

          <div className="section-head" id="tu-pha"><h2>Bạn có thể tự pha sản phẩm tương tự tại nhà</h2></div>
          {view.banned ? (
            <p className="notice small"><Icon name="error" /> <span>Nhãn có chất cấm hoặc phối hợp bị cấm nên không mở được trong phòng pha chế.</span></p>
          ) : (
            <>
              <SimilarRecipes recipes={similar} names={view.nameById} />
              {view.labRows > 0 && (
                <div className="row wrap-row decode-actions">
                  <Link className="btn secondary pill" href={view.labHref}><Icon name="science" /> {view.estimated ? 'Mở bản ước lượng của nhãn này' : 'Mở bảng này để chỉnh tỷ lệ'}</Link>
                  <Link className="btn secondary pill" href={view.trayHref}><Icon name="add" /> Nhặt nguyên liệu vào khay</Link>
                  <span className="muted small">{view.labRows}/{view.rows.length} chất có trong thư viện sẽ được mở.</span>
                </div>
              )}
            </>
          )}

          <details className="card deep-box">
            <summary><Icon name="bubble_chart" /> Cấu trúc, kết cấu và tương tác giữa các chất</summary>
            <LabelCharts inp={view.optInput} coverage={view.coverage} cat={cat} labHref={view.banned || !view.labRows ? null : view.labHref} />
          </details>

          {view.process && (
            <details className="card deep-box" id="cach-lam-goi-y">
              <summary><Icon name="blender" /> Cách làm gợi ý</summary>
              <p className="muted small">
                Dựng từ vai trò của từng chất trên nhãn{view.estimated ? ' và tỷ lệ ước lượng' : ''}: chia pha, nhiệt độ, thứ tự thêm và bước chỉnh pH.
                Đây là cách làm phổ biến cho kiểu sản phẩm này, không phải quy trình của nhà sản xuất.
              </p>
              <SuggestedProcess result={view.process} names={view.processNames} pcts={view.processPcts} />
            </details>
          )}

          {claim.trim() && (
            <>
              <h3 className="analyze-h3" id="loi-quang-cao">Lời quảng cáo</h3>
              <blockquote className="card tonal small claim-quote">{claim}</blockquote>
              <ClaimList hits={view.claims} />
            </>
          )}

          <span id="an-toan" className="tier-anchor" />
          <AnalysisView
            result={view.result}
            regionsPicked={regions.filter((g) => g.code === kv)}
            regionLabel={regionName(kv)}
            productType={productType}
            ph={ph}
            inciById={view.inciById}
            full={isPremium}
            heading="An toàn và pháp lý"
          />
        </section>
      )}

      {recent.length > 0 && (
        <section className="decode-recent">
          <h2 className="analyze-h3">Nhãn đã phân tích</h2>
          <ul className="plain-list small">
            {recent.map((r) => (
              <li key={r.id}>
                <Link href={`/giai-ma-nhan?id=${r.id}#ket-qua`}>{r.label_text.replace(/\s+/g, ' ').slice(0, 90)}{r.label_text.length > 90 ? '…' : ''}</Link>{' '}
                <span className="muted">· {new Date(r.created_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="notice small legal-disclaimer"><Icon name="warning" /> <span>{LEGAL_DISCLAIMER}</span></p>
    </>
  )
}

function ClaimList({ hits }: { hits: ClaimHit[] }) {
  if (!hits.length) return <p className="small"><span className="verdict pass">Đạt</span> Không thấy từ ngữ cần sửa theo bộ quy tắc hiện có.</p>
  return (
    <ul className="analyze-checks card">
      {hits.map((h, i) => (
        <li key={i}>
          <span className={`verdict ${CLAIM_CLS[h.level]}`}>{CLAIM_LABEL[h.level]}</span> <span><strong>“{h.phrase}”</strong>: {h.text}{h.fix && <span className="muted"> Gợi ý: {h.fix}</span>}</span>
        </li>
      ))}
    </ul>
  )
}
