'use client'

import { useMemo, useState } from 'react'
import Link from '@/components/Link'
import { useRouter } from 'next/navigation'
import Icon from '@/components/Icon'
import { Chart, Swatch } from '@/components/lab/charts'
import { GROUP_IDS, GROUP_LABEL, findActives, type ActiveCompare, type ActiveGroup, type ActiveInfo, type BaseActiveRow } from '@/lib/base-compare'

const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const bare = (n: string) => n.replace(/\s*\(.*\)$/, '')
const pct1 = (x: number | null) => (x == null ? '–' : `${vn(x * 100, 0)}%`)

/**
 * Ô tìm hoạt chất: lọc ngay khi gõ. Chưa gõ gì thì chỉ hiện vài hoạt chất hay dùng,
 * cả danh mục nằm trong phần gập để trang không bị dài.
 */
export function ActiveSearch({ items, current, qs, popular = [] }: { items: ActiveInfo[]; current: ActiveInfo | null; qs: string; popular?: string[] }) {
  const [q, setQ] = useState('')
  const router = useRouter()
  const href = (id: string) => `/nen?${qs ? `${qs}&` : ''}hc=${id}#ket-qua`
  const found = useMemo(() => (q.trim() ? findActives(items, q) : []), [items, q])
  const quick = popular.map((id) => items.find((a) => a.id === id)).filter((a): a is ActiveInfo => !!a)
  return (
    <div className="act-search">
      <label className="act-field">
        <Icon name="search" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            // Gõ xong bấm Enter là đi thẳng tới hoạt chất khớp đầu tiên, không gửi biểu mẫu hồ sơ da
            if (e.key !== 'Enter') return
            e.preventDefault()
            if (found[0]) router.push(href(found[0].id))
          }}
          placeholder={`Tìm trong ${items.length} hoạt chất: niacinamide, BHA, retinol, ceramide…`}
          aria-label="Tìm hoạt chất để so sánh giữa các dạng nền"
        />
        {q && <button type="button" className="small link-btn" onClick={() => setQ('')}>Xoá</button>}
      </label>

      {q.trim() ? (
        found.length === 0 ? (
          <p className="small muted m-0">Không có hoạt chất nào khớp “{q}”. Thử tên tiếng Anh (INCI) hoặc tên nhóm: AHA, vitamin C, peptide.</p>
        ) : (
          <Groups items={found} current={current} href={href} note={`${found.length} hoạt chất khớp`} />
        )
      ) : (
        <>
          {current ? (
            <p className="small m-0">
              Đang so <strong>{bare(current.name)}</strong> trên cả 14 nền.{' '}
              <Link href={`/nen${qs ? `?${qs}` : ''}#ket-qua`} className="link-btn">Bỏ chọn</Link>
            </p>
          ) : (
            <div className="act-list">
              <span className="tiny muted">Hay dùng:</span>
              {quick.map((a) => <Link key={a.id} href={href(a.id)} className="chip">{bare(a.name)}</Link>)}
            </div>
          )}
          <details className="act-all">
            <summary className="link-btn">Xem cả {items.length} hoạt chất theo nhóm</summary>
            <Groups items={items} current={current} href={href} />
          </details>
        </>
      )}
    </div>
  )
}

