import Link from 'next/link'
import { Pager } from '@/components/NavIcon'
import Term from '@/components/Term'
import { TRAY_MAX, trayString } from '@/lib/tray'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import FormulaInput from '@/components/FormulaInput'
import AnalysisView from '@/components/legal/AnalysisView'
import { getViewer } from '@/lib/supabase/server'
import { LEGAL_DISCLAIMER, REGION_CODES, regionName, type LegalRegion } from '@/lib/legal'
import { CATALOG_FN_VI, fmtPct, parseFormula } from '@/lib/analyze'
import { loadAnalysis } from '@/lib/analyze-load'
import { ING_FUNCTION } from '@/lib/ingredients'
import { CONFIDENCE_VI, decodeLabel, type DecodeInput, type DecodeResult } from '@/lib/decode'
import { CLAIM_RULE_SELECT, MAX_CLAIM, checkClaims, type ClaimHit, type ClaimItem, type ClaimRule } from '@/lib/claims'
import { BuyList } from '@/components/BuyLinks'
import { loadBuyLinks } from '@/lib/buy-links-load'
import type { BuyMap } from '@/lib/buy-links'
import SuggestedProcess from '@/components/SuggestedProcess'
import LabelCharts from '@/components/analyze/LabelCharts'
import SimilarRecipes from '@/components/analyze/SimilarRecipes'
import { keyIngredients, type SimilarRecipe } from '@/lib/similar-recipes'
import { labelInput, libraryCoverage, type LabelLine } from '@/lib/label-optimize'
import { loadApproved } from '@/lib/approved-ingredients'
import type { Catalog } from '@/lib/optimize-plan'
import { suggestProcess } from '@/lib/suggest-process'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Phân tích thành phần mỹ phẩm',
  description:
    'Dán bảng thành phần trên nhãn mỹ phẩm: ước lượng tỷ lệ từng chất từ thứ tự ghi nhãn, nhận diện chức năng, chất cấm, kiểm tra lời quảng cáo và mở bản ước lượng trong phòng pha chế.',
  alternates: { canonical: '/giai-ma-nhan' },
}

// Thông báo của hàm start_label_analysis trong cơ sở dữ liệu còn dùng tên cũ của công cụ
const shownError = (m: string) => m.replaceAll('giải mã', 'phân tích')

const MAX_TEXT = 6000
const FREE_LIMIT = 5
const PLACEHOLDER = 'Aqua, Glycerin, Niacinamide, Butylene Glycol, 1,2-Hexanediol, Panthenol, Sodium Hyaluronate, Xanthan Gum, Phenoxyethanol, Ethylhexylglycerin'
const CLAIM_CLS = { error: 'fail', warn: 'warn', ok: 'pass' } as const
const CLAIM_LABEL = { error: 'Không được dùng', warn: 'Cần xem lại', ok: 'Có cơ sở' } as const

type SP = { f?: string; pt?: string; kv?: string; ph?: string; recipe?: string; c?: string; id?: string; trang?: string }

/** Số thành phần mỗi trang trong bảng ước lượng */
const PER_PAGE = 50

