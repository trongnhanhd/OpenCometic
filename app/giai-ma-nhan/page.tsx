import Link from 'next/link'
import { Pager } from '@/components/NavIcon'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import AnalysisView from '@/components/legal/AnalysisView'
import { PLAN_CAPS, type LabelQuota } from '@/lib/plans'
import { getViewer } from '@/lib/supabase/server'
import { LEGAL_DISCLAIMER, REGION_CODES, regionName } from '@/lib/legal'
import { MAX_CLAIM, type ClaimHit } from '@/lib/claims'
import { BuyNote } from '@/components/BuyLinks'
import { loadBuyLinks } from '@/lib/buy-links-load'
import type { BuyMap } from '@/lib/buy-links'
import SuggestedProcess from '@/components/SuggestedProcess'
import IngredientTable from '@/components/analyze/IngredientTable'
import LabelCharts from '@/components/analyze/LabelCharts'
import LabelFields from '@/components/analyze/LabelFields'
import LabelLogin from '@/components/analyze/LabelLogin'
import Overview from '@/components/analyze/Overview'
import RecentLabels, { type RecentLabel } from '@/components/analyze/RecentLabels'
import ShareCard, { type ShareFrom } from '@/components/analyze/ShareCard'
import SimilarRecipes from '@/components/analyze/SimilarRecipes'
import LoginLink from '@/components/auth/LoginLink'
import { cleanLabel, MAX_LABEL } from '@/lib/clean-label'
import { cardOf } from '@/lib/label-card'
import { KHO } from '@/lib/my-products'
import { SAMPLES, findSample } from '@/lib/label-sample'
import { loadSampleLabel, readLabel } from '@/lib/label-report-load'
import { labelNext } from '@/lib/login-prompt'
import type { Catalog } from '@/lib/optimize-plan'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Phân tích thành phần mỹ phẩm',
  description:
    'Dán bảng thành phần trên nhãn mỹ phẩm: điểm an toàn tham khảo, chất cấm và chất dễ gây dị ứng, độ hợp với 5 loại da, tỷ lệ ước lượng từng chất và công thức tự pha tương tự.',
  alternates: { canonical: '/giai-ma-nhan' },
}

const FREE_LIMIT = PLAN_CAPS.labels.free
const CLAIM_CLS = { error: 'fail', warn: 'warn', ok: 'pass' } as const
const CLAIM_LABEL = { error: 'Không được dùng', warn: 'Cần xem lại', ok: 'Có cơ sở' } as const

type SP = { f?: string; pt?: string; kv?: string; ph?: string; recipe?: string; c?: string; id?: string; trang?: string; mau?: string }

/** Số thành phần mỗi trang trong bảng ước lượng */
const PER_PAGE = 50

