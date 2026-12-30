import Empty from '@/components/Empty'
import Link from '@/components/Link'
import Hazards from '@/components/Hazards'
import HazardRules from '@/components/HazardRules'
import Icon from '@/components/Icon'
import type { LegalRegion } from '@/lib/legal'
import { CATALOG_FN_VI, EU_SCOPE_VI, fmtPct, type AnalysisResult, type EuEval, type RegionLimit } from '@/lib/analyze'

const LIMIT_STATUS: Record<RegionLimit['status'], { cls: 'pass' | 'warn' | 'fail'; text: string }> = {
  ok: { cls: 'pass', text: 'Đạt' },
  exceeds: { cls: 'fail', text: 'Vượt' },
  not_listed: { cls: 'fail', text: 'Không có trong danh mục' },
  unverified: { cls: 'warn', text: 'Cần đối chiếu' },
  no_limit: { cls: 'pass', text: 'Không giới hạn' },
}
const CHECK_CLS = { ok: 'pass', warn: 'warn', fail: 'fail', info: 'info' } as const

/**
 * Kết quả phân tích an toàn và pháp lý của một danh sách INCI (dùng ở /giai-ma-nhan).
 * full = gói Pro: thêm giới hạn theo khu vực, khoảng tối ưu, cách dùng, phụ lục EU từng chất.
 * Gói Miễn phí: chất cấm, phối hợp tạo chất cấm và các kiểm tra chung.
 */
export default function AnalysisView({
  result, regionsPicked, regionLabel, productType, ph, inciById, full, heading = 'Kết quả phân tích',
}: {
  result: AnalysisResult
  regionsPicked: LegalRegion[]
  regionLabel: string
  productType: 'leave_on' | 'rinse_off'
  ph: number | null
  inciById: Record<string, string>
  full: boolean
  heading?: string
}) {
  const nameOf = (id: string) => inciById[id] ?? id.replace(/^ing_/, '').replace(/_/g, ' ')
  return (
    <section className="analyze-result">
      <div className="section-head"><h2>{heading}</h2><span className="count-pill">{result.items.length + result.catalog.length}/{result.items.length + result.catalog.length + result.unknown.length} nhận diện</span></div>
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
        <p className="status-card on ph-range"><Icon name="science" /><span><strong>Khoảng pH đề xuất cho cả công thức:</strong> {String(result.phWindow.min).replace('.', ',')}–{String(result.phWindow.max).replace('.', ',')} (giao của khoảng hiệu quả các thành phần có dữ liệu).</span></p>
      )}


      {full ? (
        <>
      <h3 className="analyze-h3">Giới hạn tối đa tại {regionsPicked[0]?.name_vi ?? regionLabel}</h3>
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
                <td><Link className="ing-name-link" href={`/ingredients/${it.ing.id}`}><strong>{it.ing.inci_name}</strong></Link><div className="muted">{it.ing.name_vi}</div></td>
                <td className="num">
                  {fmtPct(it.pct)}
                  {it.typical === 'above' && <div className="verdict warn">Trên mức thường dùng</div>}
                  {it.typical === 'below' && <div className="verdict warn">Dưới mức thường dùng</div>}
                </td>
                <td className="num">{it.suggested ? `${fmtPct(it.suggested.min)}–${fmtPct(it.suggested.max)}` : '–'}</td>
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

      <h3 id="khoang-toi-uu" className="analyze-h3">Khoảng tối ưu và cách dùng</h3>
      {result.items.filter((it) => it.guide || it.effects.length || it.coverage || it.labelAllergens.length).length === 0 && (
        <p className="small muted">Chưa có dữ liệu hướng dẫn cho các thành phần này.</p>
      )}
      <div className="analyze-guides">
        {result.items
          .filter((it) => it.guide || it.effects.length || it.coverage || it.labelAllergens.length)
          .map((it) => (
            <section key={it.ing.id} className="card analyze-guide">
              <h4>
                <Link className="ing-name-link" href={`/ingredients/${it.ing.id}`}>{it.ing.inci_name}</Link> <span className="count-pill">{fmtPct(it.pct)}</span>
              </h4>
              {it.guide && <p className="small muted guide-role">{it.guide.role_vi}</p>}

              {it.effects.length > 0 && (
                <>
                  <p className="small range-title"><strong>Khoảng tối ưu theo tác dụng</strong></p>
                  <ul className="range-list small">
                    {it.effects.map((e, i) => (
                      <li key={i}>
                        <div>{e.effect_vi}{e.note_vi && <div className="muted">{e.note_vi}</div>}</div>
                        <div className="range-value">
                          <strong>{Number(e.min_pct) === Number(e.max_pct) ? fmtPct(e.min_pct) : `${fmtPct(e.min_pct)}–${fmtPct(e.max_pct)}`}</strong>
                          {e.inRange !== null && <span className={`verdict ${e.inRange ? 'pass' : 'warn'}`}>{e.inRange ? 'Trong khoảng' : 'Ngoài khoảng'}</span>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {it.guide && (it.guide.ph_min !== null || it.guide.ph_max !== null) && (
                <p className="small">
                  <strong>pH hiệu quả:</strong> {`${it.guide.ph_min ?? 0}–${it.guide.ph_max ?? 14}`.replaceAll('.', ',')}{' '}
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
            quy định EU theo các Phụ lục II–VI trên CosIng (Uỷ ban châu Âu, cập nhật 13/10/2026), giữ nguyên tiếng Anh ở phần dạng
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
                      <Link className="ing-name-link" href={`/giai-ma-nhan/inci/${c.entry.inci_key}`}><strong>{c.entry.inci_name}</strong></Link>
                      {c.entry.cas && <div className="muted">CAS {c.entry.cas}</div>}
                    </td>
                    <td>{fmtPct(c.line.pct)}</td>
                    <td>{c.entry.functions.map((f) => CATALOG_FN_VI[f] ?? f).join(', ') || <Empty />}</td>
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
                          <Link className="ing-name-link" href={`/giai-ma-nhan/inci/${c.entry.inci_key}`}>{c.entry.inci_name}</Link> <span className="count-pill">{fmtPct(c.line.pct)}</span>
                        </h4>
                        <p className="small guide-role">
                          {u.role}
                          {u.source === 'function' && <span className="muted"> · hướng dẫn chung theo nhóm chức năng</span>}
                        </p>
                        <p className="small">
                          <strong>Khoảng dùng phổ biến:</strong> {fmtPct(u.min)}–{fmtPct(u.max)}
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

        </>
      ) : (
      <div id="khoang-toi-uu" className="card paywall">
        <strong>Giới hạn theo khu vực, khoảng tối ưu và cách dùng từng chất dành cho gói Pro.</strong>
        <p className="small">
          Gói Pro đối chiếu từng thành phần với nồng độ tối đa tại Việt Nam, ASEAN, EU, Hoa Kỳ, Trung Quốc, Hàn Quốc; gợi ý khoảng dùng
          tối ưu theo tác dụng, pH hiệu quả, chất nên kết hợp và phụ lục EU của từng chất trong danh mục INCI.
        </p>
        <Link className="btn" href="/nang-cap#goi" data-pro="legal" aria-haspopup="dialog">Nâng cấp Pro</Link>
      </div>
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

export function hostOf(u: string) {
  try {
    return new URL(u).hostname
  } catch {
    return u
  }
}
