import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icon'
import OpenOnHash from '@/components/OpenOnHash'
import { BASES, DAILY, FAMILY, PHASE_NAME, activeFit, baseOfTemplate, rankBases, type BaseForm, type BaseScore } from '@/lib/bases'
import { ACTIVES, type ProfileInput } from '@/lib/skin-research'
import { labParam, starterRows, templateBySlug } from '@/lib/formula-templates'
import { OPEN_TEMPLATES } from '@/lib/template-list'
import { CLIMATE_ZONE, PREFERENCE_SHORT, SKIN_TYPE, label } from '@/lib/labels'
import { arr, manualProfile, type SkinParams } from '@/lib/skin-match-load'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import { getAuth } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Dạng nền mỹ phẩm: chọn nền theo hoạt chất và làn da',
  description: '14 dạng nền thường gặp (nước, gel, serum, gel-kem, lotion, kem, dầu, sáp, bột, nền rửa trôi): nền nào mang được hoạt chất nào, hợp loại da và khí hậu nào, và khung công thức để mở thử trong phòng pha chế.',
  alternates: { canonical: '/nen' },
}

type SP = SkinParams & { ht?: string | string[] }
const num = (x: number) => String(x).replace('.', ',')
const pct = (b: BaseForm) => (b.oil[0] === b.oil[1] ? `${num(b.oil[0])}%` : `${num(b.oil[0])}–${num(b.oil[1])}%`)
/** Thứ tự hoạt chất trong ô chọn: hoạt chất đưa được vào nền chung mới có ý nghĩa ở đây */
const PICKABLE = Object.values(ACTIVES).filter((a) => a.phase !== 'none')

