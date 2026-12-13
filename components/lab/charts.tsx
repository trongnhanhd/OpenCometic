'use client'

import { useState, type ReactNode } from 'react'
import { SKIN_TYPE, label } from '@/lib/labels'
import { verdictClass } from '@/lib/skin'
import { EVIDENCE } from '@/lib/skin-research'
import { skinVerdict, type ActiveDose, type Contribution, type PhBand, type SkinResult, type TraitDose } from '@/lib/lab'

const vn = (x: number, d = 2) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const signed = (x: number) => (x > 0 ? '+' : x < 0 ? '−' : '') + vn(Math.abs(x), 1)

/** Khung biểu đồ: tiêu đề, phụ đề, chú giải, tooltip khi rê chuột hoặc focus, và bảng số liệu thay thế. */
export function Chart(props: { title: string; sub?: ReactNode; legend?: ReactNode; table: ReactNode; children: (tip: TipApi) => ReactNode; id?: string }) {
  const [tip, setTip] = useState<{ x: number; y: number; body: ReactNode } | null>(null)
  const api: TipApi = {
    on: (body) => ({
      onMouseMove: (e) => {
        const box = (e.currentTarget.closest('.viz') as HTMLElement).getBoundingClientRect()
        setTip({ x: e.clientX - box.left, y: e.clientY - box.top, body })
      },
      onMouseLeave: () => setTip(null),
      onFocus: (e) => {
        const box = (e.currentTarget.closest('.viz') as HTMLElement).getBoundingClientRect()
        const r = e.currentTarget.getBoundingClientRect()
        setTip({ x: r.left - box.left + r.width / 2, y: r.top - box.top, body })
      },
      onBlur: () => setTip(null),
      tabIndex: 0,
    }),
  }
  return (
    <section className="card viz" id={props.id}>
      <h3 className="viz-title">{props.title}</h3>
      {props.sub && <p className="viz-sub">{props.sub}</p>}
      {props.legend && <div className="viz-legend">{props.legend}</div>}
      <div className="viz-plot">{props.children(api)}</div>
      {tip && (
        <div className="viz-tip" role="tooltip" style={{ left: tip.x, top: tip.y }}>
          {tip.body}
        </div>
      )}
      <details className="viz-table">
        <summary>Xem dạng bảng</summary>
        {props.table}
      </details>
    </section>
  )
}
type TipHandlers = {
  onMouseMove: (e: React.MouseEvent<Element>) => void
  onMouseLeave: () => void
  onFocus: (e: React.FocusEvent<Element>) => void
  onBlur: () => void
  tabIndex: number
}
export type TipApi = { on: (body: ReactNode) => TipHandlers }

export const Swatch = ({ cls }: { cls: string }) => <span className={`viz-swatch ${cls}`} aria-hidden />

// ---------------------------------------------------------------------------
// 1. Điểm 5 loại da, có vạch ngưỡng 50/65/80
// ---------------------------------------------------------------------------
export function SkinScoreBars({ scores, mine }: { scores: SkinResult[]; mine: string }) {
  return (
    <Chart
      title="Điểm theo loại da"
      sub="Thang 5–98. Vạch dọc là ngưỡng: 50 cân nhắc, 65 phù hợp, 80 rất phù hợp. Cột đậm là loại da trong hồ sơ."
      table={
        <table className="compare-table small">
          <thead><tr><th>Loại da</th><th className="num">Điểm</th><th>Đánh giá</th></tr></thead>
          <tbody>{scores.map((s) => <tr key={s.skin_type}><td>{label(SKIN_TYPE, s.skin_type)}</td><td className="num">{s.score}</td><td>{skinVerdict(s.score)}</td></tr>)}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="hbars">
          {[50, 65, 80].map((t) => <span key={t} className="hbars-rule" style={{ left: `calc(var(--lab-label) + (100% - var(--lab-label) - var(--lab-value)) * ${t / 100})` }} aria-hidden><span>{t}</span></span>)}
          {scores.map((s) => {
            const top = [...s.contributions].sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts)).slice(0, 3)
            return (
              <div key={s.skin_type} className={`hbar-row${s.skin_type === mine ? ' is-mine' : ''}`} {...tip.on(
                <>
                  <strong>{label(SKIN_TYPE, s.skin_type)}: {s.score}</strong> · {skinVerdict(s.score)}
                  {top.length > 0 && <div>Ảnh hưởng lớn nhất: {top.map((c) => `${c.label.toLowerCase()} ${signed(c.pts)}`).join('; ')}</div>}
                </>,
              )}>
                <span className="hbar-label">{label(SKIN_TYPE, s.skin_type)}{s.skin_type === mine && <span className="muted"> (bạn)</span>}</span>
                <span className="hbar-track"><span className="hbar-fill" style={{ width: `${s.score}%` }} /></span>
                <span className={`hbar-value fit-verdict ${verdictClass(s.score)}`}>{s.score}</span>
              </div>
            )
          })}
        </div>
      )}
    </Chart>
  )
}

