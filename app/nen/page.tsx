import type { Metadata } from 'next'
import Link from '@/components/Link'
import Icon from '@/components/Icon'
import OpenOnHash from '@/components/OpenOnHash'
import BaseFilter from '@/components/bases/BaseFilter'
import { BASES, DAILY, FAMILY, PHASE_NAME, baseOfTemplate, phaseFit, rankBases, type BaseForm, type BaseScore } from '@/lib/bases'
import { comparableActives, compareActive, type ActiveInfo, type BaseActiveRow, type LibRow } from '@/lib/base-compare'
import { ActiveSearch, BaseActiveChart } from '@/components/bases/BaseCompare'
import { PermeationChart } from '@/components/optimize/OptimizeCharts'
import { loadLabData } from '@/lib/lab-load'
import { type ProfileInput } from '@/lib/skin-research'
import { labParam, starterRows, templateBySlug } from '@/lib/formula-templates'
import { OPEN_TEMPLATES } from '@/lib/template-list'
import { CLIMATE_ZONE, PREFERENCE_SHORT, SKIN_TYPE, label } from '@/lib/labels'
import { arr, manualProfile, type SkinParams } from '@/lib/skin-match-load'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import { getAuth } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Dạng nền mỹ phẩm: chọn nền theo hoạt chất và làn da',
  description: '14 dạng nền thường gặp (nước, gel, serum, gel-kem, lotion, kem, dầu, sáp, bột, nền rửa trôi): nền nào mang được hoạt chất nào, đưa vào da được tới đâu, hợp loại da và khí hậu nào, kèm khung công thức mở thẳng trong phòng pha chế.',
  alternates: { canonical: '/nen' },
}

type SP = SkinParams & { ht?: string | string[]; hc?: string | string[] }
const num = (x: number) => String(x).replace('.', ',')
const vn = (x: number, d = 2) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const pct = (b: BaseForm) => (b.oil[0] === b.oil[1] ? `${num(b.oil[0])}%` : `${num(b.oil[0])}–${num(b.oil[1])}%`)
const bare = (n: string) => n.replace(/\s*\(.*\)$/, '')
/** Tên pha rút gọn cho hàng tóm tắt của mỗi nền */
const PHASE_SHORT: Record<string, string> = { water: 'tan trong nước', cool: 'cho lúc nguội', oil: 'tan trong dầu', solvent: 'qua dung môi' }
/** Thứ tự và tên ngắn của các nhóm nền trong ô lọc */
const FAM_ORDER = ['nuoc', 'nhu-tuong', 'hai-pha', 'khan', 'rua-troi'] as const
const FAM_SHORT: Record<string, string> = {
  nuoc: 'Gốc nước', 'nhu-tuong': 'Nhũ tương', 'hai-pha': 'Hai lớp', khan: 'Khan, không nước', 'rua-troi': 'Rửa trôi',
}
/** Hoạt chất hay được hỏi nhất, hiện sẵn khi chưa gõ gì */
const POPULAR = ['ing_niacinamide', 'ing_salicylic_acid', 'ing_retinol', 'ing_ascorbic_acid', 'ing_sodium_hyaluronate', 'ing_ceramide_np', 'ing_centella', 'ing_panthenol']

