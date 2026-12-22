'use client'

import { useMemo, useState } from 'react'
import type { LabIngredient, Merged, ProductType } from '@/lib/lab'
import { GOALS, SENSORY, TARGET, absorption, checks, sensory, suggestions, type Goal, type OptInput } from '@/lib/optimize'
import { PermeationChart, SensoryChart } from '@/components/optimize/OptimizeCharts'

const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const LEVEL = {
  serious: { icon: '✕', label: 'Cần sửa', cls: 'sev-serious' },
  warning: { icon: '!', label: 'Nên sửa', cls: 'sev-warning' },
  info: { icon: 'i', label: 'Gợi ý', cls: 'sev-info' },
  good: { icon: '✓', label: 'Đạt', cls: 'sev-good' },
} as const
const WATERY = new Set(['ing_aqua', 'ing_aloe', 'ing_witch_hazel'])

/** Cảm giác trên da, độ phủ chức năng, gợi ý sửa và khả năng thấm, cập nhật theo công thức đang soạn trong phòng pha chế */
export default function LabFeel(props: {
  items: Merged[]
  pt: ProductType
  ph: number | null
  ingredients: LabIngredient[]
  initialGoal: Goal
  onApply: (list: { id: string; pct: number }[]) => void
  /** áp dụng / xem trước gợi ý chỉ dành cho gói Pro */
  pro: boolean
}) {
  const [goal, setGoal] = useState<Goal>(props.initialGoal)
  const [preview, setPreview] = useState<string | null>(null)
  const cat = useMemo(() => new Map(props.ingredients.map((i) => [i.id, { id: i.id, name: i.name_vi, functions: i.functions, phase_hint: i.phase_hint, typical_min: i.typical_min, typical_max: i.typical_max }])), [props.ingredients])
  const inp: OptInput = useMemo(() => ({
    items: props.items.map((x) => ({ id: x.ing.id, name: x.ing.name_vi, pct: x.pct, functions: x.ing.functions, phase_hint: x.ing.phase_hint, typical_min: x.ing.typical_min, typical_max: x.ing.typical_max, is_qs: x.ing.id === 'ing_aqua' })),
    product_type: props.pt,
    contains_water: props.items.some((x) => WATERY.has(x.ing.id) && x.pct >= 1),
    ph: props.ph != null ? [props.ph, props.ph] : null,
  }), [props.items, props.pt, props.ph])
  const sens = useMemo(() => sensory(inp), [inp])
  const cs = useMemo(() => checks(inp).filter((c) => !c.id.startsWith('dose-')), [inp])
  const sugg = useMemo(() => suggestions(inp, goal, cat), [inp, goal, cat])
  const abs = useMemo(() => absorption(inp), [inp])
  const picked = sugg.find((s) => s.id === preview) ?? null
  const goalLabel = GOALS.find((g) => g.id === goal)!.label
  const rows = SENSORY.map((s) => ({ key: s.key, label: s.label, hint: s.hint, value: sens[s.key], target: TARGET[goal][s.key] ?? null, drivers: sens.drivers[s.key] ?? [], after: picked ? picked.after[s.key] : undefined }))
  const order = { serious: 0, warning: 1, info: 2, good: 3 }
  const open = [...cs].sort((a, b) => order[a.level] - order[b.level])

  const serious = open.filter((c) => c.level === 'serious').length
  return (
    // Có mục cần sửa thì mở sẵn, để phần thu gọn không giấu lỗi
    <details className="card lab-fold" open={serious > 0}>
      <summary>
        Cảm giác trên da và gợi ý cải thiện{' '}
        {serious > 0 ? <span className="small error-text">{serious} mục cần sửa</span> : <span className="small muted">độ rít, độ bóng, khả năng thấm</span>}
      </summary>
      <div className="optimize lab-feel">
        <section className="card">
          <div className="row lab-feel-head">
            <h3 className="mt-0 mb-0">Cảm giác và chức năng · dạng {sens.form.toLowerCase()}</h3>
            <nav className="row goal-pick mb-0" aria-label="Mục tiêu cảm giác">
              {GOALS.map((g) => (
                <button key={g.id} type="button" className={`chip${g.id === goal ? ' on' : ''}`} aria-pressed={g.id === goal} title={g.hint} onClick={() => { setGoal(g.id); setPreview(null) }}>{g.label}</button>
              ))}
            </nav>
          </div>
          <ul className="opt-check-list mt-s">
            {open.map((c) => (
              <li key={c.id} className={LEVEL[c.level].cls}>
                <span className="opt-badge"><span aria-hidden="true">{LEVEL[c.level].icon}</span> {LEVEL[c.level].label}</span>
                <div><strong className="small">{c.role}</strong><p className="small mt-0 mb-0">{c.text}{c.fix && <> <span className="muted">→ {c.fix}</span></>}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <SensoryChart rows={rows} goalLabel={goalLabel} afterLabel={picked ? `Sau “${picked.title}”` : undefined} />

        {sugg.length > 0 && !props.pro && (
          <p className="notice small">
            Có {sugg.length} gợi ý cải tiến: {sugg.map((s) => s.title.toLowerCase()).join('; ')}. Thay đổi cụ thể, xem trước trên biểu đồ và áp dụng một chạm
            dành cho thành viên Pro. <a href="/nang-cap#goi">Xem gói Pro</a>
          </p>
        )}
        {sugg.length > 0 && props.pro && (
          <section className="opt-sugg-grid">
            {sugg.map((s) => {
              const moved = SENSORY.filter((k) => Math.abs(s.after[k.key] - s.before[k.key]) >= 0.3)
              return (
                <div key={s.id} className={`card opt-sugg${preview === s.id ? ' on' : ''}`}>
                  <h3 className="mt-0">{s.title}</h3>
                  <p className="small muted mt-0">{s.why}</p>
                  <ul className="small opt-changes">{s.changes.map((c) => <li key={c}>{c}</li>)}</ul>
                  {moved.length > 0 && (
                    <ul className="tiny opt-moves">
                      {moved.map((k) => <li key={k.key}>{k.label}: <span className="mono">{vn(s.before[k.key])} → {vn(s.after[k.key])}</span> {s.after[k.key] > s.before[k.key] ? '▲' : '▼'}</li>)}
                    </ul>
                  )}
                  <div className="row small">
                    <button type="button" className="btn small" onClick={() => { props.onApply(s.items); setPreview(null) }}>Áp dụng</button>
                    <button type="button" className="btn small secondary" aria-pressed={preview === s.id} onClick={() => setPreview(preview === s.id ? null : s.id)}>{preview === s.id ? 'Bỏ xem trước' : 'Xem trước trên biểu đồ'}</button>
                  </div>
                </div>
              )
            })}
          </section>
        )}

        {abs.actives.length > 0 && <PermeationChart actives={abs.actives} />}
        {abs.actives.some((a) => a.freeAcid != null) && (
          <p className="small muted">
            {abs.actives.filter((a) => a.freeAcid != null).map((a) => `${a.name}: ${vn(a.freeAcid! * 100, 0)}% dạng axit tự do ở pH ${vn(props.ph!, 1)}`).join('; ')}.
          </p>
        )}
      </div>
    </details>
  )
}
