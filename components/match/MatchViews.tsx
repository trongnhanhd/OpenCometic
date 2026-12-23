'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import Icon, { type IconName } from '@/components/Icon'
import { Chart, Swatch } from '@/components/lab/charts'
import type { TraitNeed, Tier } from '@/lib/ingredient-match'
import { SIGNAL, signalText, type IngSignal } from '@/lib/feedback-insight'

const signed = (x: number) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toLocaleString('vi-VN', { maximumFractionDigits: 1 })
const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

/** Thanh phân kỳ: đặc tính da cần (xanh, phải) và nên tránh (đỏ, trái) theo hồ sơ */
export function NeedsChart({ needs, who }: { needs: TraitNeed[]; who: string }) {
  const maxAbs = Math.max(1, ...needs.map((n) => Math.abs(n.weight)))
  return (
    <Chart
      title="Da bạn cần gì, nên tránh gì"
      sub={<>Trọng số đặc tính cho {who}: theo loại da, pha với da nhạy cảm theo độ nhạy, cộng 4 khi đặc tính giúp vấn đề da bạn chọn.</>}
      legend={<><span><Swatch cls="pos" /> Nên có</span><span><Swatch cls="neg" /> Nên tránh</span><span><span className="need">●</span> Giúp vấn đề da bạn chọn</span></>}
      table={
        <table className="small">
          <thead><tr><th>Đặc tính</th><th className="num">Trọng số</th><th>Giúp vấn đề da</th></tr></thead>
          <tbody>{needs.map((n) => <tr key={n.code}><td>{n.label}</td><td className="num">{signed(n.weight)}</td><td>{n.concerns.join(', ') || '–'}</td></tr>)}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="dbars">
          {needs.map((n) => (
            <div key={n.code} className="dbar-row" {...tip.on(<><strong>{n.label}: {signed(n.weight)}</strong>{n.concerns.length > 0 && <div>Giúp: {n.concerns.join(', ')}</div>}</>)}>
              <span className="dbar-label">{n.label}{n.concerns.length > 0 && <span className="need" title="Giúp vấn đề da bạn chọn"> ●</span>}</span>
              <span className="dbar-track">
                <span className="dbar-axis" aria-hidden />
                <span className={`dbar-fill ${n.weight > 0 ? 'pos' : 'neg'}`}
                  style={n.weight > 0 ? { left: '50%', width: `${(n.weight / maxAbs) * 50}%` } : { right: '50%', width: `${(-n.weight / maxAbs) * 50}%` }} />
              </span>
              <span className="dbar-value">{signed(n.weight)}</span>
            </div>
          ))}
        </div>
      )}
    </Chart>
  )
}

/** Thanh phân kỳ: số công thức không hợp (trái) và hợp (phải) có chứa từng nguyên liệu */
export function FeedbackChart({ rows }: { rows: IngSignal[] }) {
  const max = Math.max(1, ...rows.map((r) => Math.max(r.bad, r.good)))
  return (
    <Chart
      title="Nguyên liệu trong công thức bạn đã thử"
      sub="Mỗi thanh đếm số công thức có nguyên liệu đó: bên trái là công thức bạn thấy không hợp, bên phải là công thức hợp. Nhãn bên cạnh tên là mức nghi ngờ."
      legend={<><span><Swatch cls="neg" /> Công thức không hợp</span><span><Swatch cls="pos" /> Công thức hợp</span></>}
      table={
        <table className="small">
          <thead><tr><th>Nguyên liệu</th><th>Nhận định</th><th className="num">Không hợp</th><th className="num">Hợp</th><th>Chi tiết</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><td>{r.name}</td><td>{SIGNAL[r.signal].icon} {SIGNAL[r.signal].label}</td><td className="num">{r.bad}</td><td className="num">{r.good}</td><td>{signalText(r)}</td></tr>
          ))}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="dbars fb-bars">
          {rows.map((r) => (
            <div key={r.id} className="dbar-row" {...tip.on(
              <>
                <strong>{r.name}</strong> · {SIGNAL[r.signal].label}
                <div>{signalText(r)}</div>
                {r.badTitles.length > 0 && <div>Không hợp: {r.badTitles.join(', ')}</div>}
                {r.goodTitles.length > 0 && <div>Hợp: {r.goodTitles.join(', ')}</div>}
              </>,
            )}>
              <span className="dbar-label">
                <span className={`fb-sig fb-${r.signal}`}><span aria-hidden="true">{SIGNAL[r.signal].icon}</span><span className="sr-only">{SIGNAL[r.signal].label}: </span></span>{' '}
                <Link href={`/ingredients/${r.id}`}>{r.name}</Link>
              </span>
              <span className="dbar-track">
                <span className="dbar-axis" aria-hidden />
                {r.bad > 0 && <span className="dbar-fill neg" style={{ right: '50%', width: `${(r.bad / max) * 50}%` }} />}
                {r.good > 0 && <span className="dbar-fill pos" style={{ left: '50%', width: `${(r.good / max) * 50}%` }} />}
              </span>
              <span className="dbar-value">{r.bad} · {r.good}</span>
            </div>
          ))}
        </div>
      )}
    </Chart>
  )
}

