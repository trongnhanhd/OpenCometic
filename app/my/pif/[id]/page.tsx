import Link from 'next/link'
import DevFlow from '@/components/DevFlow'
import { notFound, redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import { PifChecklist, PifProgress } from '@/components/pif/Readiness'
import { getViewer } from '@/lib/supabase/server'
import { HEAVY_METALS, MICRO_TAMC, PATHOGENS, STABILITY_REQUIRED_BELOW, TEST_KIND_VI, progress, restricted } from '@/lib/pif'
import { DOSSIER_SELECT, loadReadiness, normSnapshot, type DossierRow, type TestRow } from '@/lib/pif-load'
import { signPif } from '@/lib/pif-files'
import { fnLabel } from '@/lib/ingredients'
import {
  addTest, deleteDossier, deleteTest, linkStability, saveAdmin, saveAssessor, saveClaims, saveMaterial, setStatus, uploadFile,
} from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Hồ sơ sản phẩm (PIF)', robots: { index: false } }

const STATUS = { draft: { cls: 'info', text: 'Bản nháp' }, ready: { cls: 'pass', text: 'Sẵn sàng' }, archived: { cls: 'warn', text: 'Lưu trữ' } } as const
const vn = (x: number) => (Math.round(x * 1000) / 1000).toLocaleString('vi-VN')
const vnDate = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })

function FileSlot({ id, target, label: text, path, url, need, canEdit }: { id: string; target: string; label: string; path: string | null; url?: string; need: boolean; canEdit: boolean }) {
  return (
    <div className="pif-upload">
      <span className={`pif-file ${path ? 'has' : need ? 'need' : ''}`}>{path ? '✓' : '○'} {text}</span>
      {path && url && <a className="small" href={url} target="_blank" rel="noreferrer">Xem</a>}
      {canEdit && (
        <form action={uploadFile} className="pif-upload">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="target" value={target} />
          <input type="file" name="file" accept="application/pdf,image/jpeg,image/png" required aria-label={`Tệp ${text}`} />
          <button className="btn small secondary" type="submit">{path ? 'Thay' : 'Tải lên'}</button>
        </form>
      )}
    </div>
  )
}

function testSummary(t: TestRow) {
  const r = t.results
  if (t.kind === 'heavy_metal') return HEAVY_METALS.map((m) => `${m.key.toUpperCase()} ${typeof r[m.key] === 'number' ? vn(r[m.key] as number) : '—'}`).join(' · ') + ' mg/kg'
  if (t.kind === 'micro') return [`${typeof r.tamc === 'number' ? vn(r.tamc) : '—'} cfu/g`, ...PATHOGENS.map((p) => `${p.key.toUpperCase()} ${r[p.key] === false ? 'không có' : r[p.key] === true ? 'CÓ' : '—'}`)].join(' · ')
  if (t.kind === 'ph') return typeof r.ph === 'number' ? `pH ${vn(r.ph)}` : '—'
  if (t.kind === 'challenge') return r.criteria_a === true ? 'Đạt tiêu chí A' : r.criteria_a === false ? 'Chưa đạt tiêu chí A' : '—'
  return t.report_path ? 'Có báo cáo' : '—'
}