export default async function BasePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, userId } = await getAuth()
  const profiles = userId
    ? ((await supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('updated_at', { ascending: false })).data ?? []) as SkinProfile[]
    : []
  const manual = manualProfile(sp)
  const saved = manual ? null : profiles.find((x) => x.id === sp.hs) ?? profiles[0] ?? null
  const p: ProfileInput | null = saved ?? manual

  // Danh mục hoạt chất: pha hoà tan và khoảng pH từ bảng nghiên cứu, tên và liều từ thư viện nguyên liệu
  const lab = await loadLabData()
  const libs = new Map<string, LibRow>(lab.ingredients.map((i) => [i.id, { id: i.id, name_vi: i.name_vi, inci: i.inci, typical_min: i.typical_min, typical_max: i.typical_max }]))
  const actives = comparableActives(libs)
  const hc = arr(sp.hc)[0] ?? arr(sp.ht)[0] ?? null
  const picked = hc ? actives.find((a) => a.id === hc) ?? null : null
  const cmp = picked ? compareActive(picked) : null
  const ranked = p ? rankBases(p, picked ? [picked.id] : []) : null

  // Thứ tự nền để gợi ý: mang được hoạt chất đã chọn trước, rồi tới hợp hồ sơ da
  const carriers = cmp ? cmp.ok.map((r) => r.base.id) : null
  const daily = (b: BaseForm) => DAILY.includes(b.id)
  let order: BaseForm[] = []
  if (ranked) {
    const fits = ranked.filter((x) => !x.blocked && (!carriers || carriers.includes(x.base.id))).map((x) => x.base)
    order = [...fits.filter(daily), ...fits.filter((b) => !daily(b))]
  } else if (cmp) {
    order = cmp.ok.map((r) => r.base)
  }
  const top = order.slice(0, 3)
  const rest = order.slice(3)
  const scoreOf = (id: string) => ranked?.find((x) => x.base.id === id) ?? null
  const rowOf = (id: string) => cmp?.rows.find((r) => r.base.id === id) ?? null

  // Giữ lựa chọn hồ sơ khi bấm sang hoạt chất khác
  const keep = new URLSearchParams()
  if (saved) keep.set('hs', saved.id)
  if (manual?.skin_type) keep.set('st', manual.skin_type)
  if (manual?.climate_zone) keep.set('cz', manual.climate_zone)
  for (const x of arr(sp.pref)) keep.append('pref', x)

  // Mẫu hồ sơ công thức mở sẵn dùng nền nào
  const byBase = new Map<string, { slug: string; name: string }[]>()
  for (const t of OPEN_TEMPLATES) {
    const k = baseOfTemplate(t)
    byBase.set(k, [...(byBase.get(k) ?? []), { slug: t.slug, name: t.name }])
  }
  /** Khung công thức của một nền, thêm sẵn hoạt chất đang chọn ở liều dùng được */
  const labHref = (b: BaseForm) => {
    const t = templateBySlug(b.example)
    let rows = t ? starterRows(t) : []
    if (!t || !rows.length) return null
    const r = rowOf(b.id)
    if (cmp && r?.ok) rows = withActive(rows, cmp.active.id, r.dose)
    return `/lab?${new URLSearchParams({ src: 'template', f: labParam(rows), pt: t.productType })}`
  }

  return (
    <article className="base-page">
      <header className="page-head">
        <h1>Dạng nền của mỹ phẩm</h1>
        <p className="lead">
          Nền chiếm 85–98% công thức: nó quyết định cảm giác trên da, giữ ẩm được bao lâu, có cần chất bảo quản không,
          và hoạt chất bạn muốn dùng có tan vào được hay không. Chọn nền trước, rồi mới chọn hoạt chất.
        </p>
      </header>

      <section className="card base-pick" id="chon">
        <h2 className="m-0"><Icon name="tune" /> Chọn nền cho da bạn và cho hoạt chất bạn muốn dùng</h2>
        <form method="get" action="/nen" className="base-form">
          {saved && <input type="hidden" name="hs" value={saved.id} />}
          {picked && <input type="hidden" name="hc" value={picked.id} />}
          <fieldset>
            <legend>Loại da</legend>
            <div className="check-chips roomy">
              {Object.entries(SKIN_TYPE).map(([k, v]) => (
                <label key={k} className="check-chip">
                  <input type="radio" name="st" value={k} defaultChecked={(manual?.skin_type ?? saved?.skin_type) === k} /><span>{v}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="base-form-two">
            <fieldset>
              <legend>Khí hậu nơi bạn ở</legend>
              <select name="cz" defaultValue={p?.climate_zone ?? ''}>
                <option value="">Không rõ</option>
                {Object.entries(CLIMATE_ZONE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </fieldset>
            <fieldset>
              <legend>Kết cấu bạn thích <span className="small muted">không bắt buộc</span></legend>
              <div className="check-chips roomy">
                {(['light_texture', 'rich_texture'] as const).map((k) => (
                  <label key={k} className="check-chip">
                    <input type="checkbox" name="pref" value={k} defaultChecked={p?.preferences.includes(k)} /><span>{PREFERENCE_SHORT[k] ?? k}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <fieldset className="base-act">
            <legend>Hoạt chất muốn đưa vào nền <span className="small muted">chọn một chất để so cả {BASES.length} nền</span></legend>
            <ActiveSearch items={actives} current={picked} qs={keep.toString()} popular={POPULAR} />
          </fieldset>
          <div className="row">
            <button className="btn pill" type="submit"><Icon name="monitoring" /> Gợi ý nền cho tôi</button>
            {(manual || picked) && <Link className="btn secondary pill" href="/nen">Xoá lựa chọn</Link>}
          </div>
        </form>
        {saved && <p className="small muted m-0">Đang theo hồ sơ da “{saved.name}”. <Link href="/my/skin">Sửa hồ sơ</Link> hoặc chọn tay bên trên.</p>}
      </section>

      {(p || cmp) && (
        <section id="ket-qua" className="base-result">
          <h2>{top.length > 0 ? 'Nền nên làm' : 'Chưa có nền chung nào hợp'}</h2>
          <p className="base-lead">{leadText(p, picked, top[0] ?? null, saved?.name ?? null)}</p>
          {cmp && <p className="small muted m-0">{cmp.verdict}</p>}

          {top.length > 0 && (
            <ol className="plain-list base-cards">
              {top.map((b, i) => (
                <PickCard key={b.id} rank={i + 1} base={b} score={scoreOf(b.id)} row={rowOf(b.id)} href={labHref(b)} templates={byBase.get(b.id) ?? []} />
              ))}
            </ol>
          )}

          {cmp && ranked && top.length > 0 && (
            <p className="tiny muted m-0">Thẻ trên xếp theo độ hợp hồ sơ da của bạn; biểu đồ dưới xếp theo lượng hoạt chất vào da.</p>
          )}

          {cmp && (
            <div className="base-cmp-charts">
              <BaseActiveChart cmp={cmp} fit={ranked ? top.map((b) => b.id) : []} />
              {cmp.point && (
                <details className="card base-mol">
                  <summary><strong>Vị trí phân tử của {bare(cmp.active.name)} trong cửa sổ thấm</strong></summary>
                  <PermeationChart actives={[{ ...cmp.point, name: bare(cmp.point.name) }]} />
                </details>
              )}
            </div>
          )}

          <details className="card base-rest">
            <summary><strong>Các nền còn lại</strong> <span className="small muted">vì sao xếp sau, hoặc vì sao không dùng được</span></summary>
            <table className="compare-table">
              <thead><tr><th>Nền</th><th>Lý do</th></tr></thead>
              <tbody>
                {[...rest, ...BASES.filter((b) => !order.includes(b))].map((b) => (
                  <tr key={b.id}>
                    <td><Link href={`#${b.id}`}>{b.name}</Link></td>
                    <td className="small">{restWhy(scoreOf(b.id), rowOf(b.id))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>

          {cmp && (
            <p className="small muted">
              Cách tính: mỗi nền được dựng thành một khung đại diện với phần giữ ẩm giống hệt nhau (nước và glycerin 4%),
              nên chênh lệch chỉ đến từ lượng dầu, lớp bơ sáp khoá ẩm, chất tạo bọt và khoảng pH nền làm được.
              Khung này không có chất tăng thấm: công thức thật thêm propanediol 3–5% thì thấm hơn con số ở đây,
              nhiều nhất là gấp 2,2 lần. Muốn tính trên công thức thật thì mở <Link href="/">một công thức</Link> rồi bấm “Tối ưu và cải tiến”.
            </p>
          )}
        </section>
      )}

      <section id="tung-nen" className="base-all">
        <h2>{BASES.length} dạng nền</h2>
        <p className="small muted m-0">Chọn nhóm nền bạn muốn xem, rồi bấm một nền để đọc cảm giác, lợi hại, cách giữ và khung công thức.</p>
        <OpenOnHash />
        <BaseFilter
          fams={FAM_ORDER.filter((f) => BASES.some((b) => b.family === f)).map((f) => ({ id: f, label: FAM_SHORT[f], n: BASES.filter((b) => b.family === f).length }))}
          fit={top.map((b) => b.id)}
          fitLabel={p ? 'Hợp hồ sơ da của bạn' : 'Mang được hoạt chất bạn chọn'}
          head={(
            <div className="base-row-head tiny muted" aria-hidden="true">
              <span>Dạng nền</span><span>Dầu</span><span>Mang hoạt chất</span><span>pH</span><span>Hợp nhất với</span><span>Độ khó</span>
            </div>
          )}
          rows={BASES.map((b) => {
            const fit = actives.filter((a) => phaseFit(b, a).ok)
            const list = (byBase.get(b.id) ?? []).filter((x) => x.slug !== b.example).slice(0, 4)
            const t = templateBySlug(b.example)
            const href = labHref(b)
            return { id: b.id, fam: b.family, node: (
              <details key={b.id} id={b.id} className="base-row">
                <summary>
                  <span className="base-row-name"><strong>{b.name}</strong><span className="tiny muted">{FAMILY[b.family].label}</span></span>
                  <span className="base-row-cell">dầu {pct(b)}</span>
                  <span className="base-row-cell">{b.carries.map((c) => PHASE_SHORT[c] ?? PHASE_NAME[c]).join(' · ')}</span>
                  <span className="base-row-cell">{b.ph ? `pH ${num(b.ph[0])}–${num(b.ph[1])}` : 'không đo pH'}</span>
                  <span className="base-row-cell">{bestSkins(b)}</span>
                  <span className="base-row-cell">{b.level}</span>
                </summary>
                <div className="base-row-body">
                  <p className="m-0">{b.one}</p>
                  <Feel b={b} />
                  <div className="base-two">
                    <ul className="small tight-list base-pros">{b.pros.map((x) => <li key={x}><Icon name="check_circle" /> {x}</li>)}</ul>
                    <ul className="small tight-list base-cons">{b.cons.map((x) => <li key={x}><Icon name="warning" /> {x}</li>)}</ul>
                  </div>
                  <p className="small m-0"><strong>Cần:</strong> {b.needs.join(', ')}. <strong>Giữ và đóng gói:</strong> {b.keep}</p>
                  <p className="small m-0">
                    <strong>Hoạt chất vào được nền này ({fit.length}):</strong>{' '}
                    {fit.slice(0, 10).map((a, i) => <span key={a.id}>{i > 0 && ', '}<Link href={`/nen?hc=${a.id}#ket-qua`}>{bare(a.name)}</Link></span>)}
                    {fit.length > 10 && <> và {fit.length - 10} chất nữa</>}
                    {fit.length === 0 && 'không có hoạt chất nào trong thư viện'}.
                  </p>
                  <p className="row wrap-row m-xs">
                    {href && <Link className="btn pill small-btn" href={href} rel="nofollow"><Icon name="blender" /> Mở khung trong Phòng pha chế</Link>}
                    {t && <Link className="btn secondary pill small-btn" href={`/mau-cong-thuc/${t.slug}`}><Icon name="layers" /> Mẫu: {t.name}</Link>}
                  </p>
                  {list.length > 0 && (
                    <p className="tiny muted m-0">Mẫu khác dùng nền này: {list.map((x, i) => <span key={x.slug}>{i > 0 && ', '}<Link href={`/mau-cong-thuc/${x.slug}`}>{x.name}</Link></span>)}.</p>
                  )}
                </div>
              </details>
            ) }
          })}
        />
      </section>

      <details className="card base-table-all" id="hoat-chat">
        <summary><strong>Bảng tra: {actives.length} hoạt chất vào được nền nào</strong></summary>
        <p className="small muted">
          Một hoạt chất chỉ vào được nền có đúng pha hoà tan nó, và nền đó phải làm được khoảng pH nó cần.
          Bấm tên hoạt chất để so cả {BASES.length} nền trên hoạt chất đó.
        </p>
        <div className="table-wrap">
          <table className="compare-table">
            <thead><tr><th>Hoạt chất</th><th>Hoà tan ở</th><th className="num">pH cần</th><th className="num">Liều</th><th className="num">Số nền</th></tr></thead>
            <tbody>
              {actives.map((a) => {
                const n = BASES.filter((b) => phaseFit(b, a).ok).length
                return (
                  <tr key={a.id}>
                    <td><Link href={`/nen?hc=${a.id}#ket-qua`}>{a.name}</Link></td>
                    <td className="small">{PHASE_NAME[a.phase]}</td>
                    <td className="num">{a.phMin != null ? `${num(a.phMin)}–${num(a.phMax ?? 7)}` : <span className="muted">–</span>}</td>
                    <td className="num">{a.max != null ? `${vn(a.min ?? a.max)}–${vn(a.max)}%` : <span className="muted">–</span>}</td>
                    <td className="num">{n > 0 ? n : <span className="muted">cần sản phẩm riêng</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </details>

      <section id="nguon">
        <h2>Cách làm bảng này</h2>
        <p className="small">
          Khoảng % dầu, mức khoá ẩm và vùng da phù hợp của từng dạng bào chế lấy theo tài liệu tổng quan về dạng dùng ngoài da,
          rồi chỉnh theo thực hành pha chế thủ công ở khí hậu Việt Nam. Pha hoà tan và khoảng pH của hoạt chất lấy từ{' '}
          <Link href="/skin-research">bảng hoạt chất</Link>; khối lượng phân tử và logP theo PubChem, tính thấm theo Potts–Guy (1992).
          Đây là gợi ý để bắt đầu, không thay cho việc thử mẫu thật: mỗi nền vẫn phải đo pH, theo dõi tách lớp và đổi mùi trong 2–4 tuần.
        </p>
        <ul className="small muted">
          <li>Hoang M. và cộng sự, “Vehicles for Drug Delivery and Cosmetic Moisturizers: Review and Comparison”, Pharmaceutics 2021: <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8703425/" rel="noreferrer nofollow" target="_blank">bản toàn văn</a>.</li>
          <li>DermNet NZ, <a href="https://dermnetnz.org/topics/topical-formulations" rel="noreferrer nofollow" target="_blank">Topical formulations</a>.</li>
          <li>Cosmetics 2024, 11(1), 16: <a href="https://doi.org/10.3390/cosmetics11010016" rel="noreferrer nofollow" target="_blank">An Overview of Proprietary Vehicles/Bases for Topical Compounding Medicines and Cosmetics</a>.</li>
        </ul>
      </section>
    </article>
  )
}

/** Câu mở đầu phần kết quả: gộp hồ sơ da và hoạt chất đang chọn */
function leadText(p: ProfileInput | null, a: ActiveInfo | null, best: BaseForm | null, profileName: string | null) {
  if (!best) return a ? `Không nền chung nào mang được ${bare(a.name)}.` : 'Chưa chọn được nền nào.'
  const who = p ? `${profileName ? `hồ sơ “${profileName}”` : label(SKIN_TYPE, p.skin_type).toLowerCase()}${p.climate_zone ? `, ${label(CLIMATE_ZONE, p.climate_zone).toLowerCase()}` : ''}` : null
  if (who && a) return `Với ${who}, muốn dùng ${bare(a.name)}: nên làm ${bare(best.name)}.`
  if (a) return `Để dùng ${bare(a.name)}: nên làm ${bare(best.name)}.`
  return `Với ${who}: nên làm ${bare(best.name)}.`
}

/** Lý do một nền không nằm trong ba nền đầu */
function restWhy(x: BaseScore | null, r: BaseActiveRow | null) {
  if (r && !r.ok) return <span className="warn-text">{r.why}</span>
  if (x?.blocked) return <span className="warn-text">{x.blocked}</span>
  if (x?.cons.length) return x.cons.join('; ')
  if (r?.ok && r.index != null) return `Dùng được, vào da ${r.index}/100`
  return <span className="muted">Dùng được, chỉ là không nổi bật cho lựa chọn này</span>
}

/**
 * Thêm hoạt chất vào khung công thức của một nền: trừ đúng lượng đó ở dòng lớn nhất
 * (nước với nền có nước, dầu nền với nền khan) để tổng vẫn là 100%.
 */
function withActive(rows: { id: string; pct: number }[], id: string, pct: number) {
  if (rows.some((r) => r.id === id) || !rows.length) return rows
  const big = rows.reduce((b, r, i) => (r.pct > rows[b].pct ? i : b), 0)
  const out = rows.map((r, i) => (i === big ? { ...r, pct: Math.max(0, Math.round((r.pct - pct) * 1000) / 1000) } : r))
  return [...out, { id, pct }]
}

/** Ba thanh cảm giác 0–10 của một nền */
function Feel({ b }: { b: BaseForm }) {
  const rows: [string, number][] = [['Độ dày', b.feel.body], ['Độ nhờn', b.feel.greasy], ['Khoá ẩm', b.feel.occl]]
  return (
    <ul className="plain-list base-feel small">
      {rows.map(([k, v]) => (
        <li key={k}>
          <span>{k}</span>
          <span className="usage-bar" role="img" aria-label={`${k} ${v} trên 10`}><span className="base-feel-fill" style={{ width: `${v * 10}%` }} /></span>
          <span className="mono tiny">{v}/10</span>
        </li>
      ))}
    </ul>
  )
}

/** Một nền được gợi ý: gộp lý do hợp hồ sơ da và số liệu của hoạt chất đang chọn */
function PickCard({ rank, base, score, row, href, templates }: {
  rank: number; base: BaseForm; score: BaseScore | null; row: BaseActiveRow | null
  href: string | null; templates: { slug: string; name: string }[]
}) {
  const t = templateBySlug(base.example)
  return (
    <li className="card base-top">
      <div className="base-top-head">
        <span className="base-no" aria-hidden="true">{rank}</span>
        <div>
          <h3 className="m-0"><Link href={`#${base.id}`}>{base.name}</Link></h3>
          <p className="small muted m-0">{base.one}</p>
        </div>
      </div>
      <Feel b={base} />
      {row?.ok && (
        <ul className="plain-list tight-list small base-cmp-facts">
          <li><Icon name="science" /> <span>Dùng <strong>{vn(row.dose)}%</strong>{row.doseWhy && <span className="muted"> ({row.doseWhy})</span>}</span></li>
          <li><Icon name="water_drop" /> <span>{row.ph == null ? 'Nền khan, không đo pH' : <>pH <strong>{num(row.ph)}</strong>{row.freeAcid != null && <>, axit tự do {Math.round(row.freeAcid * 100)}%</>}</>}</span></li>
          <li><Icon name="timeline" /> <span>Vào da {row.index == null ? 'ở bề mặt da' : <strong>{row.index}/100</strong>}</span></li>
          <li className={row.keep.level === 'warn' ? 'warn-text' : undefined}><Icon name={row.keep.level === 'warn' ? 'warning' : 'schedule'} /> <span>{row.keep.text}</span></li>
          {row.note && <li><Icon name="handyman" /> <span>{row.note}</span></li>}
        </ul>
      )}
      {score && score.pros.length > 0 && (
        <ul className="small tight-list base-pros">{score.pros.slice(0, row?.ok ? 2 : 4).map((r) => <li key={r}><Icon name="check_circle" /> {r}</li>)}</ul>
      )}
      {score && score.cons.length > 0 && !row?.ok && (
        <ul className="small tight-list base-cons">{score.cons.slice(0, 2).map((r) => <li key={r}><Icon name="warning" /> {r}</li>)}</ul>
      )}
      <p className="row wrap-row m-0">
        {href && <Link className="btn pill small-btn" href={href} rel="nofollow"><Icon name="blender" /> Mở khung trong Phòng pha chế</Link>}
        {t && <Link className="btn secondary pill small-btn" href={`/mau-cong-thuc/${t.slug}`}><Icon name="layers" /> Xem mẫu đầy đủ</Link>}
      </p>
      {templates.length > 1 && <p className="tiny muted m-0">{templates.length} mẫu công thức trong thư viện dùng nền này.</p>}
    </li>
  )
}

/** Loại da mà nền này hợp nhất */
function bestSkins(b: BaseForm) {
  const best = Math.max(...Object.values(b.skin))
  if (best <= 0) return 'tuỳ mục đích dùng'
  return Object.entries(b.skin).filter(([, v]) => v === best).map(([k]) => label(SKIN_TYPE, k).toLowerCase()).join(', ')
}
