'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { Chart, Swatch } from '@/components/lab/charts'
import { GROUP_IDS, GROUP_LABEL, findActives, type ActiveCompare, type ActiveGroup, type ActiveInfo, type BaseActiveRow } from '@/lib/base-compare'

const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const bare = (n: string) => n.replace(/\s*\(.*\)$/, '')
const pct1 = (x: number | null) => (x == null ? '–' : `${vn(x * 100, 0)}%`)

/** Ô tìm hoạt chất: lọc ngay khi gõ, không cần bấm tìm; không có JavaScript thì hiện cả danh mục */
export function ActiveSearch({ items, current, qs }: { items: ActiveInfo[]; current: string | null; qs: string }) {
  const [q, setQ] = useState('')
  const href = (id: string) => `/nen?${qs ? `${qs}&` : ''}hc=${id}#so-nen`
  const found = useMemo(() => findActives(items, q), [items, q])
  const groups = GROUP_IDS.map((g) => [g, found.filter((a) => a.group === g)] as [ActiveGroup, ActiveInfo[]]).filter(([, xs]) => xs.length > 0)
  return (
    <div className="act-search">
      <label className="act-field">
        <Icon name="search" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Tìm trong ${items.length} hoạt chất: niacinamide, BHA, retinol, ceramide…`}
          aria-label="Tìm hoạt chất để so sánh giữa các nền"
        />
        {q && <button type="button" className="link-btn small" onClick={() => setQ('')}>Xoá</button>}
      </label>
      {found.length === 0 ? (
        <p className="small muted m-0">Không có hoạt chất nào khớp “{q}”. Thử tên tiếng Anh (INCI) hoặc tên nhóm, ví dụ “AHA”, “peptide”.</p>
      ) : (
        <div className="act-groups">
          {groups.map(([g, xs]) => (
            <div key={g} className="act-group">
              <h3 className="tiny muted m-0">{GROUP_LABEL[g]}</h3>
              <div className="act-list">
                {xs.map((a) => (
                  <Link key={a.id} href={href(a.id)} className={`chip${a.id === current ? ' is-on' : ''}`} aria-current={a.id === current ? 'true' : undefined}>
                    {bare(a.name)}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Biểu đồ cột ngang: cùng một hoạt chất, mỗi nền đưa vào da được bao nhiêu */
export function BaseActiveChart({ cmp }: { cmp: ActiveCompare }) {
  const { active, rows, best } = cmp
  const hasIndex = rows.some((r) => r.index != null)
  // Gộp các nền không mang được theo cùng một lý do, để không lặp lại một câu bảy lần
  const offs = [...rows.filter((r) => !r.ok).reduce((m, r) => m.set(r.why!, [...(m.get(r.why!) ?? []), bare(r.base.name)]), new Map<string, string[]>())]
  const at = (v: number) => `calc(var(--lab-label) + (100% - var(--lab-label) - var(--lab-value)) * ${v / 100})`
  return (
    <Chart
      id="bieu-do-nen"
      title={`Đưa ${bare(active.name)} vào da: so giữa ${rows.length} dạng nền`}
      sub={
        <>
          Thang 0–100 tính từ phương trình Potts–Guy cho khối lượng phân tử {active.perm ? vn(active.perm.mw, 0) : '?'} Da và logP{' '}
          {active.perm ? vn(active.perm.logp, 2) : '?'}, nhân với nồng độ dùng được trong nền, tỷ lệ axit tự do ở pH nền đặt được
          và hệ số nền. Vạch 30 và 55 là ranh giới “thấm ít”, “thấm khá” và “thấm tốt”. Con số để so các nền với nhau, không phải
          lượng hoạt chất thật vào da.
        </>
      }
      legend={
        <>
          <span><Swatch cls="s1" /> Nền vào da nhiều nhất</span>
          <span><Swatch cls="band" /> Các nền còn lại</span>
          <span><Icon name="close" /> Nền không mang được hoạt chất này</span>
        </>
      }
      table={
        <table className="compare-table small">
          <thead>
            <tr><th>Dạng nền</th><th className="num">Vào da</th><th className="num">Liều</th><th className="num">pH đặt</th><th className="num">Axit tự do</th><th className="num">Hệ số nền</th><th>Giữ hoạt tính</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.base.id}>
                <td>{r.base.name}</td>
                <td className="num">{r.ok ? (r.index ?? 'bề mặt') : '–'}</td>
                <td className="num">{r.ok ? `${vn(r.dose, 2)}%` : '–'}</td>
                <td className="num">{!r.ok ? '–' : r.ph == null ? 'không đo' : vn(r.ph)}</td>
                <td className="num">{r.ok ? pct1(r.freeAcid) : '–'}</td>
                <td className="num">{r.ok ? `×${vn(r.vehicle, 2)}` : '–'}</td>
                <td>{r.ok ? r.keep.text : r.why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      {(tip) => (
        <>
          <div className="hbars">
            {hasIndex && [30, 55].map((t) => (
              <span key={t} className="hbars-rule" style={{ left: at(t) }} aria-hidden><span>{t}</span></span>
            ))}
            {rows.filter((r) => r.ok).map((r) => (
              <div key={r.base.id} className={`hbar-row${r.base.id === best?.base.id ? ' is-mine' : ''}`} {...tip.on(<RowTip r={r} />)}>
                <span className="hbar-label">{bare(r.base.name)}</span>
                <span className="hbar-track">
                  {r.index != null
                    ? <span className="hbar-fill" style={{ width: `${Math.max(1.5, r.index)}%` }} />
                    : <span className="tiny muted">nằm trên bề mặt da, không tính được chỉ số thấm</span>}
                </span>
                <span className="hbar-value small">{r.index ?? '–'}</span>
              </div>
            ))}
          </div>
          {offs.length > 0 && (
            <div className="hbar-offs">
              <p className="tiny muted m-0">Không mang được {bare(active.name)}:</p>
              {offs.map(([why, names]) => (
                <p key={why} className="hbar-off tiny muted m-0">
                  <Icon name="close" /> <span><strong>{names.join(', ')}</strong>: {why.charAt(0).toLowerCase() + why.slice(1)}</span>
                </p>
              ))}
            </div>
          )}
        </>
      )}
    </Chart>
  )
}

function RowTip({ r }: { r: BaseActiveRow }) {
  return (
    <>
      <strong>{r.base.name}</strong>
      {r.ok ? (
        <>
          {r.index != null && <><br />Vào da {r.index}/100 ở liều {vn(r.dose, 2)}%</>}
          {r.ph != null && <><br />pH đặt được: {vn(r.ph)}{r.freeAcid != null && ` · axit tự do ${pct1(r.freeAcid)}`}</>}
          {r.vehicleWhy.length > 0 && <><br />Hệ số nền ×{vn(r.vehicle, 2)}: {r.vehicleWhy.join('; ')}</>}
          {r.doseWhy && <><br />Liều: {r.doseWhy}</>}
          {r.note && <><br />{r.note}</>}
          <br />{r.keep.text}
        </>
      ) : <><br />{r.why}</>}
    </>
  )
}

/** Bảng chi tiết dưới biểu đồ: mỗi nền một dòng, nói rõ cách làm và điểm đánh đổi */
export function BaseActiveCards({ cmp, labHrefs }: { cmp: ActiveCompare; labHrefs: Record<string, string> }) {
  const [all, setAll] = useState(false)
  const rows = all ? cmp.rows : cmp.ok.slice(0, 3)
  return (
    <div className="base-cmp-list">
      <ol className="plain-list base-cards">
        {rows.map((r, i) => {
          const href = labHrefs[r.base.id] ?? null
          return (
            <li key={r.base.id} className="card base-top">
              <div className="base-top-head">
                <span className="base-no" aria-hidden="true">{r.ok ? i + 1 : '–'}</span>
                <div>
                  <h4 className="m-0"><Link href={`#${r.base.id}`}>{r.base.name}</Link></h4>
                  <p className="small muted m-0">{r.base.one}</p>
                </div>
              </div>
              {r.ok ? (
                <ul className="plain-list tight-list small base-cmp-facts">
                  <li><Icon name="science" /> <span>Dùng <strong>{vn(r.dose, 2)}%</strong>{r.doseWhy && <span className="muted"> ({r.doseWhy})</span>}</span></li>
                  <li><Icon name="water_drop" /> <span>{r.ph == null ? 'Nền khan, không đo pH' : <>pH <strong>{vn(r.ph)}</strong>{r.freeAcid != null && <>, axit tự do {pct1(r.freeAcid)}</>}</>}</span></li>
                  <li><Icon name="timeline" /> <span>Vào da {r.index == null ? 'ở bề mặt da' : <strong>{r.index}/100</strong>}{r.vehicleWhy.length > 0 && <span className="muted"><br />Hệ số nền ×{vn(r.vehicle, 2)}: {r.vehicleWhy.join('; ')}</span>}</span></li>
                  <li className={r.keep.level === 'warn' ? 'warn-text' : undefined}><Icon name={r.keep.level === 'warn' ? 'warning' : 'schedule'} /> <span>{r.keep.text}</span></li>
                  {r.note && <li><Icon name="handyman" /> <span>{r.note}</span></li>}
                  {r.tips.slice(0, 2).map((t) => <li key={t} className="muted"><Icon name="lightbulb" /> <span>{t}</span></li>)}
                </ul>
              ) : (
                <p className="small warn-text m-0"><Icon name="close" /> {r.why}</p>
              )}
              {r.ok && href && (
                <p className="row wrap-row m-0">
                  <Link className="btn pill small-btn" href={href} rel="nofollow"><Icon name="blender" /> Mở khung nền này trong Phòng pha chế</Link>
                </p>
              )}
            </li>
          )
        })}
      </ol>
      <button type="button" className="link-btn" onClick={() => setAll(!all)} aria-expanded={all}>
        {all ? 'Thu gọn, chỉ xem 3 nền hợp nhất' : `Xem cả ${cmp.rows.length} dạng nền, kể cả nền không mang được`}
      </button>
    </div>
  )
}