export default async function PifPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, user, isPremium } = await getViewer()
  if (!user) redirect(`/login?next=/my/pif/${id}`)
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const { data } = await supabase.from('pif_dossiers').select(DOSSIER_SELECT).eq('id', id).maybeSingle()
  if (!data) notFound()
  const d = data as unknown as DossierRow
  const snap = normSnapshot(d.snapshot)
  const r = snap.recipe
  const { rules, limits, claimHits, materials, tests, home } = await loadReadiness(supabase, snap, d)
  const p = progress(rules)
  const canEdit = isPremium
  const rs = restricted(snap, limits)

  const [{ data: makes }, { data: feedback }, signed] = await Promise.all([
    d.recipe_id
      ? supabase.from('recipe_makes').select('id, made_on, batch_g, stability_plans(id)').eq('recipe_id', d.recipe_id).eq('user_id', user.id).order('made_on', { ascending: false }).limit(20)
      : Promise.resolve({ data: [] }),
    d.recipe_id ? supabase.rpc('recipe_skin_feedback_summary', { p_recipe_id: d.recipe_id }) : Promise.resolve({ data: [] }),
    signPif(supabase, [d.gmp_path, d.safety_report_path, d.assessor_cv_path, d.efficacy_path, ...materials.flatMap((m) => [m.coa_path, m.sds_path, m.ifra_path, m.spec_path]), ...tests.map((t) => t.report_path)]),
  ])
  const makeList = ((makes ?? []) as { id: number; made_on: string; batch_g: number | null; stability_plans: { id: number }[] | { id: number } | null }[])
    .filter((m) => (Array.isArray(m.stability_plans) ? m.stability_plans.length > 0 : !!m.stability_plans))
  // Truy nguồn nguyên liệu: lấy nguồn đã ghi ở mẻ thử ổn định (hoặc mẻ gần nhất) để điền sẵn thẻ II
  const traceMake = home?.makeId
    ? (makes ?? []).find((m) => m.id === home.makeId) ?? { id: home.makeId, made_on: null }
    : (makes ?? [])[0] ?? null
  const { data: traceData } = traceMake
    ? await supabase.from('make_ingredient_sources').select('ingredient_id, lot_note, source:my_ingredient_sources(name, kind), supplier:suppliers(name)').eq('make_id', traceMake.id)
    : { data: [] }
  type Trace = { ingredient_id: string; lot_note: string | null; source: { name: string; kind: string } | null; supplier: { name: string } | null }
  const traceBy = new Map(((traceData ?? []) as unknown as Trace[]).map((t) => [t.ingredient_id, t]))
  const traceSupplier = (t: Trace | undefined) => (t?.supplier?.name ?? (t?.source ? `Tự làm: ${t.source.name}` : ''))
  const homemade = [...traceBy.values()].filter((t) => t.source && t.source.kind !== 'bought')
  const savedMat = new Set(materials.filter((m) => m.supplier_name || m.lot_no).map((m) => m.ingredient_id))
  const prefilled = [...new Set(snap.items.map((i) => i.ingredient_id))].filter((id) => !savedMat.has(id) && traceBy.has(id)).length
  const fb = ((feedback ?? []) as { skin_type: string; good: number; neutral: number; bad: number }[])
  const fbTotal = fb.reduce((s, x) => s + x.good + x.neutral + x.bad, 0)
  const fbBad = fb.reduce((s, x) => s + x.bad, 0)
  const matById = new Map(materials.map((m) => [m.ingredient_id, m]))
  const items = [...new Map(snap.items.map((i) => [i.ingredient_id, i])).values()]
  const shelf = d.shelf_life_months ?? r.shelf_life_months
  const today = new Date().toISOString().slice(0, 10)

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><Link href="/my/pif">Hồ sơ sản phẩm (PIF)</Link><span aria-hidden="true">/</span><span>{d.product_name || r.title_vi}</span>
      </nav>
      <DevFlow current={5} slug={r.slug} />
      <header className="page-head">
        <h1>{d.product_name || r.title_vi} <span className={`verdict ${STATUS[d.status].cls}`}>{STATUS[d.status].text}</span></h1>
        <p className="lead">
          Chụp từ <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link> phiên bản {d.recipe_version} ngày {vnDate(d.created_at)}
          {r.license === 'CC-BY-SA-4.0' && r.author_name ? <> · tác giả {r.author_name}, giấy phép CC BY-SA 4.0</> : null}
        </p>
        <div className="chips">
          <Link className="chip" href={`/lab?recipe=${r.slug}`}><Icon name="tune" /> Phòng pha chế</Link>
          <Link className="chip" href={home ? `/my/batches/${home.makeId}` : '/my/batches'}><Icon name="inventory_2" /> Mẻ và thử ổn định</Link>
          <Link className="chip" href={`/recipes/${r.slug}/mua`}><Icon name="shopping_cart" /> Nơi mua nguyên liệu</Link>
          <Link className="chip" href={`/recipes/${r.slug}/label`}><Icon name="edit" /> Nhãn</Link>
          {p.printable ? (
            <Link className="chip" href={`/my/pif/${d.id}/print`}><Icon name="verified" /> Bản in</Link>
          ) : (
            <span className="chip" aria-disabled="true" title="Còn lời của thuốc trên nhãn"><Icon name="lock" /> Bản in bị khoá</span>
          )}
        </div>
      </header>
      <Flash />
      {!canEdit && <p className="status-card"><Icon name="lock" /><span>Gói Pro đã hết hạn: hồ sơ chỉ xem. <Link href="/nang-cap#goi">Gia hạn Pro</Link> để sửa và tải tệp.</span></p>}

      <section className="card pif-card" id="san-sang">
        <h2>Kiểm tra mức sẵn sàng</h2>
        <PifProgress rules={rules} />
        <PifChecklist rules={rules} />
        {canEdit && (
          <div className="row">
            {d.status !== 'ready' && (
              <form action={setStatus}>
                <input type="hidden" name="id" value={d.id} />
                <input type="hidden" name="status" value="ready" />
                <button className="btn pill" type="submit" disabled={!p.ready}><Icon name="check_circle" /> Đánh dấu sẵn sàng</button>
              </form>
            )}
            {d.status !== 'draft' && (
              <form action={setStatus}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="status" value="draft" />
                <button className="btn secondary small pill" type="submit">Về bản nháp</button></form>
            )}
            {d.status !== 'archived' && (
              <form action={setStatus}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="status" value="archived" />
                <button className="btn secondary small pill" type="submit">Lưu trữ</button></form>
            )}
            {!p.ready && <span className="small muted">Hồ sơ chỉ sẵn sàng khi mọi mục đạt, gồm báo cáo đánh giá an toàn đã ký.</span>}
          </div>
        )}
      </section>

      {/* Thẻ I */}
      <section className="card pif-card" id="the-1">
        <h2>I. Hành chính và tóm tắt sản phẩm</h2>
        <form action={saveAdmin} className="stack">
          <input type="hidden" name="id" value={d.id} />
          <fieldset disabled={!canEdit} className="pif-grid">
            <label className="field"><span>Nhãn hàng</span><input name="brand" defaultValue={d.brand ?? ''} maxLength={120} /></label>
            <label className="field"><span>Tên sản phẩm</span><input name="product_name" defaultValue={d.product_name ?? ''} maxLength={200} /></label>
            <label className="field"><span>Khối lượng tịnh</span><input name="net_content" defaultValue={d.net_content ?? ''} maxLength={60} placeholder="50 g" /></label>
            <label className="field"><span>Hạn dùng (tháng)</span><input name="shelf_life_months" type="number" min={1} max={60} defaultValue={shelf ?? ''} /></label>
            <label className="field"><span>Quy ước số lô</span><input name="batch_code_rule" defaultValue={d.batch_code_rule ?? ''} maxLength={300} placeholder="NămThángNgày + số mẻ, ví dụ 261215-01" /></label>
            <label className="field"><span>Số tiếp nhận Phiếu công bố</span><input name="notification_no" defaultValue={d.notification_no ?? ''} maxLength={60} placeholder="Điền sau khi được cấp" /></label>
            <label className="field"><span>Tổ chức chịu trách nhiệm</span><input name="resp_name" defaultValue={d.responsible?.name ?? ''} maxLength={200} /></label>
            <label className="field"><span>Địa chỉ tổ chức</span><input name="resp_address" defaultValue={d.responsible?.address ?? ''} maxLength={300} /></label>
            <label className="field"><span>Người đại diện theo pháp luật</span><input name="resp_rep" defaultValue={d.responsible?.representative ?? ''} maxLength={200} /></label>
            <label className="field"><span>Xưởng gia công</span><input name="mfr_name" defaultValue={d.manufacturer?.name ?? ''} maxLength={200} /></label>
            <label className="field"><span>Địa chỉ xưởng</span><input name="mfr_address" defaultValue={d.manufacturer?.address ?? ''} maxLength={300} /></label>
            <label className="row small"><input type="checkbox" name="sensitive_use" defaultChecked={d.sensitive_use} /> Dùng cho trẻ dưới 3 tuổi, vùng mắt hoặc niêm mạc (giới hạn vi sinh chặt hơn)</label>
          </fieldset>
          {canEdit && <div><button className="btn small" type="submit">Lưu thẻ I</button></div>}
        </form>
        <h3>Giấy chứng nhận CGMP-ASEAN của xưởng</h3>
        <FileSlot id={d.id} target="gmp" label="CGMP-ASEAN" path={d.gmp_path} url={d.gmp_path ? signed.get(d.gmp_path) : undefined} need canEdit={canEdit} />

        <h3>Công thức định lượng</h3>
        <table className="small">
          <thead><tr><th>INCI</th><th>Tên</th><th className="num">%</th><th>Chức năng</th></tr></thead>
          <tbody>
            {snap.items.map((i, k) => (
              <tr key={k}><td>{i.inci_name}</td><td>{i.name_vi}</td><td className="num">{i.is_qs ? 'vđ' : vn(i.percentage)}</td><td>{i.functions.map(fnLabel).join(', ')}</td></tr>
            ))}
          </tbody>
        </table>
        {rs.length > 0 && <p className="small">Chất có giới hạn ghi trong phiếu công bố: {rs.map((x) => `${x.item.inci_name} ${vn(x.item.percentage)}% (tối đa ${vn(x.limit.max_pct)}%)`).join('; ')}.</p>}

        <h3 id="loi-quang-cao">Lời quảng cáo và căn cứ</h3>
        <form action={saveClaims} className="stack">
          <input type="hidden" name="id" value={d.id} />
          <fieldset disabled={!canEdit} className="stack">
            <label className="field"><span>Lời in trên nhãn</span><textarea name="claim_text" rows={2} maxLength={500} defaultValue={d.claim_text ?? ''} /></label>
            {claimHits.length > 0 && (
              <ul className="pif-claims small">
                {claimHits.map((h, k) => (
                  <li key={k}>
                    <span className={`verdict ${h.level === 'error' ? 'fail' : h.level === 'warn' ? 'warn' : 'pass'}`}>{h.level === 'error' ? 'Lời của thuốc' : 'Cần căn cứ'}</span> <strong>“{h.phrase}”</strong> {h.text}
                    {h.level === 'error'
                      ? h.fix && <div className="error-text">Sửa: {h.fix}</div>
                      : <input name={`ev:${h.phrase}`} defaultValue={d.claim_evidence?.[h.phrase] ?? ''} maxLength={500} placeholder="Căn cứ: hoạt chất và liều, tài liệu, kết quả thử" aria-label={`Căn cứ cho ${h.phrase}`} />}
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
          {canEdit && <div><button className="btn small" type="submit">Lưu lời quảng cáo</button></div>}
        </form>
      </section>

      {/* Thẻ II */}
      <section className="card pif-card" id="the-2">
        <h2>II. Chất lượng nguyên liệu</h2>
        <p className="small muted">Mỗi nguyên liệu cần COA (phiếu kiểm nghiệm lô) và SDS (phiếu an toàn); hương liệu, tinh dầu cần thêm chứng nhận IFRA.</p>
        {traceMake && prefilled > 0 && (
          <p className="notice small">
            Đã điền sẵn nơi mua và số lô của {prefilled} nguyên liệu từ <Link href={`/my/batches/${traceMake.id}#nguon-nguyen-lieu`}>mẻ {traceMake.made_on ? vnDate(traceMake.made_on) : 'thử ổn định'}</Link>.
            {canEdit ? ' Kiểm tra rồi bấm Lưu ở từng dòng để ghi vào hồ sơ.' : ''}
          </p>
        )}
        {homemade.length > 0 && (
          <p className="status-card small m-0 mb-m">
            <Icon name="warning" />
            <span>
              <strong>{homemade.length} nguyên liệu dùng nguồn tự làm</strong> ({homemade.map((t) => t.source!.name).join(', ')}): không có COA từ nhà cung cấp.
              Khi gia công hoặc công bố, thay bằng hàng mua có COA, hoặc gửi mẫu nguồn tự làm đi kiểm nghiệm.
            </span>
          </p>
        )}
        <table className="small">
          <thead><tr><th>Nguyên liệu</th><th>Nơi mua, số lô</th><th>Tệp</th></tr></thead>
          <tbody>
            {items.map((i) => {
              const m = matById.get(i.ingredient_id)
              const t = traceBy.get(i.ingredient_id)
              const frag = i.functions.includes('fragrance')
              return (
                <tr key={i.ingredient_id}>
                  <td>
                    <strong>{i.name_vi}</strong><div className="muted">{i.inci_name}</div>
                    {t?.source && t.source.kind !== 'bought' && <div className="verdict warn">Nguồn tự làm</div>}
                  </td>
                  <td>
                    <form action={saveMaterial} className="pif-mat">
                      <input type="hidden" name="id" value={d.id} />
                      <input type="hidden" name="ingredient_id" value={i.ingredient_id} />
                      <input name="supplier_name" defaultValue={m?.supplier_name || traceSupplier(t)} placeholder="Nơi mua" maxLength={200} aria-label="Nơi mua" disabled={!canEdit} />
                      <input name="lot_no" defaultValue={m?.lot_no || t?.lot_note || ''} placeholder="Số lô" maxLength={100} aria-label="Số lô" disabled={!canEdit} />
                      {canEdit && <button className="btn small secondary" type="submit">Lưu</button>}
                    </form>
                  </td>
                  <td className="stack">
                    <FileSlot id={d.id} target={`mat:coa:${i.ingredient_id}`} label="COA" path={m?.coa_path ?? null} url={m?.coa_path ? signed.get(m.coa_path) : undefined} need canEdit={canEdit} />
                    <FileSlot id={d.id} target={`mat:sds:${i.ingredient_id}`} label="SDS" path={m?.sds_path ?? null} url={m?.sds_path ? signed.get(m.sds_path) : undefined} need canEdit={canEdit} />
                    {frag && <FileSlot id={d.id} target={`mat:ifra:${i.ingredient_id}`} label="IFRA" path={m?.ifra_path ?? null} url={m?.ifra_path ? signed.get(m.ifra_path) : undefined} need canEdit={canEdit} />}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      {/* Thẻ III */}
      <section className="card pif-card" id="the-3">
        <h2>III. Chất lượng thành phẩm</h2>
        <dl className="facts">
          <dt>Quy trình</dt><dd>{snap.phases.length} pha, {snap.steps.length} bước (theo công thức đã chụp){d.manufacturer?.name ? `; sản xuất tại ${d.manufacturer.name}` : ''}</dd>
          <dt>pH mục tiêu</dt><dd>{r.ph_min != null || r.ph_max != null ? `${r.ph_min ?? '?'}–${r.ph_max ?? '?'}` : 'chưa ghi'}</dd>
          <dt>Vi sinh</dt><dd>Tổng vi sinh hiếu khí ≤ {d.sensitive_use ? MICRO_TAMC.sensitive : MICRO_TAMC.normal} cfu/g; không có {PATHOGENS.map((x) => x.name).join(', ')} trong 0,1 g</dd>
          <dt>Kim loại nặng</dt><dd>{HEAVY_METALS.map((m) => `${m.name} ≤ ${m.max}`).join(', ')} mg/kg</dd>
          <dt>Ổn định</dt><dd>{shelf != null && shelf >= STABILITY_REQUIRED_BELOW ? `Hạn dùng ${shelf} tháng: không bắt buộc báo cáo` : 'Cần báo cáo ổn định của phòng thí nghiệm (hạn dùng dưới 30 tháng)'}</dd>
        </dl>

        <h3>Phiếu kiểm nghiệm</h3>
        {tests.length === 0 ? <p className="small muted">Chưa có phiếu nào.</p> : (
          <table className="small">
            <thead><tr><th>Loại</th><th>Phòng thử, ngày</th><th>Kết quả</th><th /></tr></thead>
            <tbody>
              {(tests as TestRow[]).map((t) => (
                <tr key={t.id}>
                  <td>{TEST_KIND_VI[t.kind]}</td>
                  <td>{t.lab_name ?? '—'}{t.tested_on ? `, ${vnDate(t.tested_on)}` : ''}</td>
                  <td>{testSummary(t)}{t.report_path && signed.get(t.report_path) && <> · <a href={signed.get(t.report_path)} target="_blank" rel="noreferrer">Phiếu</a></>}</td>
                  <td>{canEdit && <form action={deleteTest}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="test_id" value={t.id} /><button className="btn small secondary" type="submit" aria-label="Xoá phiếu">Xoá</button></form>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {canEdit && (
          <div className="stack">
            {([
              ['micro', 'Thêm phiếu vi sinh'],
              ['heavy_metal', 'Thêm phiếu kim loại nặng'],
              ['stability', 'Thêm báo cáo ổn định'],
              ['challenge', 'Thêm thử hiệu lực bảo quản (ISO 11930)'],
              ['ph', 'Thêm kết quả pH'],
            ] as const).map(([kind, title]) => (
              <details key={kind}>
                <summary>{title}</summary>
                <form action={addTest} className="card tonal stack small">
                  <input type="hidden" name="id" value={d.id} />
                  <input type="hidden" name="kind" value={kind} />
                  <div className="pif-grid">
                    <label className="field"><span>Phòng thử nghiệm</span><input name="lab_name" maxLength={200} /></label>
                    <label className="field"><span>Ngày thử</span><input name="tested_on" type="date" max={today} /></label>
                    {kind === 'micro' && <>
                      <label className="field"><span>Tổng vi sinh hiếu khí (cfu/g)</span><input name="tamc" inputMode="decimal" /></label>
                      {PATHOGENS.map((x) => (
                        <label key={x.key} className="field"><span>{x.name}</span>
                          <select name={x.key} defaultValue=""><option value="">Chưa có</option><option value="absent">Không phát hiện</option><option value="present">Phát hiện</option></select>
                        </label>
                      ))}
                    </>}
                    {kind === 'heavy_metal' && HEAVY_METALS.map((m) => (
                      <label key={m.key} className="field"><span>{m.name} (mg/kg)</span><input name={m.key} inputMode="decimal" /></label>
                    ))}
                    {kind === 'ph' && <label className="field"><span>pH đo được</span><input name="ph" inputMode="decimal" /></label>}
                    {kind === 'challenge' && (
                      <label className="field"><span>Kết luận</span><select name="verdict" defaultValue=""><option value="">Chưa có</option><option value="A">Đạt tiêu chí A</option><option value="B">Chỉ đạt tiêu chí B</option><option value="fail">Không đạt</option></select></label>
                    )}
                    <label className="field"><span>Tệp phiếu (PDF, ảnh)</span><input type="file" name="file" accept="application/pdf,image/jpeg,image/png" required={kind === 'stability'} /></label>
                  </div>
                  <div><button className="btn small" type="submit">Lưu phiếu</button></div>
                </form>
              </details>
            ))}
          </div>
        )}

        <h3>Thử ổn định tự làm tại nhà</h3>
        {home ? (
          <p className="small">
            Đã gắn <Link href={`/my/batches/${home.makeId}`}>bộ mẫu thử nhanh</Link>, {home.days} ngày{home.fails ? `, ${home.fails} cảnh báo không đạt` : ', chưa có cảnh báo không đạt'}.
            Kết quả này ghi rõ là tự thử tại nhà; trước khi bán cần báo cáo của phòng thí nghiệm.
          </p>
        ) : <p className="small muted">Chưa gắn bộ mẫu thử nhanh nào.</p>}
        {canEdit && (makeList.length > 0 ? (
          <form action={linkStability} className="row small">
            <input type="hidden" name="id" value={d.id} />
            <select name="make_id" defaultValue={d.stability_make_id ?? ''} aria-label="Mẻ có bộ mẫu thử nhanh">
              <option value="">Không gắn</option>
              {makeList.map((m) => <option key={m.id} value={m.id}>Mẻ {vnDate(m.made_on)}{m.batch_g ? `, ${m.batch_g} g` : ''}</option>)}
            </select>
            <button className="btn small secondary" type="submit">Gắn</button>
          </form>
        ) : <p className="small muted">Chưa có mẻ nào của công thức này có bộ mẫu. Ghi mẻ ở <Link href={`/recipes/${r.slug}/make`}>chế độ làm</Link> và chọn “Chia mẻ để thử ổn định nhanh”.</p>)}
      </section>

      {/* Thẻ IV */}
      <section className="card pif-card" id="the-4">
        <h2>IV. An toàn và hiệu quả</h2>
        <h3>Báo cáo đánh giá an toàn</h3>
        <p className="small muted">Người đánh giá an toàn có chuyên môn phù hợp ký báo cáo; OpenCosmetic không thay bước này.</p>
        <form action={saveAssessor} className="row">
          <input type="hidden" name="id" value={d.id} />
          <fieldset disabled={!canEdit} className="pif-grid">
            <label className="field"><span>Người đánh giá</span><input name="assessor_name" defaultValue={d.assessor_name ?? ''} maxLength={200} /></label>
            <label className="field"><span>Ngày ký</span><input name="safety_signed_on" type="date" max={today} defaultValue={d.safety_signed_on ?? ''} /></label>
          </fieldset>
          {canEdit && <button className="btn small" type="submit">Lưu</button>}
        </form>
        <FileSlot id={d.id} target="safety" label="Báo cáo đã ký" path={d.safety_report_path} url={d.safety_report_path ? signed.get(d.safety_report_path) : undefined} need canEdit={canEdit} />
        <FileSlot id={d.id} target="cv" label="Lý lịch người đánh giá" path={d.assessor_cv_path} url={d.assessor_cv_path ? signed.get(d.assessor_cv_path) : undefined} need canEdit={canEdit} />
        <h3>Dữ liệu hiệu quả</h3>
        <FileSlot id={d.id} target="efficacy" label="Kết quả thử hiệu quả (không bắt buộc)" path={d.efficacy_path} url={d.efficacy_path ? signed.get(d.efficacy_path) : undefined} need={false} canEdit={canEdit} />
        <h3>Tác dụng không mong muốn</h3>
        <p className="small">
          {fbTotal ? <>Cộng đồng ghi {fbTotal} phản hồi hợp da cho công thức gốc, trong đó <strong>{fbBad}</strong> không hợp. </> : 'Chưa có phản hồi da cho công thức gốc. '}
          Sau khi bán, ghi nhận phản ánh của người dùng và cập nhật phần này định kỳ.
        </p>
      </section>

      <form action={deleteDossier} className="row small">
          <input type="hidden" name="id" value={d.id} />
          <button className="btn secondary small" type="submit"><Icon name="delete" /> Xoá hồ sơ và mọi tệp</button>
          <span className="muted">{d.template_ref}</span>
        </form>
    </>
  )
}
