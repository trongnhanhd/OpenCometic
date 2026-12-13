import Link from 'next/link'
import Hazards from '@/components/Hazards'
import Icon from '@/components/Icon'
import HazardRules from '@/components/HazardRules'
import FormulaInput from '@/components/FormulaInput'
import { getViewer } from '@/lib/supabase/server'
import { LEGAL_DISCLAIMER, LIMITS_STATUS, REGION_CODES, regionName, type LegalRegion } from '@/lib/legal'
import {
  analyzeFormula,
  catalogKeys,
  CATALOG_FN_VI,
  EU_SCOPE_VI,
  type CatalogEntry,
  type CatalogGuide,
  type EuEval,
  type EuRule,
  fmtPct,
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
const LIMIT_STATUS: Record<RegionLimit['status'], { cls: 'pass' | 'warn' | 'fail'; text: string }> = {
  ok: { cls: 'pass', text: 'Đạt' },
  exceeds: { cls: 'fail', text: 'Vượt' },
  not_listed: { cls: 'fail', text: 'Không có trong danh mục' },
  unverified: { cls: 'warn', text: 'Cần đối chiếu' },
  no_limit: { cls: 'pass', text: 'Không giới hạn' },
}
const CHECK_CLS = { ok: 'pass', warn: 'warn', fail: 'fail', info: 'info' } as const

type SP = { f?: string; pt?: string; kv?: string | string[]; ph?: string; recipe?: string }

export default async function LegalPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const { data } = await supabase.from('legal_regions').select('*').order('position')
  const regions = (data ?? []) as LegalRegion[]

  // Mỗi lần phân tích chỉ một khu vực
  const picked = [sp.kv ?? []].flat().filter((c) => REGION_CODES.includes(c)).slice(0, 1)
  const kv = picked.length ? picked : ['VN']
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
      const tr = ((r.target_regions as string[] | null) ?? []).filter((c) => REGION_CODES.includes(c))
      if (!picked.length && tr.length) kv.splice(0, kv.length, tr[0])
    }
  }

  let result: AnalysisResult | null = null
  let inciById = new Map<string, string>()
  let regionsPicked: LegalRegion[] = []
  if (isPremium && text.trim()) {
    const lines = parseFormula(text)
    const [ings, lims, guides, effects, cov, cat, euLinks, catGuides] = await Promise.all([
      supabase
        .from('ingredients')
        .select('id, name_vi, name_en, inci_name, is_blend, functions, phase_hint, typical_use_min, typical_use_max, allergens')
        .eq('status', 'approved'),
      supabase.from('regulatory_limits').select('ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, note'),
      supabase.from('ingredient_guides').select('*'),
      supabase.from('ingredient_effect_ranges').select('*'),
      supabase.from('preservative_coverage').select('*'),
      supabase
        .from('inci_catalog')
        .select('inci_key, inci_name, cas, functions, eu_annex_refs, is_fragrance_allergen, popularity_rank')
        .in('inci_key', catalogKeys(lines)),
      supabase.from('inci_catalog_eu_links').select('inci_key, annex, ref').in('inci_key', catalogKeys(lines)),
      supabase.from('inci_catalog_guides').select('*').in('inci_key', catalogKeys(lines)),
    ])
    const [links, catRows] = [euLinks.data ?? [], (cat.data ?? []) as CatalogEntry[]]
    const refs = [...new Set(links.map((l) => l.ref))]
    const entries = refs.length
      ? (((await supabase.from('inci_eu_annex_entries').select('*').in('ref', refs)).data ?? []) as EuRule[])
      : []
    const catalog = catRows.map((c) => ({
      ...c,
      eu: links
        .filter((l) => l.inci_key === c.inci_key)
        .flatMap((l) => entries.filter((e) => e.annex === l.annex && e.ref === l.ref))
        .map((e) => ({ ...e, max_pct: e.max_pct === null ? null : Number(e.max_pct) })),
    }))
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
      catalog,
      catalogGuides: (catGuides.data ?? []) as CatalogGuide[],
    })
  }
  const nameOf = (id: string) => inciById.get(id) ?? id.replace(/^ing_/, '').replace(/_/g, ' ')

  return (
    <>
      <header className="page-head premium-head">
      <span className="chip ai doc-eyebrow"><Icon name="gavel" /> Premium</span>
      <h1>Pháp lý và chức năng</h1>
      <p className="lead">
        Nhập hoặc tải công thức theo tên INCI, chọn một khu vực bán cho mỗi lần phân tích. OpenCosmetic đối chiếu từng thành phần với <strong>nồng độ tối đa</strong> theo
        quy định của khu vực, gợi ý <strong>khoảng dùng tối ưu</strong> cho từng tác dụng, khoảng pH hiệu quả, chất nên kết hợp và thời hạn bảo
        vệ của hệ bảo quản.
      </p>
      <div className="chips"><a className="chip big" href="#khu-vuc"><Icon name="explore" /> Tóm tắt theo khu vực</a>{result && <a className="chip big active" href="#ket-qua"><Icon name="monitoring" /> Kết quả phân tích</a>}</div>
      </header>
      <p className="notice small legal-disclaimer"><Icon name="warning" /> <span>{LEGAL_DISCLAIMER}</span></p>

      {!isPremium ? (
        <div className="card paywall">
          <strong>Công cụ Pháp lý và chức năng dành cho thành viên premium.</strong>
          <p className="small">
            Phân tích công thức theo INCI cho Việt Nam, ASEAN, EU, Hoa Kỳ, Trung Quốc và Hàn Quốc: giới hạn nồng độ, khoảng tối ưu theo tác dụng,
            khoảng pH, chất kết hợp tốt và hiệu lực bảo quản. Bạn vẫn xem được tóm tắt khu vực bên dưới.
          </p>
          {user ? <Link className="btn pill" href="/premium#goi">Đăng ký premium</Link> : <Link className="btn pill" href="/login?next=/legal">Đăng nhập</Link>}
        </div>
      ) : (
        <form method="get" action="/legal#ket-qua" className="card post-form analyze-form">
          {fromRecipe && (
            <p className="small from-recipe"><Icon name="science" />
              Đã điền từ công thức <Link href={`/recipes/${fromRecipe.slug}`}>{fromRecipe.title_vi}</Link>. Bạn có thể sửa trước khi phân tích.
            </p>
          )}
          <FormulaInput key={text} defaultValue={text} maxLength={MAX_TEXT} />
          <fieldset className="plain-fieldset">
            <legend>Khu vực (chọn một)</legend>
            <div className="check-chips">
              {REGION_CODES.map((c) => (
                <label key={c} className="check-chip"><input type="radio" name="kv" value={c} defaultChecked={kv[0] === c} /><span>{regionName(c)}</span></label>
              ))}
            </div>
          </fieldset>
          <div className="form-row">
            <label className="field"><span>Loại sản phẩm</span>
              <select name="pt" defaultValue={productType}>
                <option value="leave_on">Lưu trên da (kem, serum, toner…)</option>
                <option value="rinse_off">Rửa trôi (sữa rửa mặt, dầu gội…)</option>
              </select>
            </label>
            <label className="field"><span>pH dự kiến (không bắt buộc)</span>
              <input name="ph" inputMode="decimal" defaultValue={phRaw} placeholder="ví dụ 5,5" />
            </label>
          </div>
          <div className="form-foot"><button className="btn pill" type="submit"><Icon name="search" /> Phân tích</button></div>
        </form>
      )}

      {result && (
        <section id="ket-qua" className="analyze-result">
          <div className="section-head"><h2>Kết quả phân tích</h2><span className="count-pill">{result.items.length + result.catalog.length}/{result.items.length + result.catalog.length + result.unknown.length} nhận diện</span></div>
          <div className="chips analyze-meta">
            {regionsPicked.map((g) => <span key={g.code} className="chip mint"><Icon name="explore" /> {g.name_vi}</span>)}
            <span className="chip">{productType === 'rinse_off' ? 'Sản phẩm rửa trôi' : 'Sản phẩm lưu trên da'}</span>
            {ph !== null && <span className="chip">pH {String(ph).replace('.', ',')}</span>}
          </div>

          {result.hazards.length > 0 && (
            <>
              <h3 id="chat-cam" className="analyze-h3">Chất cấm và phối hợp tạo chất cấm</h3>
              <Hazards hazards={result.hazards} />
            </>
          )}
          {result.hazards.some((h) => h.level === 'fail') && <HazardRules heading="h3" />}

          <ul className="analyze-checks card">
            {result.checks.map((c, i) => (
              <li key={i}><span className={`verdict ${CHECK_CLS[c.level]}`}>{c.level === 'ok' ? 'Đạt' : c.level === 'fail' ? 'Cần sửa' : c.level === 'warn' ? 'Lưu ý' : 'Thông tin'}</span> {c.text}</li>
            ))}
          </ul>
          {result.phWindow && (
            <p className="status-card on ph-window"><Icon name="science" /><span><strong>Khoảng pH đề xuất cho cả công thức:</strong> {String(result.phWindow.min).replace('.', ',')}–{String(result.phWindow.max).replace('.', ',')} (giao của khoảng hiệu quả các thành phần có dữ liệu).</span></p>
          )}


          <h3 className="analyze-h3">Giới hạn tối đa tại {regionsPicked[0]?.name_vi ?? regionName(kv[0])}</h3>
          <div className="table-wrap data-table">
            <table className="small analyze-limits">
              <thead>
                <tr>
                  <th>Thành phần</th>
                  <th className="num">Trong công thức</th>
                  <th className="num">Khoảng đề xuất</th>
                  {regionsPicked.map((g) => <th key={g.code}>Quy định {g.name_vi}</th>)}
                </tr>
              </thead>
              <tbody>
                {result.items.map((it) => (
                  <tr key={it.ing.id}>
                    <td><strong>{it.ing.inci_name}</strong><div className="muted">{it.ing.name_vi}</div></td>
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
            “Khoảng đề xuất” là khoảng dùng phổ biến trong thư viện, đã cắt theo giới hạn của khu vực bạn chọn. Ô “Không giới hạn
            riêng” nghĩa là dữ liệu OpenCosmetic không có giới hạn nồng độ cho thành phần đó tại khu vực ấy.
          </p>

          <h3 className="analyze-h3">Khoảng tối ưu và cách dùng</h3>
          {result.items.filter((it) => it.guide || it.effects.length || it.coverage || it.labelAllergens.length).length === 0 && (
            <p className="small muted">Chưa có dữ liệu hướng dẫn cho các thành phần này.</p>
          )}
          <div className="analyze-guides">
            {result.items
              .filter((it) => it.guide || it.effects.length || it.coverage || it.labelAllergens.length)
              .map((it) => (
                <section key={it.ing.id} className="card analyze-guide">
                  <h4>
                    {it.ing.inci_name} <span className="count-pill">{fmtPct(it.pct)}</span>
                  </h4>
                  {it.guide && <p className="small muted guide-role">{it.guide.role_vi}</p>}

                  {it.effects.length > 0 && (
                    <table className="small guide-effects">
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
                      {it.pairsPresent.map((p) => <span key={p} className="verdict pass">{nameOf(p)} (đã có)</span>)}
                      {it.pairsMissing.map((p) => <span key={p} className="verdict warn">{nameOf(p)} (chưa có)</span>)}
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
                    <p className="muted small guide-src">
                      Nguồn:{' '}
                      {it.guide.source_urls.map((u, i) => (
                        <span key={u}>{i > 0 && ' · '}<a href={u} target="_blank" rel="noopener noreferrer">{hostOf(u)}</a></span>
                      ))}
                    </p>
                  )}
                </section>
              ))}
          </div>

          {result.catalog.length > 0 && (
            <>
              <h3 className="analyze-h3">Nhận diện qua danh mục INCI</h3>
              <p className="muted small">
                Các thành phần dưới đây chưa có trong thư viện biên tập nên chưa có giới hạn riêng theo khu vực. Chức năng và
                quy định EU theo các Phụ lục II–VI trên CosIng (Ủy ban châu Âu, cập nhật 13/10/2026), giữ nguyên tiếng Anh ở phần dạng
                sản phẩm và điều kiện; khu vực khác EU hãy đối chiếu văn bản gốc.
              </p>
              <div className="table-wrap data-table">
                <table className="small analyze-catalog">
                  <thead>
                    <tr>
                      <th>INCI</th>
                      <th>%</th>
                      <th>Chức năng</th>
                      <th>Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.catalog.map((c) => (
                      <tr key={c.entry.inci_key + c.line.raw}>
                        <td>
                          <strong>{c.entry.inci_name}</strong>
                          {c.entry.cas && <div className="muted">CAS {c.entry.cas}</div>}
                        </td>
                        <td>{fmtPct(c.line.pct)}</td>
                        <td>{c.entry.functions.map((f) => CATALOG_FN_VI[f] ?? f).join(', ') || '–'}</td>
                        <td>
                          {groupEu(c.eu).map((g) => (
                            <div key={g.id} className="eu-group">
                              <strong>Phụ lục {g.id}</strong>
                              {g.items[0].rule.annex === 'II' ? (
                                <div>
                                  <span className={`verdict ${EU_CLS.prohibited}`}>{EU_LABEL.prohibited}</span> {g.items[0].rule.substance}
                                </div>
                              ) : (
                                g.items.map((x) => (
                                  <div key={x.rule.part}>
                                    <span className={`verdict ${EU_CLS[x.status]}`}>{EU_LABEL[x.status]}</span>{' '}
                                    {x.rule.part && `(${x.rule.part}) `}
                                    {x.rule.scope === 'specific' || x.rule.scope === 'other' ? (x.rule.product_types ?? EU_SCOPE_VI[x.rule.scope]) : EU_SCOPE_VI[x.rule.scope]}
                                    {x.rule.max_pct !== null ? <>: tối đa {fmtPct(x.rule.max_pct)}{x.rule.basis === 'as_acid' && ' (tính theo axit)'}</> : x.rule.max_text ? <>: {x.rule.max_text}</> : null}
                                    {x.status === 'purpose' && ' · chỉ áp khi dùng làm chất bảo quản'}
                                  </div>
                                ))
                              )}
                              {g.note && <div className="muted">{g.note}</div>}
                            </div>
                          ))}
                          {c.entry.is_fragrance_allergen && (
                            <div>{c.allergenLabel ? 'Dị ứng hương liệu: phải ghi tên trên nhãn tại EU' : 'Dị ứng hương liệu: dưới ngưỡng ghi nhãn EU'}</div>
                          )}
                          {c.eu.length === 0 && !c.entry.is_fragrance_allergen && <span className="muted">Không thuộc Phụ lục II–VI của EU</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted small">
                Nguồn: CosIng qua{' '}
                <a href="https://github.com/openfoodfacts/openfoodfacts-server" target="_blank" rel="noopener noreferrer">Open Food Facts</a>; xếp
                hạng phổ biến theo <a href="https://world.openbeautyfacts.org" target="_blank" rel="noopener noreferrer">Open Beauty Facts</a> (ODbL).
              </p>
              {result.catalog.some((c) => c.usage) && (
                <>
                  <h3 className="analyze-h3">Khoảng dùng và cách dùng (danh mục)</h3>
                  <div className="analyze-guides">
                    {result.catalog
                      .filter((c) => c.usage)
                      .map((c) => {
                        const u = c.usage!
                        return (
                          <section key={c.entry.inci_key + c.line.raw} className="card analyze-guide">
                            <h4>
                              {c.entry.inci_name} <span className="count-pill">{fmtPct(c.line.pct)}</span>
                            </h4>
                            <p className="small guide-role">
                              {u.role}
                              {u.source === 'function' && <span className="muted"> · hướng dẫn chung theo nhóm chức năng</span>}
                            </p>
                            <p className="small">
                              <strong>Khoảng dùng phổ biến:</strong> {fmtPct(u.min)} – {fmtPct(u.max)}
                              {u.cappedBy && <span className="muted"> (đã cắt theo mức tối đa EU, {u.cappedBy})</span>}{' '}
                              {u.status && (
                                <span className={`verdict ${u.status === 'in' ? 'pass' : 'warn'}`}>
                                  {u.status === 'in' ? 'Trong khoảng' : u.status === 'below' ? 'Dưới khoảng' : 'Trên khoảng'}
                                </span>
                              )}
                              {u.useNote && <> · {u.useNote}</>}
                            </p>
                            {u.ph && (
                              <p className="small">
                                <strong>pH hiệu quả:</strong> {String(u.ph.min).replace('.', ',')}–{String(u.ph.max).replace('.', ',')}
                                {u.phOk === false && <> <span className="verdict warn">pH công thức ngoài khoảng</span></>}
                              </p>
                            )}
                            {u.phase && <p className="small"><strong>Thêm vào:</strong> {u.phase}</p>}
                            {u.avoid && <p className="small"><strong>Cần tránh:</strong> {u.avoid}</p>}
                            {u.notes && <p className="small">{u.notes}</p>}
                          </section>
                        )
                      })}
                  </div>
                  <p className="muted small">
                    Khoảng dùng là mức thường gặp trong công thức và tài liệu nhà cung cấp, đã đối chiếu mức tối đa EU; luôn kiểm tra tài liệu kỹ
                    thuật (TDS) của nguyên liệu bạn mua, nhất là với chiết xuất và nguyên liệu pha sẵn.
                  </p>
                </>
              )}
            </>
          )}

          {result.unknown.length > 0 && (
            <>
              <h3 className="analyze-h3">Chưa có trong thư viện</h3>
              <p className="card tonal small unknown-list">
                {result.unknown.map((u) => u.name).join(', ')}. Các thành phần này chưa được đánh giá; hãy kiểm tra chính tả INCI hoặc đối chiếu văn bản gốc.
              </p>
            </>
          )}
        </section>
      )}


      <div className="section-head legal-regions-head" id="khu-vuc"><h2>Tóm tắt pháp lý theo khu vực</h2></div>
      <nav className="chips region-tabs" aria-label="Chọn khu vực">
        {regions.map((g) => {
          const q = new URLSearchParams()
          if (text.trim() && !fromRecipe) q.set('f', text)
          if (sp.recipe) q.set('recipe', sp.recipe)
          q.set('kv', g.code)
          if (sp.pt) q.set('pt', productType)
          if (phRaw) q.set('ph', phRaw)
          return g.code === kv[0] ? (
            <span key={g.code} className="chip big active" aria-current="true">{g.name_vi}</span>
          ) : (
            <Link key={g.code} className="chip big" href={`/legal?${q.toString()}#khu-vuc`}>{g.name_vi}</Link>
          )
        })}
      </nav>
      <div className="legal-regions">
        {regions.filter((g) => g.code === kv[0]).map((g) => (
          <section key={g.code} id={g.code.toLowerCase()} className="card legal-region">
            <header className="legal-region-head">
              <h3>{g.name_vi}</h3>
              <p className="muted small">{g.framework_vi}</p>
              <span className={`chip ${g.limits_status === 'verified' ? 'mint' : ''}`}><Icon name="verified" /> {LIMITS_STATUS[g.limits_status]}</span>
            </header>
            {isPremium ? (
              <>
                <dl className="legal-facts">
                  <div><dt><Icon name="gavel" /> Cơ quan quản lý</dt><dd>{g.authority_vi}</dd></div>
                  <div><dt><Icon name="storefront" /> Đưa sản phẩm ra thị trường</dt><dd>{g.market_entry_vi}</dd></div>
                  <div><dt><Icon name="edit" /> Ghi nhãn</dt><dd>{g.labeling_vi}</dd></div>
                  <div><dt><Icon name="science" /> Thành phần</dt><dd>{g.ingredient_rules_vi}</dd></div>
                </dl>
                {g.limits_note_vi && <p className="small legal-limits-note"><strong>Dữ liệu giới hạn trên OpenCosmetic:</strong> {g.limits_note_vi}</p>}
                <p className="muted small guide-src">
                  Nguồn:{' '}
                  {g.source_urls.map((u, i) => (
                    <span key={u}>{i > 0 && ' · '}<a href={u} target="_blank" rel="noopener noreferrer">{hostOf(u)}</a></span>
                  ))}
                  {' · '}rà soát ngày {new Date(g.reviewed_on).toLocaleDateString('vi-VN')}
                </p>
              </>
            ) : (
              <p className="muted small guide-src">Thủ tục, ghi nhãn, quy tắc thành phần và nguồn văn bản: dành cho thành viên premium.</p>
            )}
          </section>
        ))}
      </div>
    </>
  )
}

const EU_LABEL: Record<EuEval['status'], string> = { ok: 'Đạt', exceeds: 'Vượt', not_allowed: 'Không được phép', info: 'Điều kiện', purpose: 'Bảo quản', prohibited: 'Cấm' }
const EU_CLS: Record<EuEval['status'], string> = { ok: 'pass', exceeds: 'fail', not_allowed: 'fail', info: 'info', purpose: 'info', prohibited: 'warn' }

/** Gộp các nhánh (a), (b)… của cùng một mục phụ lục; điều kiện chung chỉ hiện một lần. */
function groupEu(evals: EuEval[]) {
  const groups: { id: string; items: EuEval[]; note: string | null }[] = []
  for (const x of evals) {
    const id = `${x.rule.annex}/${x.rule.ref}`
    let g = groups.find((y) => y.id === id)
    if (!g) groups.push((g = { id, items: [], note: null }))
    g.items.push(x)
  }
  for (const g of groups) {
    // Điều kiện ghi nhãn chất dị ứng đã có dòng riêng; còn lại lấy các đoạn khác nhau, mỗi đoạn một lần
    const notes = [...new Set(g.items.filter((x) => !x.rule.labelling_allergen && x.rule.other_text).map((x) => x.rule.other_text!.trim()))]
    const text = notes.join(' ')
    g.note = text ? (text.length > 400 ? text.slice(0, 400) + '…' : text) : null
  }
  return groups
}

function hostOf(u: string) {
  try {
    return new URL(u).hostname
  } catch {
    return u
  }
}
