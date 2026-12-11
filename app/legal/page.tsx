import Link from 'next/link'
import FormulaInput from '@/components/FormulaInput'
import { getViewer } from '@/lib/supabase/server'
import { LEGAL_DISCLAIMER, LIMITS_STATUS, REGION_CODES, regionName, type LegalRegion } from '@/lib/legal'
import {
  KR_CATEGORIES,
  KR_CATEGORY_CODES,
  analyzeFormula,
  fmtKr,
  fmtPct,
  type KrActive,
  type KrCategory,
  type KrHit,
  parseFormula,
  type AnalysisResult,
  type AnalyzeIngredient,
  type AnalyzeLimit,
  type Coverage,
  type EffectRange,
  type IngredientGuide,
  type RegionLimit,
} from '@/lib/analyze'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Pháp lý và chức năng',
  description:
    'Nhập công thức theo tên INCI, chọn khu vực để xem nồng độ tối đa theo quy định, khoảng dùng tối ưu, khoảng pH, chất nên kết hợp và hiệu lực bảo quản.',
}

const MAX_TEXT = 4000
const KR_SOURCE = 'https://www.law.go.kr/'
const LIMIT_STATUS: Record<RegionLimit['status'], { cls: 'pass' | 'warn' | 'fail'; text: string }> = {
  ok: { cls: 'pass', text: 'Đạt' },
  exceeds: { cls: 'fail', text: 'Vượt' },
  not_listed: { cls: 'fail', text: 'Không có trong danh mục' },
  unverified: { cls: 'warn', text: 'Cần đối chiếu' },
  no_limit: { cls: 'pass', text: 'Không giới hạn' },
}
const CHECK_CLS = { ok: 'pass', warn: 'warn', fail: 'fail', info: 'info' } as const
const KR_HIT: Record<KrHit['status'], { cls: 'pass' | 'warn' | 'fail' | 'info'; text: string }> = {
  ok: { cls: 'pass', text: 'Đúng mức' },
  below: { cls: 'warn', text: 'Dưới mức' },
  above: { cls: 'warn', text: 'Trên mức' },
  exceeds_max: { cls: 'fail', text: 'Vượt tối đa' },
  review: { cls: 'warn', text: 'Phải thẩm định' },
  no_pct: { cls: 'info', text: 'Chưa có %' },
}
const KR_CLAIM = {
  exempt: { cls: 'pass', text: 'Miễn hồ sơ (báo cáo)' },
  review: { cls: 'warn', text: 'Phải thẩm định' },
  missing: { cls: 'warn', text: 'Chưa có hoạt chất' },
  not_allowed: { cls: 'fail', text: 'Không được phép' },
} as const

type SP = { f?: string; pt?: string; kv?: string | string[]; cn?: string | string[]; ph?: string; recipe?: string }