function Groups({ items, current, href, note }: { items: ActiveInfo[]; current: ActiveInfo | null; href: (id: string) => string; note?: string }) {
  const groups = GROUP_IDS.map((g) => [g, items.filter((a) => a.group === g)] as [ActiveGroup, ActiveInfo[]]).filter(([, xs]) => xs.length > 0)
  return (
    <div className="act-groups">
      {note && <p className="tiny muted m-0">{note}</p>}
      {groups.map(([g, xs]) => (
        <div key={g} className="act-group">
          <h3 className="tiny muted m-0">{GROUP_LABEL[g]}</h3>
          <div className="act-list">
            {xs.map((a) => (
              <Link key={a.id} href={href(a.id)} className={`chip${a.id === current?.id ? ' is-on' : ''}`} aria-current={a.id === current?.id ? 'true' : undefined}>
                {bare(a.name)}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/** Biểu đồ cột ngang: cùng một hoạt chất, mỗi nền đưa vào da được bao nhiêu */
export function BaseActiveChart({ cmp, fit = [] }: { cmp: ActiveCompare; fit?: string[] }) {
  const { active, rows, best } = cmp
  const hasIndex = rows.some((r) => r.index != null)
  // Hoạt chất gần như không qua lớp sừng: vẽ cột không nói lên gì, thay bằng một câu
  const flat = !rows.some((r) => (r.index ?? 0) >= 5)
  const at = (v: number) => `calc(var(--lab-label) + (100% - var(--lab-label) - var(--lab-value)) * ${v / 100})`
  const offs = [...rows.filter((r) => !r.ok).reduce((m, r) => m.set(r.why!, [...(m.get(r.why!) ?? []), bare(r.base.name)]), new Map<string, string[]>())]
  return (
    <Chart
      id="bieu-do-nen"
      title={`Đưa ${bare(active.name)} vào da: so giữa ${rows.length} dạng nền`}
      sub={
        active.perm ? (
          <>
            Thang 0–100 tính từ phương trình Potts–Guy cho khối lượng phân tử {vn(active.perm.mw, 0)} Da và logP{' '}
            {vn(active.perm.logp, 2)}, nhân với nồng độ dùng được trong nền, tỷ lệ axit tự do ở pH nền đặt được
            và hệ số nền. Vạch 30 và 55 là ranh giới “thấm ít”, “thấm khá” và “thấm tốt”. Con số để so các nền với nhau,
            không phải lượng hoạt chất thật vào da.
          </>
        ) : (
          <>
            Chưa có khối lượng phân tử và logP cho chất này nên không tính được thang thấm 0–100. Bảng dưới vẫn cho biết
            nền nào mang được chất, dùng ở nồng độ nào, pH đặt được bao nhiêu và giữ hoạt tính ra sao.
          </>
        )
      }
      legend={
        <>
          <span><Swatch cls="s1" /> Nền vào da nhiều nhất</span>
          <span><Swatch cls="band" /> Các nền còn lại</span>
          {fit.length > 0 && <span><Icon name="face" /> Hợp hồ sơ da của bạn</span>}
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
          {flat ? (
            <p className="small muted m-0">
              {hasIndex
                ? `Ở nền nào ${bare(active.name)} cũng dưới 5/100: phân tử này gần như không qua lớp sừng.`
                : active.perm
                  ? `${bare(active.name)} là phân tử quá lớn, ở nền nào cũng nằm lại trên bề mặt da.`
                  : `Chưa có số liệu phân tử cho ${bare(active.name)} nên chưa tính được độ thấm.`}{' '}
              Khác biệt giữa các nền vì thế nằm ở cảm giác, độ bền và loại da hợp, không ở độ thấm.
              Số liệu từng nền vẫn có trong bảng dưới.
            </p>
          ) : (
          <div className="hbars">
            {hasIndex && [30, 55].map((t) => (
              <span key={t} className="hbars-rule" style={{ left: at(t) }} aria-hidden><span>{t}</span></span>
            ))}
            {rows.filter((r) => r.ok).map((r) => (
              <div key={r.base.id} className={`hbar-row${r.base.id === best?.base.id ? ' is-mine' : ''}`} {...tip.on(<RowTip r={r} />)}>
                <span className="hbar-label">
                  {bare(r.base.name)}
                  {fit.includes(r.base.id) && <Icon name="face" label="Hợp hồ sơ da của bạn" />}
                </span>
                <span className="hbar-track">
                  {r.index != null
                    ? <span className="hbar-fill" style={{ width: `${Math.max(1.5, r.index)}%` }} />
                    : <span className="tiny muted">nằm trên bề mặt da, không tính được chỉ số thấm</span>}
                </span>
                <span className="hbar-value small">{r.index ?? '–'}</span>
              </div>
            ))}
          </div>
          )}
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