export default async function DecodePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()

  // Nhãn mẫu: ai cũng xem được báo cáo, không tính lượt
  const linked = SAMPLES.find((s) => s.key === sp.mau) ?? null
  const sample = linked ?? (sp.f ? findSample(sp.f.slice(0, MAX_LABEL)) : null)
  const isSample = sample !== null
  let text = sample?.text ?? (sp.f ?? '').slice(0, MAX_LABEL)
  let claim = (sp.c ?? linked?.claim ?? '').slice(0, MAX_CLAIM)
  let productType: 'leave_on' | 'rinse_off' = (sp.pt ?? linked?.productType) === 'rinse_off' ? 'rinse_off' : 'leave_on'
  const kv = REGION_CODES.includes(sp.kv ?? '') ? sp.kv! : 'VN'
  const phRaw = (sp.ph ?? '').replace(',', '.').trim()
  const ph = phRaw && Number.isFinite(Number(phRaw)) && Number(phRaw) >= 0 && Number(phRaw) <= 14 ? Number(phRaw) : null
  let fromRecipe: { slug: string; title_vi: string } | null = null
  let error: string | null = null
  let savedId: number | null = null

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
    if (e) error = e.message
    else {
      const q = new URLSearchParams({ id: String((data as { id: number }).id) })
      if (sp.kv) q.set('kv', kv)
      if (phRaw) q.set('ph', phRaw)
      redirect(`/giai-ma-nhan?${q.toString()}#ket-qua`)
    }
  }
  if (fromRecipe && user && text.trim()) {
    const { data, error: e } = await supabase.rpc('start_label_analysis', { p_text: text, p_product_type: productType, p_claim: claim || null })
    if (e) error = e.message
    else savedId = (data as { id: number }).id
  }

  // Mở lại nhãn đã phân tích: không tính lượt
  if (sp.id && user && !isSample) {
    const { data: row } = await supabase.from('label_analyses').select('id, label_text, product_type, claim_text').eq('id', Number(sp.id) || 0).maybeSingle()
    if (row) {
      savedId = row.id
      text = row.label_text
      productType = row.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on'
      claim = row.claim_text ?? ''
    }
  }

  const canShow = isSample || (!!user && !!text.trim() && !error && savedId !== null)
  // Nhãn mẫu để nguyên các lựa chọn: dùng báo cáo dựng sẵn. Gói Pro thấy nhiều hơn nên luôn đọc riêng
  const stock = sample && !isPremium && kv === 'VN' && ph === null && productType === sample.productType && claim === sample.claim
  const [quotaRes, recentRes, data, buyLinks] = await Promise.all([
    user ? supabase.rpc('my_label_quota') : { data: null },
    user ? supabase.from('label_analyses').select('id, label_text, product_type, created_at').order('created_at', { ascending: false }).limit(12) : { data: null },
    !canShow ? null : stock ? loadSampleLabel(sample.key) : readLabel(supabase, { text, productType, ph, kv, claim }),
    canShow ? loadBuyLinks('ingredient') : ({} as BuyMap),
  ])
  const quota = quotaRes.data as LabelQuota | null
  const recent = (recentRes.data ?? []) as RecentLabel[]
  const view = data?.view ?? null
  const cat: Catalog = new Map(data?.catalog.map((i) => [i.id, i]))
  const similar = data?.similar.filter((r) => r.slug !== fromRecipe?.slug) ?? []

  // Liên kết chia sẻ đã tạo cho nhãn này, nếu có
  const { data: shared } = view && savedId ? await supabase.from('label_shares').select('code').eq('analysis_id', savedId).maybeSingle() : { data: null }
  const from: ShareFrom | null = sample ? { path: `/giai-ma-nhan?mau=${sample.key}#ket-qua` } : savedId ? { id: savedId, kv, ph, code: shared?.code ?? null } : null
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

  return (
    <>
      <header className="page-head">
        <h1>Phân tích thành phần mỹ phẩm</h1>
        <p className="lead">Dán bảng thành phần trên nhãn để biết có chất cấm hay dễ gây dị ứng không, hợp da nào và tự pha được bản tương tự không.</p>
        <p className="small muted">
          Muốn tra một tên INCI lẻ thì vào <Link href="/giai-ma-nhan/danh-muc" prefetch={false}>Danh mục INCI</Link>,
          đặt hai nhãn cạnh nhau thì vào <Link href="/giai-ma-nhan/so-sanh" prefetch={false}>So sánh hai nhãn</Link>,
          còn kiểm tra bài định đăng thì vào <Link href="/giai-ma-nhan/loi-quang-cao" prefetch={false}>Soát lời quảng cáo</Link>.
        </p>
        <div className="chips">
          {user ? (
            quota?.limit == null ? (
              <span className="chip mint"><Icon name="verified" /> Phân tích không giới hạn</span>
            ) : (
              <span className="chip"><Icon name="monitoring" /> Hôm nay: {quota.used}/{quota.limit} lượt</span>
            )
          ) : (
            <span className="chip"><Icon name="monitoring" /> Gói Miễn phí: {FREE_LIMIT} nhãn mỗi ngày</span>
          )}
        </div>
      </header>

      <form method="get" action="/giai-ma-nhan#ket-qua" className="card post-form analyze-form">
        {fromRecipe && (
          <p className="small from-recipe"><Icon name="science" />
            Đã điền từ công thức <Link href={`/recipes/${fromRecipe.slug}`}>{fromRecipe.title_vi}</Link> (có tỷ lệ thật, không cần ước lượng).
          </p>
        )}
        <LabelFields key={`${savedId ?? ''}${text}`} initial={{ text, claim, productType }} maxLength={MAX_LABEL}>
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
        </LabelFields>
        <div className="form-foot">
          <button className="btn pill" type="submit"><Icon name="search" /> Phân tích</button>
          <span className="muted small">
            {!user ? `Kết quả chỉ hiện sau khi đăng nhập, miễn phí ${FREE_LIMIT} nhãn mỗi ngày. Nhãn mẫu xem được ngay.` : isPremium ? 'Mở lại nhãn đã phân tích không tính lượt.' : `Gói Miễn phí ${FREE_LIMIT} nhãn mỗi ngày; mở lại hoặc phân tích lại đúng nhãn cũ không tính lượt.`}
          </span>
        </div>
        <RecentLabels rows={recent} now={savedId} />
        {!user && <LabelLogin />}
      </form>

      {error && (
        <div className="card paywall" id="ket-qua">
          <strong id="khoang-toi-uu">{error}</strong>
          {quota && quota.limit !== null && quota.used >= quota.limit && (
            <p className="small">
              {isPremium
                ? <Link className="btn pill" href="/nang-cap#business">Xem gói Business</Link>
                : <Link className="btn pill" href="/nang-cap#goi" data-pro="label" aria-haspopup="dialog">Nâng cấp Pro</Link>}
            </p>
          )}
        </div>
      )}
      {!user && !isSample && text.trim() && (
        <div className="card paywall" id="ket-qua">
          <strong id="khoang-toi-uu">Đăng nhập miễn phí để xem kết quả phân tích nhãn này.</strong>
          <p className="small">Nhãn vừa dán được giữ nguyên, đăng nhập xong là kết quả hiện ra ngay.</p>
          <p className="m-0"><LoginLink className="btn pill" why="label" next={labelNext(cleanLabel(text), productType, claim)}>Đăng nhập để xem kết quả</LoginLink></p>
        </div>
      )}

      {view && (
        <section id="ket-qua" className="analyze-result">
          {isSample && <p className="notice small"><Icon name="lightbulb" /> <span>Đây là báo cáo của nhãn mẫu {sample.name}, không tính lượt. Dán nhãn của bạn vào ô ở trên để xem kết quả thật.</span></p>}
          <nav className="chips tier-nav" aria-label="Các phần của báo cáo">
            <a className="chip" href="#tong-quan">1. Tổng quan</a>
            <a className="chip" href="#uoc-luong">2. Từng thành phần</a>
            <a className="chip" href="#tu-pha">3. Tự pha tại nhà</a>
            <a className="chip" href="#an-toan">An toàn và pháp lý</a>
          </nav>

          <div className="section-head" id="tong-quan"><h2>Tổng quan nhanh</h2><span className="count-pill">{view.rows.length} thành phần</span></div>
          <Overview report={view.report} estimated={view.estimated} coverage={view.coverage} />
          <div className="row wrap-row decode-actions">
            <ShareCard key={from && 'id' in from ? from.id : ''} data={cardOf(view)} from={from} />
            <Link className="btn secondary pill" href={`/giai-ma-nhan/so-sanh${savedId ? `?a=${savedId}` : ''}`} prefetch={false}>
              <Icon name={isPremium ? 'compare_arrows' : 'lock'} /> So sánh với nhãn khác · Pro ✦
            </Link>
            {savedId && <Link className="btn secondary pill" href={`${KHO}?nhan=${savedId}`} prefetch={false}><Icon name="inventory_2" /> Thêm vào kho mỹ phẩm</Link>}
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
            regionsPicked={data?.regions ?? []}
            regionLabel={regionName(kv)}
            productType={productType}
            ph={ph}
            inciById={view.inciById}
            full={isPremium}
            heading="An toàn và pháp lý"
          />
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