export default async function DecodePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()

  let text = (sp.f ?? '').slice(0, MAX_TEXT)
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
  if (text.trim() && user && !sp.id && !fromRecipe) {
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
  if (sp.id && user) {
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

  const canShow = !!user && !!text.trim() && !error && (savedId !== null || fromRecipe !== null)
  let view: Awaited<ReturnType<typeof buildView>> | null = null
  let cat: Catalog = new Map()
  let buyLinks: BuyMap = {}
  if (canShow) {
    const [v, { data: ings }, links] = await Promise.all([
      buildView(supabase, text, productType, ph, regions.filter((g) => g.code === kv), claim, rules),
      loadApproved(),
      loadBuyLinks('ingredient'),
    ])
    view = v
    buyLinks = links
    cat = new Map((ings ?? []).map((i) => [i.id, {
      id: i.id, name: i.name_vi, functions: i.functions ?? [], phase_hint: i.phase_hint,
      typical_min: i.typical_use_min == null ? null : Number(i.typical_use_min),
      typical_max: i.typical_use_max == null ? null : Number(i.typical_use_max),
    }]))
  }

  // Lỗi ở đây thì chỉ ẩn khung công thức tương tự, phần phân tích vẫn hiện
  let similar: SimilarRecipe[] = []
  if (view?.keyIds.length) {
    const { data, error: e } = await supabase.rpc('match_similar_recipes', { p_ingredient_ids: view.keyIds, p_product_type: productType })
    if (e) console.error(e)
    similar = ((data ?? []) as SimilarRecipe[]).filter((r) => r.slug !== fromRecipe?.slug)
  }

  const buyable = (view?.library ?? []).filter((i) => buyLinks[i.id]).map((i) => ({ ...i, links: buyLinks[i.id] }))

  // Phân trang bảng ước lượng: giữ nguyên các tham số khác, chỉ đổi ?trang=
  const rowCount = view?.decode?.rows.length ?? 0
  const pages = Math.max(1, Math.ceil(rowCount / PER_PAGE))
  const page = Math.min(Math.max(1, Number(sp.trang) || 1), pages)
  const pageHref = (n: number) => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) if (k !== 'trang' && typeof v === 'string' && v) q.set(k, v)
    if (n > 1) q.set('trang', String(n))
    return `/giai-ma-nhan?${q.toString()}#uoc-luong`
  }

  const loginNext = `/giai-ma-nhan${text ? `?f=${encodeURIComponent(text.slice(0, 1500))}` : ''}`
  return (
    <>
      <header className="page-head">
        <span className="chip doc-eyebrow"><Icon name="biotech" /> Nguyên liệu</span>
        <h1>Phân tích thành phần mỹ phẩm</h1>
        <p className="lead">
          Dán bảng thành phần trên nhãn một sản phẩm. Từ thứ tự ghi nhãn, OpenCosmetic ước lượng khoảng tỷ lệ của từng chất, nhận diện chức
          năng, chất cấm, kiểm tra lời quảng cáo, rồi cho bạn mở bản ước lượng trong phòng pha chế để tự làm phiên bản của mình.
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
          {user ? (
            <button className="btn pill" type="submit"><Icon name="search" /> Phân tích</button>
          ) : (
            <Link className="btn pill" href={`/login?next=${encodeURIComponent(loginNext)}`}>Đăng nhập để phân tích</Link>
          )}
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
      {!user && text.trim() && (
        <p className="notice small" id="ket-qua"><Icon name="lock" /> <span id="khoang-toi-uu">Đăng nhập (miễn phí) để phân tích nhãn này.</span></p>
      )}

      {view && (
        <section id="ket-qua" className="analyze-result">
          {view.decode && (
            <>
              <div className="section-head" id="uoc-luong"><h2>Ước lượng tỷ lệ</h2><span className="count-pill">{view.decode.rows.length} thành phần</span></div>
              <p className="muted small">
                Trên nhãn, các chất trên 1% ghi theo thứ tự giảm dần; chất từ 1% trở xuống ghi sau, thứ tự bất kỳ. Khoảng dưới đây ghép thứ tự đó với
                liều thường dùng của từng chất và tổng 100%. Đây là ước lượng, không phải công thức thật của nhà sản xuất.
              </p>
              <p className="muted small">Bấm tên một chất để mở bảng thông tin của chất đó.</p>
              <DecodeTable decode={view.decode} meta={view.meta} from={(page - 1) * PER_PAGE} to={page * PER_PAGE} />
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
              <div className="row wrap-row decode-actions">
                {view.banned ? (
                  <span className="verdict fail">Nhãn có chất cấm: không mở trong phòng pha chế</span>
                ) : view.labRows > 0 && (
                  <>
                    <Link className="btn pill" href={view.labHref}><Icon name="science" /> Mở bản ước lượng trong phòng pha chế</Link>
                    <Link className="btn secondary pill" href={view.trayHref}>Tự làm bản của bạn: nhặt vào khay</Link>
                  </>
                )}
                <span className="muted small">
                  {view.labRows} / {view.decode.rows.length} chất có trong thư viện nguyên liệu sẽ được mở; các chất còn lại cần thay bằng nguyên liệu tương đương.
                </span>
              </div>
            </>
          )}

          {similar.length > 0 && <SimilarRecipes recipes={similar} names={view.nameById} />}

          {buyable.length > 0 && (
            <>
              <div className="section-head" id="mua-nguyen-lieu"><h2>Mua nguyên liệu có trên nhãn</h2><span className="count-pill">{buyable.length} chất</span></div>
              <div className="card stack buy-card"><BuyList items={buyable} source="inci" /></div>
            </>
          )}

          <LabelCharts inp={view.optInput} coverage={view.coverage} cat={cat} labHref={view.banned || !view.labRows ? null : view.labHref} />

          {view.process && (
            <>
              <div className="section-head" id="cach-lam-goi-y"><h2>Cách làm gợi ý</h2></div>
              <p className="muted small">
                Dựng từ vai trò của từng chất trên nhãn{view.decode ? ' và tỷ lệ ước lượng' : ''}: chia pha, nhiệt độ, thứ tự thêm và bước chỉnh pH.
                Đây là cách làm phổ biến cho kiểu sản phẩm này, không phải quy trình của nhà sản xuất.
              </p>
              <div className="card">
                <SuggestedProcess result={view.process} names={view.processNames} pcts={view.processPcts} />
              </div>
            </>
          )}

          {claim.trim() && (
            <>
              <h3 className="analyze-h3" id="loi-quang-cao">Lời quảng cáo</h3>
              <blockquote className="card tonal small claim-quote">{claim}</blockquote>
              <ClaimList hits={view.claims} />
            </>
          )}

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

/** href: bảng thông tin của chất (thư viện → /ingredients/id, chỉ có trong danh mục → /giai-ma-nhan/inci/khoá) */
type Meta = { source: 'library' | 'catalog' | 'unknown'; role: string; href: string | null }

async function buildView(
  supabase: Awaited<ReturnType<typeof getViewer>>['supabase'],
  text: string,
  productType: 'leave_on' | 'rinse_off',
  ph: number | null,
  regions: LegalRegion[],
  claim: string,
  rules: ClaimRule[],
) {
  const lines = parseFormula(text)
  const { result, ingredients } = await loadAnalysis(supabase, lines, regions, productType, ph)
  const itemByLine = new Map(result.items.map((i) => [i.line, i]))
  const catByLine = new Map(result.catalog.map((c) => [c.line, c]))
  const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v))

  const meta: Meta[] = lines.map((l) => {
    const it = itemByLine.get(l)
    if (it) return { source: 'library', role: it.ing.functions.map((f) => ING_FUNCTION[f] ?? f).slice(0, 2).join(', '), href: `/ingredients/${it.ing.id}` }
    const c = catByLine.get(l)
    if (c)
      return {
        source: 'catalog',
        role: c.usage?.role ?? (c.entry.functions.map((f) => CATALOG_FN_VI[f] ?? f).slice(0, 2).join(', ') || ''),
        href: `/giai-ma-nhan/inci/${c.entry.inci_key}`,
      }
    return { source: 'unknown', role: '', href: null }
  })

  const hasPct = lines.some((l) => l.pct !== null)
  let decode: DecodeResult | null = null
  if (!hasPct && lines.length) {
    const input: DecodeInput[] = lines.map((l) => {
      const it = itemByLine.get(l)
      if (it) {
        const min = num(it.ing.typical_use_min)
        const max = num(it.ing.typical_use_max)
        return { name: l.name, min, max, solvent: it.ing.functions.includes('solvent') && max === null, phAdjuster: it.ing.functions.includes('ph_adjuster'), marker: it.ing.is_one_percent_marker, colorant: it.ing.functions.includes('colorant') }
      }
      const c = catByLine.get(l)
      if (c)
        return {
          name: l.name,
          min: c.usage?.min ?? null,
          max: c.usage?.max ?? null,
          solvent: c.entry.inci_key === 'aqua',
          phAdjuster: !c.usage && c.entry.functions.includes('buffering'),
          colorant: c.entry.functions.includes('cosmetic-colorant'),
        }
      return { name: l.name, min: null, max: null }
    })
    decode = decodeLabel(input)
  }
  const pctOf = (i: number) => (decode ? decode.rows[i].est : lines[i].pct)

  const claimItems: ClaimItem[] = lines.map((l, i) => {
    const it = itemByLine.get(l)
    const c = catByLine.get(l)
    return {
      name: it?.ing.inci_name ?? c?.entry.inci_name ?? l.name,
      aliases: it ? [it.ing.name_vi, it.ing.name_en ?? ''].filter(Boolean) : [],
      pct: pctOf(i),
      functions: it?.ing.functions ?? c?.entry.functions ?? [],
      ingredientId: it?.ing.id ?? null,
      typicalMin: it ? num(it.ing.typical_use_min) : c?.usage?.min ?? null,
    }
  })
  const claims = claim.trim() ? checkClaims(claim, rules, claimItems) : []

  const labParts: string[] = []
  lines.forEach((l, i) => {
    const it = itemByLine.get(l)
    const p = pctOf(i)
    if (it && p !== null && p > 0) labParts.push(`${it.ing.id.replace(/^ing_/, '')}:${Math.round(p * 100) / 100}`)
  })
  const q = new URLSearchParams({ src: 'decode', f: labParts.join(','), pt: productType })
  if (ph !== null) q.set('ph', String(ph))

  // Cùng dữ liệu với phòng pha chế, để vẽ cấu trúc, kết cấu và tương tác
  const labelLines: LabelLine[] = lines.map((l, i) => {
    const it = itemByLine.get(l)
    const c = catByLine.get(l)
    return {
      ingId: it?.ing.id ?? null,
      inciKey: c?.entry.inci_key ?? null,
      name: it?.ing.name_vi ?? c?.entry.inci_name ?? l.name,
      pct: pctOf(i),
      functions: it?.ing.functions ?? c?.entry.functions ?? [],
      phase_hint: it?.ing.phase_hint ?? null,
      typical_min: it ? num(it.ing.typical_use_min) : c?.usage?.min ?? null,
      typical_max: it ? num(it.ing.typical_use_max) : c?.usage?.max ?? null,
    }
  })

  // Cách làm gợi ý từ các chất trên nhãn và tỷ lệ (thật hoặc ước lượng)
  const process = lines.length
    ? suggestProcess({
        items: lines.map((l, i) => {
          const it = itemByLine.get(l)
          const c = catByLine.get(l)
          return { name: it?.ing.inci_name ?? c?.entry.inci_name ?? l.name, label: l.name, pct: pctOf(i), phase: it?.ing.phase_hint ?? null, functions: it?.ing.functions ?? c?.entry.functions ?? [] }
        }),
        productType,
        phMin: ph,
        phMax: ph,
      })
    : null

  return {
    result,
    optInput: labelInput(labelLines, productType, ph),
    coverage: libraryCoverage(labelLines),
    process,
    processNames: lines.map((l) => l.name),
    processPcts: lines.map((_, i) => pctOf(i)),
    decode,
    meta,
    /** chất có trong thư viện, mỗi chất một lần */
    library: [...new Map(lines.flatMap((l) => itemByLine.get(l)?.ing ?? []).map((i) => [i.id, { id: i.id, name: i.name_vi }])).values()],
    keyIds: keyIngredients(lines.flatMap((l) => itemByLine.get(l)?.ing ?? [])),
    nameById: Object.fromEntries(lines.flatMap((l) => itemByLine.get(l)?.ing ?? []).map((i) => [i.id, i.name_vi])),
    claims,
    labRows: labParts.length,
    banned: result.hazards.some((h) => h.level === 'fail'),
    labHref: `/lab?${q.toString()}`,
    // Khay chỉ lấy tên chất (không lấy tỷ lệ ước lượng) để người dùng tự dựng lại từ liều khởi điểm
    trayHref: `/ingredients?tray=${trayString([...new Set(lines.map((l) => itemByLine.get(l)?.ing.id).filter((id): id is string => !!id && id !== 'ing_aqua'))].slice(0, TRAY_MAX))}#khay`,
    inciById: Object.fromEntries(ingredients.map((i) => [i.id, i.inci_name])),
  }
}

function DecodeTable({ decode, meta, from, to }: { decode: DecodeResult; meta: Meta[]; from: number; to: number }) {
  const top = Math.max(...decode.rows.map((r) => r.hi), 1)
  // thang căn bậc hai để chất 0,5% vẫn nhìn thấy cạnh chất 80%
  const x = (v: number) => `${(Math.sqrt(Math.max(v, 0) / top) * 100).toFixed(1)}%`
  return (
    <div className="table-wrap data-table">
      <table className="small decode-table">
        <thead>
          <tr>
            <th className="num">#</th>
            <th>Thành phần</th>
            <th>Vai trò</th>
            <th className="decode-bar-col">Khoảng ước lượng</th>
            <th className="num">Ước lượng</th>
            <th>Độ tin cậy</th>
          </tr>
        </thead>
        <tbody>
          {decode.rows.slice(from, to).map((r, j) => {
            const i = from + j
            const m = meta[i]
            return (
            <FragmentRow key={i} line={i === decode.oneLine && i > 0 ? (decode.basis === 'marker' ? r.name : '') : null}>
              <tr className={r.belowOne ? 'decode-below' : undefined}>
                <td className="num muted">{i + 1}</td>
                <td>
                  {m.href ? (
                    <Link className="ing-name-link" href={m.href}><strong>{r.name}</strong></Link>
                  ) : (
                    <strong>{r.name}</strong>
                  )}
                  {m.source === 'unknown' && <div className="muted">Chưa có trong thư viện và danh mục INCI</div>}
                  {r.conflict && <div className="verdict warn">Thứ tự trên nhãn lệch liều thường dùng</div>}
                </td>
                <td>{m.role || <span className="muted">–</span>}</td>
                {r.est === null ? (
                  <td className="muted" colSpan={3}>Chất màu được ghi cuối nhãn bất kể tỷ lệ, nên không ước lượng được</td>
                ) : (<>
                <td className="decode-bar-col">
                  <div className="decode-bar" role="img" aria-label={`Từ ${fmtPct(r.lo)} đến ${fmtPct(r.hi)}, ước lượng ${fmtPct(r.est)}`}>
                    <span className="decode-range" style={{ left: x(r.lo), width: `calc(${x(r.hi)} - ${x(r.lo)} + 2px)` }} />
                    <span className="decode-est" style={{ left: x(r.est) }} />
                  </div>
                  <div className="muted">{fmtPct(r.lo)} – {fmtPct(r.hi)}</div>
                </td>
                <td className="num"><strong>≈ {fmtPct(r.est)}</strong></td>
                <td><span className={`verdict ${r.confidence === 'high' ? 'pass' : r.confidence === 'medium' ? 'info' : 'warn'}`}>{CONFIDENCE_VI[r.confidence]}</span></td>
                </>)}
              </tr>
            </FragmentRow>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** line: tên chất đánh dấu ở vạch 1%, chuỗi rỗng khi vạch suy từ liều thường dùng, null khi vạch không ở dòng này */
function FragmentRow({ line, children }: { line: string | null; children: React.ReactNode }) {
  return (
    <>
      {line !== null && (
        <tr className="decode-oneline">
          <td colSpan={6}>
            {line
              ? `Vạch 1%: ${line} hầu như luôn dùng không quá 1%, nên các chất ghi sau nó cũng không quá 1% và có thể theo thứ tự bất kỳ`
              : 'Vạch 1% (suy từ liều thường dùng): các chất bên dưới thường không quá 1% và có thể ghi theo thứ tự bất kỳ'}
          </td>
        </tr>
      )}
      {children}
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