const TIER_ICON: Record<string, IconName> = { top: 'verified', good: 'check_circle', maybe: 'help', avoid: 'close' }

export type MatchRow = {
  id: string; name: string; inci: string; group: string; score: number; tier: Tier; tierLabel: string; tierIcon: string
  usePct: number; range: string; pros: string[]; cons: string[]; concerns: string[]; note?: string
}

/** Danh sách nguyên liệu theo nhóm, điểm hợp da dạng thanh, chọn để mở trong phòng pha chế */
export function MatchList({ groups, rows, labQuery }: { groups: { code: string; name: string }[]; rows: MatchRow[]; labQuery: string }) {
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [showAvoid, setShowAvoid] = useState(false)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const href = useMemo(() => {
    const list = rows.filter((r) => picked.has(r.id))
    const used = list.reduce((s, r) => s + r.usePct, 0)
    const f = [`aqua:${Math.max(0, Math.round((100 - used) * 100) / 100)}`, ...list.map((r) => `${r.id.replace(/^ing_/, '')}:${r.usePct}`)].join(',')
    return `/lab?f=${encodeURIComponent(f)}&pt=leave_on${labQuery}`
  }, [picked, rows, labQuery])
  const trayHref = `/ingredients?tray=${encodeURIComponent(rows.filter((r) => picked.has(r.id)).slice(0, 20).map((r) => r.id.replace(/^ing_/, '')).join(','))}#khay`
  return (
    <>
      <div className="row match-bar">
        <label className="small row"><input type="checkbox" checked={showAvoid} onChange={(e) => setShowAvoid(e.target.checked)} /> Hiện cả nguyên liệu nên tránh</label>
        <span className="small muted">Đã chọn <strong className="mono">{picked.size}</strong></span>
        <Link className={`mini-act big${picked.size ? '' : ' disabled'}`} aria-disabled={!picked.size} href={picked.size ? href : '#'}
          title="Mở nguyên liệu đã chọn trong phòng pha chế" aria-label="Mở nguyên liệu đã chọn trong phòng pha chế"><Icon name="science" /></Link>
        <Link className={`mini-act big${picked.size ? '' : ' disabled'}`} aria-disabled={!picked.size} href={picked.size ? trayHref : '#'}
          title="Cho nguyên liệu đã chọn vào khay" aria-label="Cho nguyên liệu đã chọn vào khay"><Icon name="inventory_2" /></Link>
      </div>
      {groups.map((g) => {
        const all = rows.filter((r) => r.group === g.code && (showAvoid || r.tier !== 'avoid'))
        const list = open.has(g.code) ? all : all.slice(0, 6)
        const hidden = rows.filter((r) => r.group === g.code && r.tier === 'avoid').length
        if (!list.length && !hidden) return null
        return (
          <section key={g.code} className="card match-group">
            <h3 className="mt-0">{g.name}</h3>
            {list.length === 0 && <p className="small muted">Mọi nguyên liệu nhóm này đều nên tránh với hồ sơ của bạn.</p>}
            <ul className="match-list">
              {list.map((r) => (
                <li key={r.id} className={`mtier-${r.tier}`}>
                  <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Chọn ${r.name}`} disabled={r.tier === 'avoid'} />
                  <div className="match-main">
                    <div className="row match-head">
                      <Link href={`/ingredients/${r.id}`} className="match-name">{r.name}</Link>
                      <span className={`match-tier mtier-${r.tier}`}><Icon name={TIER_ICON[r.tier]} /> {r.tierLabel}</span>
                      {r.concerns.length > 0 && <span className="tiny chip">giúp {r.concerns.join(', ')}</span>}
                    </div>
                    <div className="tiny muted">{r.inci} · thường dùng {r.range} · chấm ở {vn(r.usePct)}%</div>
                    {(r.pros.length > 0 || r.cons.length > 0 || r.note) && (
                      <div className="tiny match-why">
                        {r.pros.length > 0 && <span className="pro">+ {r.pros.join(', ')}</span>}
                        {r.cons.length > 0 && <span className="con">− {r.cons.join(', ')}</span>}
                        {r.note && <span className="muted">{r.note}</span>}
                      </div>
                    )}
                  </div>
                  <div className="match-score" role="img" aria-label={`Điểm hợp da ${r.score}/100`}>
                    <span className="match-track"><span className="match-fill" style={{ width: `${r.score}%` }} /></span>
                    <span className="mono small">{r.score}</span>
                  </div>
                </li>
              ))}
            </ul>
            {all.length > list.length && (
              <button type="button" className="more-btn" onClick={() => setOpen((o) => new Set(o).add(g.code))}
                title={`Xem thêm ${all.length - list.length} nguyên liệu nhóm ${g.name.toLowerCase()}`}>
                <Icon name="add_circle" /> <span className="mono">{all.length - list.length}</span>
              </button>
            )}
          </section>
        )
      })}
    </>
  )
}