export default async function LegalPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const { data } = await supabase.from('legal_regions').select('*').order('position')
  const regions = (data ?? []) as LegalRegion[]

  const picked = [sp.kv ?? []].flat().filter((c) => REGION_CODES.includes(c))
  const kv = picked.length ? picked : ['VN']
  const claims = [sp.cn ?? []].flat().filter((c): c is KrCategory => (KR_CATEGORY_CODES as string[]).includes(c))
  let productType: 'leave_on' | 'rinse_off' = sp.pt === 'rinse_off' ? 'rinse_off' : 'leave_on'
  const phRaw = (sp.ph ?? '').replace(',', '.').trim()
  const ph = phRaw && Number.isFinite(Number(phRaw)) && Number(phRaw) >= 0 && Number(phRaw) <= 14 ? Number(phRaw) : null
  let text = (sp.f ?? '').slice(0, MAX_TEXT)
  let fromRecipe: { slug: string; title_vi: string } | null = null

  // Điền sẵn từ một công thức trên OpenCosmetic (?recipe=slug)
  if (isPremium && !text && sp.recipe) {
    const { data: r } = await supabase
      .from('recipes')
      .select('id, slug, title_vi, product_type, target_regions, recipe_items(percentage, ingredients(inci_name))')
      .eq('slug', sp.recipe)
      .maybeSingle()
    if (r) {
      fromRecipe = { slug: r.slug, title_vi: r.title_vi }
      if (r.product_type === 'rinse_off') productType = 'rinse_off'
      const items = (r.recipe_items ?? []) as unknown as { percentage: number; ingredients: { inci_name: string } | null }[]
      text = items
        .filter((i) => i.ingredients)
        .map((i) => `${i.ingredients!.inci_name} ; ${String(Number(i.percentage)).replace('.', ',')}`)
        .join('\n')
      if (!picked.length && (r.target_regions as string[] | null)?.length) kv.splice(0, kv.length, ...(r.target_regions as string[]))
    }
  }

  let krAll: KrActive[] = []
  if (isPremium) {
    const { data: k } = await supabase.from('kr_functional_actives').select('*').order('position')
    krAll = (k ?? []) as KrActive[]
  }
  let result: AnalysisResult | null = null
  let inciById = new Map<string, string>()
  let regionsPicked: LegalRegion[] = []
  if (isPremium && text.trim()) {
    const lines = parseFormula(text)
    const [ings, lims, guides, effects, cov] = await Promise.all([
      supabase
        .from('ingredients')
        .select('id, name_vi, name_en, inci_name, is_blend, functions, phase_hint, typical_use_min, typical_use_max, allergens')
        .eq('status', 'approved'),
      supabase.from('regulatory_limits').select('ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, note'),
      supabase.from('ingredient_guides').select('*'),
      supabase.from('ingredient_effect_ranges').select('*'),
      supabase.from('preservative_coverage').select('*'),
    ])
    inciById = new Map(((ings.data ?? []) as AnalyzeIngredient[]).map((i) => [i.id, i.inci_name]))
    regionsPicked = regions.filter((g) => kv.includes(g.code))
    result = analyzeFormula({
      lines,
      ingredients: (ings.data ?? []) as AnalyzeIngredient[],
      limits: ((lims.data ?? []) as AnalyzeLimit[]).map((l) => ({ ...l, max_pct: Number(l.max_pct), acid_factor: Number(l.acid_factor) })),
      guides: (guides.data ?? []) as IngredientGuide[],
      effects: (effects.data ?? []) as EffectRange[],
      coverage: (cov.data ?? []) as Coverage[],
      regions: regionsPicked,
      productType,
      ph,
      kr: krAll,
      claims,
    })
  }
  const nameOf = (id: string) => inciById.get(id) ?? id.replace(/^ing_/, '').replace(/_/g, ' ')

  return (
    <>
      <h1>Pháp lý và chức năng</h1>
      <p>
        Nhập hoặc tải công thức theo tên INCI, chọn khu vực bán. OpenCosmetic đối chiếu từng thành phần với <strong>nồng độ tối đa</strong> theo
        quy định của khu vực, gợi ý <strong>khoảng dùng tối ưu</strong> cho từng tác dụng, khoảng pH hiệu quả, chất nên kết hợp và thời hạn bảo
        vệ của hệ bảo quản. Chọn công dụng muốn ghi (làm trắng, chống nhăn, chống nắng, giảm mụn, giảm rụng tóc) để xem công thức có đạt mức
        mỹ phẩm chức năng của Hàn Quốc hay phải nộp hồ sơ thẩm định.
      </p>
      <p className="notice small">{LEGAL_DISCLAIMER}</p>

      {!isPremium ? (
        <div className="card paywall">
          <strong>Công cụ Pháp lý và chức năng dành cho thành viên premium.</strong>
          <p className="small">
            Phân tích công thức theo INCI cho Việt Nam, ASEAN, EU, Hoa Kỳ, Trung Quốc và Hàn Quốc: giới hạn nồng độ, khoảng tối ưu theo tác dụng,
            khoảng pH, chất kết hợp tốt và hiệu lực bảo quản. Bạn vẫn xem được tóm tắt khu vực bên dưới.
          </p>
          {user ? <Link className="btn" href="/premium#goi">Đăng ký premium</Link> : <Link className="btn" href="/login?next=/legal">Đăng nhập</Link>}
        </div>
      ) : (
        <form method="get" action="/legal#ket-qua" className="card analyze-form">
          {fromRecipe && (
            <p className="small" style={{ marginTop: 0 }}>
              Đã điền từ công thức <Link href={`/recipes/${fromRecipe.slug}`}>{fromRecipe.title_vi}</Link>. Bạn có thể sửa trước khi phân tích.
            </p>
          )}
          <FormulaInput key={text} defaultValue={text} maxLength={MAX_TEXT} />
          <fieldset className="row small" style={{ border: 0, padding: 0, margin: '0.8rem 0 0.4rem' }}>
            <strong>Khu vực:</strong>
            {REGION_CODES.map((c) => (
              <label key={c} className="check"><input type="checkbox" name="kv" value={c} defaultChecked={kv.includes(c)} /> {regionName(c)}</label>
            ))}
          </fieldset>
          <fieldset className="row small" style={{ border: 0, padding: 0, margin: '0 0 0.4rem' }}>
            <strong>Công dụng muốn ghi (theo mỹ phẩm chức năng Hàn Quốc):</strong>
            {KR_CATEGORIES.map((c) => (
              <label key={c.code} className="check"><input type="checkbox" name="cn" value={c.code} defaultChecked={claims.includes(c.code)} /> {c.name}</label>
            ))}
          </fieldset>
          <div className="row small">
            <label>
              <strong>Loại sản phẩm:</strong>{' '}
              <select name="pt" defaultValue={productType}>
                <option value="leave_on">Lưu trên da (kem, serum, toner…)</option>
                <option value="rinse_off">Rửa trôi (sữa rửa mặt, dầu gội…)</option>
              </select>
            </label>
            <label>
              <strong>pH dự kiến (không bắt buộc):</strong>{' '}
              <input name="ph" inputMode="decimal" defaultValue={phRaw} placeholder="ví dụ 5,5" style={{ width: '6rem' }} />
            </label>
            <button className="btn" type="submit">Phân tích</button>
          </div>
        </form>
      )}

      {result && (
        <section id="ket-qua">
          <h2>Kết quả phân tích</h2>
          <p className="muted small">
            {regionsPicked.map((g) => g.name_vi).join(', ')} · {productType === 'rinse_off' ? 'sản phẩm rửa trôi' : 'sản phẩm lưu trên da'}
            {ph !== null && <> · pH {String(ph).replace('.', ',')}</>} · nhận diện {result.items.length}/{result.items.length + result.unknown.length} thành phần
          </p>

          <ul className="analyze-checks">
            {result.checks.map((c, i) => (
              <li key={i}><span className={`verdict ${CHECK_CLS[c.level]}`}>{c.level === 'ok' ? 'Đạt' : c.level === 'fail' ? 'Cần sửa' : c.level === 'warn' ? 'Lưu ý' : 'Thông tin'}</span> {c.text}</li>
            ))}
          </ul>
          {result.phWindow && (
            <p className="small"><strong>Khoảng pH đề xuất cho cả công thức:</strong> {String(result.phWindow.min).replace('.', ',')}–{String(result.phWindow.max).replace('.', ',')} (giao của khoảng hiệu quả các thành phần có dữ liệu).</p>
          )}


          {result.kr && (claims.length > 0 || kv.includes('KR') || result.kr.hits.length > 0) && (
            <section className="card kr-functional">
              <h3 style={{ marginTop: 0 }}>Mỹ phẩm chức năng Hàn Quốc (기능성화장품)</h3>
              <p className="small muted" style={{ marginTop: 0 }}>
                Tại Hàn Quốc, sản phẩm ghi công dụng làm trắng, chống nhăn, chống nắng, giảm mụn, giảm rụng tóc… là mỹ phẩm chức năng và phải được
                MFDS chấp thuận. Nếu dùng đúng hoạt chất, đúng mức và đúng dạng sản phẩm trong Phụ lục 4 thì được miễn nộp dữ liệu an toàn và hiệu quả
                (thủ tục báo cáo, nhanh); ngoài ra phải nộp hồ sơ thẩm định đầy đủ (thường vài tháng).
              </p>
              {result.kr.claims.length > 0 && (
                <ul className="analyze-checks">
                  {result.kr.claims.map((c) => (
                    <li key={c.category}>
                      <strong>{KR_CATEGORIES.find((x) => x.code === c.category)?.name}:</strong>{' '}
                      <span className={`verdict ${KR_CLAIM[c.status].cls}`}>{KR_CLAIM[c.status].text}</span> {c.text}
                    </li>
                  ))}
                </ul>
              )}
              {result.kr.hits.length > 0 ? (
                <div className="table-wrap">
                  <table className="small">
                    <thead><tr><th>Hoạt chất</th><th>Công dụng</th><th className="num">Trong công thức</th><th className="num">Mức MFDS</th><th>Kết quả</th></tr></thead>
                    <tbody>
                      {result.kr.hits.map((h) => (
                        <tr key={h.active.id}>
                          <td>{h.active.inci_name}<div className="muted">{h.active.name_vi} · {h.active.name_ko}</div></td>
                          <td>{KR_CATEGORIES.find((x) => x.code === h.active.category)?.name}</td>
                          <td className="num">
                            {fmtPct(h.pct)}
                            {h.active.unit === 'iu_g' && h.value !== null && <div className="muted">≈ {h.value.toLocaleString('vi-VN')} IU/g</div>}
                          </td>
                          <td className="num">{fmtKr(h.active)}</td>
                          <td>
                            <span className={`verdict ${KR_HIT[h.status].cls}`}>{KR_HIT[h.status].text}</span>
                            {h.active.conditions_vi && <div className="muted">{h.active.conditions_vi}</div>}
                            {h.active.product_forms_vi && <div className="muted">Dạng: {h.active.product_forms_vi}</div>}
                            {h.active.note_vi && <div className="muted">{h.active.note_vi}</div>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="small">Công thức chưa có hoạt chất nào trong danh mục mỹ phẩm chức năng của Hàn Quốc.</p>
              )}
              <p className="muted small" style={{ marginBottom: 0 }}>
                Nguồn: <a href={result.kr.hits[0]?.active.source_url ?? KR_SOURCE} target="_blank" rel="noopener noreferrer">Phụ lục 4, Quy định thẩm định mỹ phẩm chức năng (MFDS)</a>. Xem toàn bộ danh mục ở <a href="#kr-danh-muc">bảng bên dưới</a>.
              </p>
            </section>
          )}

          <h3>Giới hạn tối đa theo khu vực</h3>
          <div className="table-wrap">
            <table className="small analyze-limits">
              <thead>
                <tr>
                  <th>Thành phần</th>
                  <th className="num">Trong công thức</th>
                  <th className="num">Khoảng đề xuất</th>
                  {regionsPicked.map((g) => <th key={g.code}>{g.name_vi}</th>)}
                </tr>
              </thead>
              <tbody>
                {result.items.map((it) => (
                  <tr key={it.ing.id}>
                    <td>{it.ing.inci_name}<div className="muted">{it.ing.name_vi}</div></td>
                    <td className="num">
                      {fmtPct(it.pct)}
                      {it.typical === 'above' && <div className="verdict warn">Trên mức thường dùng</div>}
                      {it.typical === 'below' && <div className="verdict warn">Dưới mức thường dùng</div>}
                    </td>
                    <td className="num">{it.suggested ? `${fmtPct(it.suggested.min)} – ${fmtPct(it.suggested.max)}` : '–'}</td>
                    {regionsPicked.map((g) => {
                      const l = it.limits.find((x) => x.region === g.code)
                      if (!l) return <td key={g.code} className="muted">Không giới hạn riêng</td>
                      const s = LIMIT_STATUS[l.status]
                      return (
                        <td key={g.code}>
                          {l.max_pct !== null && (
                            <div>
                              Tối đa {fmtPct(l.max_pct)}
                              {l.basis === 'as_acid' && <span className="muted"> (theo axit, ≈ {fmtPct(l.max_as_is)} muối)</span>}
                            </div>
                          )}
                          {it.pct !== null || l.max_pct === null ? <span className={`verdict ${s.cls}`}>{s.text}</span> : null}
                          {l.ref && <div className="muted">{l.ref}</div>}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">
            “Khoảng đề xuất” là khoảng dùng phổ biến trong thư viện, đã cắt theo giới hạn chặt nhất của các khu vực bạn chọn. Ô “Không giới hạn
            riêng” nghĩa là dữ liệu OpenCosmetic không có giới hạn nồng độ cho thành phần đó tại khu vực ấy.
          </p>

          <h3>Khoảng tối ưu và cách dùng</h3>
          {result.items.filter((it) => it.guide || it.effects.length || it.coverage || it.labelAllergens.length).length === 0 && (
            <p className="small muted">Chưa có dữ liệu hướng dẫn cho các thành phần này.</p>
          )}
          <div className="analyze-guides">
            {result.items
              .filter((it) => it.guide || it.effects.length || it.coverage || it.labelAllergens.length)
              .map((it) => (
                <section key={it.ing.id} className="card">
                  <h4 style={{ margin: '0 0 0.3rem' }}>
                    {it.ing.inci_name} <span className="muted small">{fmtPct(it.pct)}</span>
                  </h4>
                  {it.guide && <p className="small muted" style={{ marginTop: 0 }}>{it.guide.role_vi}</p>}

                  {it.effects.length > 0 && (
                    <table className="small">
                      <thead><tr><th>Tác dụng</th><th className="num">Khoảng tối ưu</th><th></th></tr></thead>
                      <tbody>
                        {it.effects.map((e, i) => (
                          <tr key={i}>
                            <td>{e.effect_vi}{e.note_vi && <div className="muted">{e.note_vi}</div>}</td>
                            <td className="num">{Number(e.min_pct) === Number(e.max_pct) ? fmtPct(e.min_pct) : `${fmtPct(e.min_pct)} – ${fmtPct(e.max_pct)}`}</td>
                            <td>{e.inRange === null ? '' : e.inRange ? <span className="verdict pass">Trong khoảng</span> : <span className="verdict warn">Ngoài khoảng</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {it.guide && (it.guide.ph_min !== null || it.guide.ph_max !== null) && (
                    <p className="small">
                      <strong>pH hiệu quả:</strong> {it.guide.ph_min ?? 0}–{it.guide.ph_max ?? 14}{' '}
                      {it.ph === 'ok' && <span className="verdict pass">pH của bạn phù hợp</span>}
                      {it.ph === 'outside' && <span className="verdict fail">pH của bạn nằm ngoài khoảng</span>}
                      {it.guide.ph_note_vi && <span className="muted"> · {it.guide.ph_note_vi}</span>}
                    </p>
                  )}
                  {it.guide && (it.guide.pairs_with.length > 0 || it.guide.pairs_note_vi) && (
                    <p className="small">
                      <strong>Kết hợp tốt với:</strong>{' '}
                      {it.pairsPresent.map((p) => <span key={p} className="verdict pass" style={{ marginRight: 4 }}>{nameOf(p)} (đã có)</span>)}
                      {it.pairsMissing.map((p) => <span key={p} className="verdict warn" style={{ marginRight: 4 }}>{nameOf(p)} (chưa có)</span>)}
                      {it.guide.pairs_note_vi && <span className="muted"> {it.guide.pairs_note_vi}</span>}
                    </p>
                  )}
                  {it.coverage && (
                    <p className="small">
                      <strong>Phổ bảo quản:</strong> {it.coverage.covers.map((c) => (c === 'bacteria' ? 'vi khuẩn' : 'nấm men / nấm mốc')).join(' + ')}
                      {it.coverage.note && <span className="muted"> · {it.coverage.note}</span>}
                    </p>
                  )}
                  {it.guide?.protection_vi && <p className="small"><strong>Thời hạn bảo vệ:</strong> {it.guide.protection_vi}</p>}
                  {it.guide?.add_phase_vi && <p className="small"><strong>Thêm vào:</strong> {it.guide.add_phase_vi}</p>}
                  {it.guide?.avoid_vi && <p className="small"><strong>Cần tránh:</strong> {it.guide.avoid_vi}</p>}
                  {it.guide?.notes_vi && <p className="small muted">{it.guide.notes_vi}</p>}
                  {it.labelAllergens.length > 0 && (
                    <p className="small">
                      <strong>Ghi nhãn:</strong> chứa chất gây dị ứng hương liệu ({it.labelAllergens.join(', ')}). Tại EU, ASEAN và Việt Nam phải ghi tên khi vượt{' '}
                      {productType === 'rinse_off' ? '0,01%' : '0,001%'} trong sản phẩm.
                    </p>
                  )}
                  {it.guide && it.guide.source_urls.length > 0 && (
                    <p className="muted small" style={{ marginBottom: 0 }}>
                      Nguồn:{' '}
                      {it.guide.source_urls.map((u, i) => (
                        <span key={u}>{i > 0 && ' · '}<a href={u} target="_blank" rel="noopener noreferrer">{hostOf(u)}</a></span>
                      ))}
                    </p>
                  )}
                </section>
              ))}
          </div>

          {result.unknown.length > 0 && (
            <>
              <h3>Chưa có trong thư viện</h3>
              <p className="small">
                {result.unknown.map((u) => u.name).join(', ')}. Các thành phần này chưa được đánh giá; hãy kiểm tra chính tả INCI hoặc đối chiếu văn bản gốc.
              </p>
            </>
          )}
        </section>
      )}


      {isPremium && krAll.length > 0 && (
        <>
          <h2 id="kr-danh-muc">Danh mục hoạt chất mỹ phẩm chức năng Hàn Quốc</h2>
          <p className="small muted">
            Hoạt chất và mức nồng độ để được miễn nộp dữ liệu an toàn / hiệu quả (Phụ lục 4). Giảm rụng tóc chưa có mức miễn hồ sơ: các nguyên liệu
            dưới đây chỉ có tiêu chuẩn chất lượng của MFDS.
          </p>
          {KR_CATEGORIES.map((c) => {
            const list = krAll.filter((a) => a.category === c.code)
            if (!list.length) return null
            return (
              <details key={c.code} className="card legal-region" open={claims.includes(c.code)}>
                <summary><strong>{c.name}</strong> <span className="muted small">· {list.length} hoạt chất</span></summary>
                <table className="small">
                  <thead><tr><th>INCI</th><th>Tên</th><th className="num">Mức</th></tr></thead>
                  <tbody>
                    {list.map((a) => (
                      <tr key={a.id}><td>{a.inci_name}</td><td>{a.name_vi}<div className="muted">{a.name_ko}</div></td><td className="num">{fmtKr(a)}</td></tr>
                    ))}
                  </tbody>
                </table>
                {list[0].product_forms_vi && <p className="small muted">Dạng sản phẩm: {list[0].product_forms_vi}</p>}
                {c.code === 'hair_loss' && list[0].note_vi && <p className="small muted">{list[0].note_vi}</p>}
              </details>
            )
          })}
        </>
      )}

      <h2 id="khu-vuc">Tóm tắt pháp lý theo khu vực</h2>
      <div className="legal-regions">
        {regions.map((g) => (
          <details key={g.code} id={g.code.toLowerCase()} className="card legal-region">
            <summary><strong>{g.name_vi}</strong> <span className="muted small">· {g.framework_vi}</span></summary>
            {isPremium ? (
              <>
                <p className="small"><strong>Cơ quan quản lý:</strong> {g.authority_vi}</p>
                <p className="small"><strong>Đưa sản phẩm ra thị trường:</strong> {g.market_entry_vi}</p>
                <p className="small"><strong>Ghi nhãn:</strong> {g.labeling_vi}</p>
                <p className="small"><strong>Thành phần:</strong> {g.ingredient_rules_vi}</p>
                <p className="small"><strong>Dữ liệu giới hạn trên OpenCosmetic:</strong> {LIMITS_STATUS[g.limits_status]}.{g.limits_note_vi && <> {g.limits_note_vi}</>}</p>
                <p className="muted small" style={{ marginBottom: 0 }}>
                  Nguồn:{' '}
                  {g.source_urls.map((u, i) => (
                    <span key={u}>{i > 0 && ' · '}<a href={u} target="_blank" rel="noopener noreferrer">{hostOf(u)}</a></span>
                  ))}
                  {' · '}rà soát ngày {new Date(g.reviewed_on).toLocaleDateString('vi-VN')}
                </p>
              </>
            ) : (
              <p className="muted small" style={{ marginBottom: 0 }}>Thủ tục, ghi nhãn, quy tắc thành phần và nguồn văn bản: dành cho thành viên premium.</p>
            )}
          </details>
        ))}
      </div>
    </>
  )
}

function hostOf(u: string) {
  try {
    return new URL(u).hostname
  } catch {
    return u
  }
}