// ---------------------------------------------------------------------------
// 2. Đóng góp điểm (cột phân kỳ quanh 0, gốc 60)
// ---------------------------------------------------------------------------
export function ContributionChart({ scores, initial }: { scores: SkinResult[]; initial: string }) {
  const [st, setSt] = useState(initial)
  const cur = scores.find((s) => s.skin_type === st) ?? scores[0]
  const rows = cur.contributions
  const maxAbs = Math.max(4, ...rows.map((r) => Math.abs(r.pts)))
  return (
    <Chart
      title="Vì sao có số điểm này"
      sub={<>Điểm bắt đầu từ 60, cộng trừ theo từng đặc tính của thành phần. Tổng: 60 {signed(rows.reduce((s, r) => s + r.pts, 0))} = <strong>{cur.score}</strong> (giới hạn 5–98).</>}
      legend={<><span><Swatch cls="pos" /> Cộng điểm</span><span><Swatch cls="neg" /> Trừ điểm</span></>}
      table={
        <table className="compare-table small">
          <thead><tr><th>Đặc tính</th><th>Từ nguyên liệu</th><th className="num">Điểm</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.code}><td>{r.label}</td><td>{r.names || '–'}</td><td className="num">{signed(r.pts)}</td></tr>)}</tbody>
        </table>
      }
    >
      {(tip) => (
        <>
          <nav className="viz-tabs" aria-label="Chọn loại da">
            {scores.map((s) => (
              <button key={s.skin_type} type="button" className={s.skin_type === st ? 'on' : ''} aria-pressed={s.skin_type === st} onClick={() => setSt(s.skin_type)}>
                {label(SKIN_TYPE, s.skin_type)}
              </button>
            ))}
          </nav>
          {rows.length === 0 ? <p className="muted small">Chưa có đặc tính nào ảnh hưởng tới loại da này.</p> : (
            <div className="dbars">
              {rows.map((r: Contribution) => (
                <div key={r.code} className="dbar-row" {...tip.on(<><strong>{r.label}: {signed(r.pts)} điểm</strong>{r.names && <div>Từ: {r.names}</div>}</>)}>
                  <span className="dbar-label">{r.label}</span>
                  <span className="dbar-track">
                    <span className="dbar-axis" aria-hidden />
                    <span
                      className={`dbar-fill ${r.pts > 0 ? 'pos' : 'neg'}`}
                      style={r.pts > 0 ? { left: '50%', width: `${(r.pts / maxAbs) * 50}%` } : { right: '50%', width: `${(-r.pts / maxAbs) * 50}%` }}
                    />
                  </span>
                  <span className="dbar-value">{signed(r.pts)}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </Chart>
  )
}

// ---------------------------------------------------------------------------
// 3. Liều đặc tính (0–100%), đánh dấu đặc tính hồ sơ cần
// ---------------------------------------------------------------------------
export function TraitDoseChart({ doses, needed }: { doses: TraitDose[]; needed: Record<string, string[]> }) {
  return (
    <Chart
      title="Mức đặc tính trong công thức"
      sub="100% là liều cho tác dụng đầy đủ của đặc tính đó. Dấu ★ là đặc tính giúp vấn đề da trong hồ sơ."
      table={
        <table className="compare-table small">
          <thead><tr><th>Đặc tính</th><th className="num">Mức</th><th>Từ nguyên liệu</th><th>Vấn đề da</th></tr></thead>
          <tbody>{doses.map((d) => <tr key={d.code}><td>{d.name_vi}</td><td className="num">{Math.round(d.dose * 100)}%</td><td>{d.names}</td><td>{needed[d.code]?.join(', ') ?? ''}</td></tr>)}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="hbars compact">
          {doses.map((d) => (
            <div key={d.code} className="hbar-row" {...tip.on(<><strong>{d.name_vi}: {Math.round(d.dose * 100)}%</strong><div>Từ: {d.names}</div>{needed[d.code] && <div>Giúp: {needed[d.code].join(', ')}</div>}</>)}>
              <span className="hbar-label">{needed[d.code] && <span className="need" aria-label="cần cho hồ sơ">★ </span>}{d.name_vi}</span>
              <span className="hbar-track"><span className="hbar-fill" style={{ width: `${d.dose * 100}%` }} /></span>
              <span className="hbar-value">{Math.round(d.dose * 100)}%</span>
            </div>
          ))}
        </div>
      )}
    </Chart>
  )
}

// ---------------------------------------------------------------------------
// 4. Liều hoạt chất: khoảng hiệu quả, mức hiện tại, giới hạn EU
// ---------------------------------------------------------------------------
const STATUS_TEXT: Record<ActiveDose['status'], string> = { below: 'Dưới mức hiệu quả', in: 'Trong khoảng hiệu quả', above: 'Trên khoảng khuyến nghị', over_limit: 'Vượt giới hạn EU' }
export function ActiveDoseChart({ doses }: { doses: ActiveDose[] }) {
  return (
    <Chart
      title="Liều hoạt chất"
      sub="Mỗi dòng có thang riêng. Dải nhạt là khoảng nồng độ hiệu quả, chấm là mức bạn đang dùng, vạch đỏ là giới hạn pháp lý EU."
      legend={<><span><Swatch cls="band" /> Khoảng hiệu quả</span><span><Swatch cls="dot" /> Mức hiện tại</span><span><Swatch cls="limit" /> Giới hạn EU</span></>}
      table={
        <table className="compare-table small">
          <thead><tr><th>Hoạt chất</th><th className="num">Đang dùng</th><th className="num">Hiệu quả</th><th className="num">Giới hạn EU</th><th>Bằng chứng</th><th>Trạng thái</th></tr></thead>
          <tbody>{doses.map((d) => <tr key={d.active.id}><td>{d.active.name}</td><td className="num">{vn(d.pct)}%</td><td className="num">{vn(d.active.min)}–{vn(d.active.max)}%</td><td className="num">{d.limit != null ? `${vn(d.limit)}%` : '–'}</td><td>{EVIDENCE[d.active.evidence]}</td><td>{STATUS_TEXT[d.status]}</td></tr>)}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="bullets">
          {doses.map((d) => {
            const top = Math.max(d.active.max, d.limit ?? 0, d.pct) * 1.25
            const at = (x: number) => `${(x / top) * 100}%`
            return (
              <div key={d.active.id} className="bullet-row" {...tip.on(
                <><strong>{d.active.name}</strong><div>Đang dùng {vn(d.pct)}% · hiệu quả {vn(d.active.min)}–{vn(d.active.max)}%{d.limit != null && ` · EU tối đa ${vn(d.limit)}%`}</div><div>{STATUS_TEXT[d.status]}. {EVIDENCE[d.active.evidence]}.</div></>,
              )}>
                <span className="bullet-label">{d.active.name}<span className={`bullet-status st-${d.status}`}>{STATUS_TEXT[d.status]}</span></span>
                <span className="bullet-track">
                  <span className="bullet-band" style={{ left: at(d.active.min), width: `${((d.active.max - d.active.min) / top) * 100}%` }} />
                  {d.limit != null && <span className="bullet-limit" style={{ left: at(d.limit) }} />}
                  <span className="bullet-dot" style={{ left: at(d.pct) }} />
                  <span className="bullet-ticks" aria-hidden><span>0</span><span>{vn(top, 2)}%</span></span>
                </span>
                <span className="bullet-value">{vn(d.pct)}%</span>
              </div>
            )
          })}
        </div>
      )}
    </Chart>
  )
}

// ---------------------------------------------------------------------------
// 5. Cửa sổ pH
// ---------------------------------------------------------------------------
const PH_LO = 2.5
const PH_HI = 8
export function PhWindowChart({ bands, window, ph }: { bands: PhBand[]; window: [number, number] | null; ph: number | null }) {
  const at = (x: number) => `${((Math.min(PH_HI, Math.max(PH_LO, x)) - PH_LO) / (PH_HI - PH_LO)) * 100}%`
  const ticks = [3, 4, 5, 6, 7, 8]
  return (
    <Chart
      title="Cửa sổ pH"
      sub={window
        ? <>Khoảng pH chung của các hoạt chất: <strong>{vn(window[0])}–{vn(window[1])}</strong>{ph != null && <>; pH bạn nhập: <strong>{vn(ph)}</strong></>}.</>
        : <>Các hoạt chất <strong>không có pH chung</strong>: ở pH nào cũng có hoạt chất kém hiệu quả.</>}
      legend={<><span><Swatch cls="band" /> Khoảng pH của hoạt chất</span>{window && <span><Swatch cls="window" /> Khoảng chung</span>}{ph != null && <span><Swatch cls="ph" /> pH dự kiến</span>}</>}
      table={
        <table className="compare-table small">
          <thead><tr><th>Hoạt chất</th><th className="num">pH thấp nhất</th><th className="num">pH cao nhất</th><th>pH dự kiến</th></tr></thead>
          <tbody>{bands.map((b) => <tr key={b.active.id}><td>{b.active.name}</td><td className="num">{vn(b.lo)}</td><td className="num">{vn(b.hi)}</td><td>{ph == null ? '–' : ph >= b.lo && ph <= b.hi ? 'Trong khoảng' : 'Ngoài khoảng'}</td></tr>)}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="phchart">
          <div className="ph-plot">
            <div className="ph-overlay" aria-hidden>
              {window && <span className="ph-window" style={{ left: at(window[0]), width: `calc(${at(window[1])} - ${at(window[0])})` }} />}
              {ph != null && <span className="ph-line" style={{ left: at(ph) }}><span>pH {vn(ph)}</span></span>}
            </div>
            {bands.map((b) => {
              const ok = ph == null || (ph >= b.lo && ph <= b.hi)
              return (
                <div key={b.active.id} className="ph-row" {...tip.on(<><strong>{b.active.name}</strong><div>Hiệu quả ở pH {vn(b.lo)}–{vn(b.hi)}</div>{ph != null && <div>{ok ? 'pH dự kiến nằm trong khoảng' : 'pH dự kiến nằm ngoài khoảng'}</div>}</>)}>
                  <span className="ph-label">{b.active.name}</span>
                  <span className="ph-track"><span className={`ph-band${ok ? '' : ' off'}`} style={{ left: at(b.lo), width: `calc(${at(b.hi)} - ${at(b.lo)})` }} /></span>
                </div>
              )
            })}
          </div>
          <div className="ph-axis" aria-hidden>
            <span className="ph-label" />
            <span className="ph-ticks">{ticks.map((t) => <span key={t} style={{ left: at(t) }}>{t}</span>)}</span>
          </div>
        </div>
      )}
    </Chart>
  )
}

// ---------------------------------------------------------------------------
// 6. Thành phần theo nhóm chức năng (cột chồng 100%)
// ---------------------------------------------------------------------------
export function CompositionBar({ groups }: { groups: { code: string; name: string; pct: number; names: string[]; total: number }[] }) {
  const total = groups[0]?.total ?? 0
  return (
    <Chart
      title="Cấu trúc công thức"
      sub={`Tỷ lệ theo nhóm chức năng, trên tổng ${vn(total)}%.`}
      legend={groups.map((g) => <span key={g.code}><Swatch cls={`g-${g.code}`} /> {g.name} {vn(g.pct, 1)}%</span>)}
      table={
        <table className="compare-table small">
          <thead><tr><th>Nhóm</th><th className="num">%</th><th>Nguyên liệu</th></tr></thead>
          <tbody>{groups.map((g) => <tr key={g.code}><td>{g.name}</td><td className="num">{vn(g.pct)}</td><td>{g.names.join(', ')}</td></tr>)}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="comp-stack">
          {groups.map((g) => (
            <span key={g.code} className={`stack-seg g-${g.code}`} style={{ flexGrow: g.pct }} {...tip.on(<><strong>{g.name}: {vn(g.pct)}%</strong><div>{g.names.join(', ')}</div></>)}>
              {g.pct / Math.max(total, 1) >= 0.08 && <span className="stack-lbl">{vn(g.pct, 0)}%</span>}
            </span>
          ))}
        </div>
      )}
    </Chart>
  )
}