export default async function BasePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, userId } = await getAuth()
  const profiles = userId
    ? ((await supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('updated_at', { ascending: false })).data ?? []) as SkinProfile[]
    : []
  const manual = manualProfile(sp)
  const saved = manual ? null : profiles.find((x) => x.id === sp.hs) ?? profiles[0] ?? null
  const p: ProfileInput | null = saved ?? manual
  const wanted = arr(sp.ht).filter((id) => ACTIVES[id] && ACTIVES[id].phase !== 'none').slice(0, 4)
  const ranked = p ? rankBases(p, wanted) : null
  const daily = ranked?.filter((x) => DAILY.includes(x.base.id)) ?? []
  const other = ranked?.filter((x) => !DAILY.includes(x.base.id)) ?? []

  // Mẫu hồ sơ công thức mở sẵn dùng nền nào
  const byBase = new Map<string, { slug: string; name: string }[]>()
  for (const t of OPEN_TEMPLATES) {
    const k = baseOfTemplate(t)
    byBase.set(k, [...(byBase.get(k) ?? []), { slug: t.slug, name: t.name }])
  }

  return (
    <article className="base-page">
      <header className="page-head">
        <h1>Dạng nền của mỹ phẩm</h1>
        <p className="lead">
          Nền là phần chiếm 85–98% công thức: nó quyết định cảm giác trên da, giữ ẩm được bao lâu, có cần chất bảo quản không,
          và hoạt chất bạn muốn dùng có tan vào được hay không. Chọn nền trước, rồi mới chọn hoạt chất.
        </p>
      </header>

      <section className="card base-pick" id="chon">
        <h2 className="m-0"><Icon name="tune" /> Chọn theo da bạn và hoạt chất bạn muốn dùng</h2>
        {saved && <p className="small muted m-0">Đang theo hồ sơ da “{saved.name}”. <Link href="/my/skin">Sửa hồ sơ</Link> hoặc chọn tay bên dưới.</p>}
        <form method="get" action="/nen" className="base-form">
          {saved && <input type="hidden" name="hs" value={saved.id} />}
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
          <fieldset>
            <legend>Hoạt chất muốn đưa vào <span className="small muted">chọn tối đa 4</span></legend>
            <div className="check-chips">
              {PICKABLE.map((a) => (
                <label key={a.id} className="check-chip">
                  <input type="checkbox" name="ht" value={a.id} defaultChecked={wanted.includes(a.id)} /><span>{a.name.replace(/\s*\(.*\)$/, '')}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="row">
            <button className="btn pill" type="submit"><Icon name="monitoring" /> Gợi ý nền cho tôi</button>
            {p && <Link className="btn secondary pill" href="/nen">Xoá lựa chọn</Link>}
          </div>
        </form>
      </section>

      {p && ranked && (
        <section id="ket-qua" className="base-result">
          <h2>Nền hợp với bạn nhất</h2>
          <p className="small muted">
            Theo {saved ? `hồ sơ “${saved.name}”` : label(SKIN_TYPE, p.skin_type).toLowerCase()}
            {p.climate_zone && `, ${label(CLIMATE_ZONE, p.climate_zone).toLowerCase()}`}
            {wanted.length > 0 && `, muốn dùng ${wanted.map((id) => ACTIVES[id].name.replace(/\s*\(.*\)$/, '')).join(', ')}`}.
            {' '}Thứ tự chỉ là gợi ý; nền nào cũng làm được nếu bạn chấp nhận điểm trừ của nó.
          </p>
          <ol className="plain-list base-cards">
            {daily.slice(0, 3).map((x, i) => <ResultCard key={x.base.id} x={x} rank={i + 1} templates={byBase.get(x.base.id) ?? []} />)}
          </ol>
          <details className="card base-rest">
            <summary><strong>Các nền còn lại cho làn da này</strong> <span className="small muted">{daily.length - 3} nền dưỡng và {other.length} nền cho việc riêng</span></summary>
            <table className="compare-table">
              <thead><tr><th>Nền</th><th>Vì sao xếp sau</th></tr></thead>
              <tbody>
                {[...daily.slice(3), ...other].map((x) => (
                  <tr key={x.base.id}>
                    <td><Link href={`#${x.base.id}`}>{x.base.name}</Link></td>
                    <td className="small">{x.blocked ? <span className="warn-text">{x.blocked}</span> : x.cons.length ? x.cons.join('; ') : <span className="muted">Dùng được, chỉ là không nổi bật cho hồ sơ này</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
      )}

      <section id="bang-so-sanh">
        <h2>So sánh {BASES.length} dạng nền</h2>
        <div className="table-wrap">
          <table className="compare-table base-table">
            <thead>
              <tr><th>Dạng nền</th><th className="num">Dầu</th><th>Mang hoạt chất</th><th>pH</th><th>Hợp nhất với</th><th>Độ khó</th></tr>
            </thead>
            <tbody>
              {BASES.map((b) => (
                <tr key={b.id}>
                  <td><Link href={`#${b.id}`}>{b.name}</Link><div className="tiny muted">{FAMILY[b.family].label}</div></td>
                  <td className="num">{pct(b)}</td>
                  <td className="small">{b.carries.map((c) => PHASE_NAME[c]).join(', ')}</td>
                  <td className="num">{b.ph ? `${num(b.ph[0])}–${num(b.ph[1])}` : <span className="muted">không đo</span>}</td>
                  <td className="small">{bestSkins(b)}</td>
                  <td className="small">{b.level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="tung-nen">
        <h2>Từng dạng nền</h2>
        <OpenOnHash />
        {BASES.map((b) => {
          const t = templateBySlug(b.example)
          const rows = t ? starterRows(t) : []
          const labHref = t && rows.length ? `/lab?${new URLSearchParams({ src: 'template', f: labParam(rows), pt: t.productType })}` : null
          const list = (byBase.get(b.id) ?? []).filter((x) => x.slug !== b.example).slice(0, 4)
          return (
            <details key={b.id} id={b.id} className="card doc-fold base-card">
              <summary>
                <h3>{b.name}</h3>
                <span className="small muted">{FAMILY[b.family].label} · dầu {pct(b)} · {b.level}</span>
              </summary>
              <p className="m-0">{b.one}</p>
              <Feel b={b} />
              <div className="base-two">
                <ul className="small tight-list base-pros">{b.pros.map((x) => <li key={x}><Icon name="check_circle" /> {x}</li>)}</ul>
                <ul className="small tight-list base-cons">{b.cons.map((x) => <li key={x}><Icon name="warning" /> {x}</li>)}</ul>
              </div>
              <p className="small m-0"><strong>Mang được:</strong> hoạt chất {b.carries.map((c) => PHASE_NAME[c]).join(', ')}
                {b.ph ? <> · <strong>pH làm được:</strong> {num(b.ph[0])}–{num(b.ph[1])}</> : ' · không có nước nên không đo pH'}
                {' · '}<strong>Cần:</strong> {b.needs.join(', ')}.
              </p>
              <p className="small m-0"><strong>Giữ và đóng gói:</strong> {b.keep}</p>
              <p className="small m-0">
                <strong>Hoạt chất hay dùng ở nền này:</strong>{' '}
                {PICKABLE.filter((a) => activeFit(b.id, a.id).ok).slice(0, 8).map((a) => a.name.replace(/\s*\(.*\)$/, '')).join(', ') || 'không có hoạt chất nào trong thư viện vào được nền này'}.
              </p>
              <p className="row wrap-row m-xs">
                {t && <Link className="btn secondary pill small-btn" href={`/mau-cong-thuc/${t.slug}`}><Icon name="layers" /> Mẫu: {t.name}</Link>}
                {labHref && <Link className="btn pill small-btn" href={labHref} rel="nofollow"><Icon name="blender" /> Mở khung trong Phòng pha chế</Link>}
              </p>
              {list.length > 0 && (
                <p className="small muted m-0">Mẫu khác dùng nền này: {list.map((x, i) => <span key={x.slug}>{i > 0 && ', '}<Link href={`/mau-cong-thuc/${x.slug}`}>{x.name}</Link></span>)}.</p>
              )}
            </details>
          )
        })}
      </section>

      <section id="hoat-chat">
        <h2>Hoạt chất nào vào được nền nào</h2>
        <p className="small muted">
          Một hoạt chất chỉ vào được nền có đúng pha hoà tan nó, và nền đó phải làm được khoảng pH nó cần.
          Chi tiết nồng độ và bằng chứng ở trang <Link href="/skin-research">Nghiên cứu hồ sơ da</Link>.
        </p>
        <div className="table-wrap">
          <table className="compare-table">
            <thead><tr><th>Hoạt chất</th><th>Hoà tan ở</th><th className="num">pH cần</th><th>Nền dùng được</th></tr></thead>
            <tbody>
              {PICKABLE.map((a) => {
                const fits = BASES.filter((b) => activeFit(b.id, a.id).ok)
                return (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td className="small">{PHASE_NAME[a.phase]}</td>
                    <td className="num">{a.phMin != null ? `${num(a.phMin)}–${num(a.phMax ?? 7)}` : <span className="muted">–</span>}</td>
                    <td className="small">{fits.map((b, i) => <span key={b.id}>{i > 0 && ', '}<Link href={`#${b.id}`}>{b.name.replace(/\s*\(.*\)$/, '')}</Link></span>)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="small muted">
          Vitamin C dạng axit ascorbic không có trong bảng vì cần sản phẩm riêng: pH dưới 3,5, mẻ nhỏ, dùng hết trong 2–4 tuần.
        </p>
      </section>

      <section id="nguon">
        <h2>Cách làm bảng này</h2>
        <p className="small">
          Khoảng % dầu, mức khoá ẩm và vùng da phù hợp của từng dạng bào chế lấy theo tài liệu tổng quan về dạng dùng ngoài da,
          rồi chỉnh theo thực hành pha chế thủ công ở khí hậu Việt Nam. Pha hoà tan và khoảng pH của hoạt chất lấy từ{' '}
          <Link href="/skin-research">bảng hoạt chất</Link> của trang. Đây là gợi ý để bắt đầu, không thay cho việc thử mẫu thật:
          mỗi nền vẫn phải đo pH, theo dõi tách lớp và đổi mùi trong 2–4 tuần.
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

function ResultCard({ x, rank, templates }: { x: BaseScore; rank: number; templates: { slug: string; name: string }[] }) {
  const b = x.base
  const t = templateBySlug(b.example)
  const rows = t ? starterRows(t) : []
  const labHref = t && rows.length ? `/lab?${new URLSearchParams({ src: 'template', f: labParam(rows), pt: t.productType })}` : null
  return (
    <li className="card base-top">
      <div className="base-top-head">
        <span className="base-no" aria-hidden="true">{rank}</span>
        <div>
          <h3 className="m-0"><Link href={`#${b.id}`}>{b.name}</Link></h3>
          <p className="small muted m-0">{b.one}</p>
        </div>
      </div>
      <Feel b={b} />
      <ul className="small tight-list base-pros">{x.pros.slice(0, 4).map((r) => <li key={r}><Icon name="check_circle" /> {r}</li>)}</ul>
      {x.cons.length > 0 && <ul className="small tight-list base-cons">{x.cons.slice(0, 3).map((r) => <li key={r}><Icon name="warning" /> {r}</li>)}</ul>}
      <p className="row wrap-row m-0">
        {labHref && <Link className="btn pill small-btn" href={labHref} rel="nofollow"><Icon name="blender" /> Mở khung trong Phòng pha chế</Link>}
        {t && <Link className="btn secondary pill small-btn" href={`/mau-cong-thuc/${t.slug}`}><Icon name="layers" /> Xem mẫu đầy đủ</Link>}
      </p>
      {templates.length > 1 && <p className="tiny muted m-0">{templates.length} mẫu công thức trong thư viện dùng nền này.</p>}
    </li>
  )
}

/** Loại da mà nền này hợp nhất, cho bảng so sánh */
function bestSkins(b: BaseForm) {
  const best = Math.max(...Object.values(b.skin))
  if (best <= 0) return <span className="muted">tuỳ mục đích dùng</span>
  return Object.entries(b.skin).filter(([, v]) => v === best).map(([k]) => label(SKIN_TYPE, k).toLowerCase()).join(', ')
}
