'use client'

import { useMemo, useState } from 'react'
import Icon, { type IconName } from '@/components/Icon'
import type { LabIngredient, Merged, ProductType } from '@/lib/lab'
import type { ProfileInput } from '@/lib/skin-research'
import { GOALS, SENSORY, absorption, sensory, structure, type Goal, type OptInput } from '@/lib/optimize'
import { AGES, CLIMATES, HABITS, bandsFor, ctxFromProfile, ctxText, skinFactor, type Ctx, type Habit } from '@/lib/optimize-ctx'
import { allFindings, sortFindings, structureLinks, suggestions } from '@/lib/optimize-plan'
import { PermeationChart, SensoryChart, StructureChart } from '@/components/optimize/OptimizeCharts'

const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const LEVEL = {
  serious: { icon: 'error', label: 'Cần sửa', cls: 'sev-serious' },
  warning: { icon: 'warning', label: 'Nên sửa', cls: 'sev-warning' },
  info: { icon: 'lightbulb', label: 'Gợi ý', cls: 'sev-info' },
  good: { icon: 'check_circle', label: 'Đạt', cls: 'sev-good' },
} as const satisfies Record<string, { icon: IconName; label: string; cls: string }>
const WATERY = new Set(['ing_aqua', 'ing_aloe', 'ing_witch_hazel'])

/** Cảm giác trên da, độ phủ chức năng, gợi ý sửa và khả năng thấm, cập nhật theo công thức đang soạn trong phòng pha chế */
export default function LabFeel(props: {
  items: Merged[]
  pt: ProductType
  ph: number | null
  ingredients: LabIngredient[]
  /** Hồ sơ da đang chọn: lấy sẵn khí hậu, độ tuổi, mức ra nắng làm điều kiện dùng */
  profile: ProfileInput
  initialGoal: Goal
  onApply: (list: { id: string; pct: number }[]) => void
  /** áp dụng / xem trước gợi ý chỉ dành cho gói Pro */
  pro: boolean
}) {
  const [ctx, setCtx] = useState<Ctx>(() => ({ ...ctxFromProfile(props.profile), goal: props.initialGoal }))
  const [preview, setPreview] = useState<string | null>(null)
  const set = (patch: Partial<Ctx>) => { setCtx((c) => ({ ...c, ...patch })); setPreview(null) }
  const toggle = (h: Habit) => set({ habits: ctx.habits.includes(h) ? ctx.habits.filter((x) => x !== h) : [...ctx.habits, h] })
  const cat = useMemo(() => new Map(props.ingredients.map((i) => [i.id, { id: i.id, name: i.name_vi, functions: i.functions, phase_hint: i.phase_hint, typical_min: i.typical_min, typical_max: i.typical_max }])), [props.ingredients])
  const inp: OptInput = useMemo(() => ({
    items: props.items.map((x) => ({ id: x.ing.id, name: x.ing.name_vi, pct: x.pct, functions: x.ing.functions, phase_hint: x.ing.phase_hint, typical_min: x.ing.typical_min, typical_max: x.ing.typical_max, is_qs: x.ing.id === 'ing_aqua' })),
    product_type: props.pt,
    contains_water: props.items.some((x) => WATERY.has(x.ing.id) && x.pct >= 1),
    ph: props.ph != null ? [props.ph, props.ph] : null,
  }), [props.items, props.pt, props.ph])
  const sens = useMemo(() => sensory(inp), [inp])
  const cs = useMemo(() => sortFindings(allFindings(inp, ctx)).filter((c) => !c.id.startsWith('dose-')), [inp, ctx])
  const sugg = useMemo(() => suggestions(inp, ctx, cat), [inp, ctx, cat])
  const skin = useMemo(() => skinFactor(ctx), [ctx])
  const abs = useMemo(() => absorption(inp, skin), [inp, skin])
  const { bands, notes } = useMemo(() => bandsFor(ctx), [ctx])
  const picked = sugg.find((s) => s.id === preview) ?? null
  const rows = SENSORY.map((s) => ({
    key: s.key, label: s.label, hint: s.hint, value: sens[s.key], target: bands[s.key] ?? null,
    drivers: sens.drivers[s.key] ?? [], after: picked ? picked.after[s.key] : undefined,
    shiftNote: notes.filter((n) => n.key === s.key).map((n) => n.text).join('; ') || undefined, parts: sens.parts[s.key],
  }))
  const open = cs
  const serious = open.filter((c) => c.level === 'serious').length
  /** Một hàng chọn điều kiện dùng */
  const pickRow = (icon: IconName, label: string, items: { id: string; label: string; hint: string }[], on: (id: string) => boolean, go: (id: string) => void) => (
    <div className="ctx-row">
      <span className="ctx-label small"><Icon name={icon} /> {label}</span>
      <div className="ctx-chips">
        {items.map((x) => (
          <button key={x.id} type="button" className={`chip${on(x.id) ? ' on' : ''}`} aria-pressed={on(x.id)} title={x.hint} onClick={() => go(x.id)}>{x.label}</button>
        ))}
      </div>
    </div>
  )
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
          </div>
          <div className="ctx-pick">
            {pickRow('spa', 'Mục tiêu', GOALS, (id) => id === ctx.goal, (id) => set({ goal: id as Goal }))}
            {pickRow('thermostat', 'Khí hậu', CLIMATES, (id) => id === ctx.climate, (id) => set({ climate: id as Ctx['climate'] }))}
            {pickRow('cake', 'Độ tuổi', AGES, (id) => id === ctx.age, (id) => set({ age: id as Ctx['age'] }))}
            {pickRow('directions_run', 'Thói quen', HABITS, (id) => ctx.habits.includes(id as Habit), (id) => toggle(id as Habit))}
          </div>
          <ul className="opt-check-list mt-s">
            {open.map((c) => (
              <li key={c.id} className={LEVEL[c.level].cls}>
                <span className="opt-badge"><Icon name={LEVEL[c.level].icon} /> {LEVEL[c.level].label}</span>
                <div><strong className="small">{c.role}</strong><p className="small mt-0 mb-0">{c.text}{c.fix && <> <span className="muted">→ {c.fix}</span></>}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <StructureChart data={structure(inp)} links={structureLinks(inp)} />

        <SensoryChart rows={rows} goalLabel={ctxText(ctx)} afterLabel={picked ? `Sau “${picked.title}”` : undefined} notes={notes.map((n) => n.text)} />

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
        {abs.actives.length > 0 && (
          <ul className="small opt-tips">
            {abs.actives.filter((a) => a.freeAcid != null).map((a) => (
              <li key={`acid-${a.id}`}>{a.name}: {vn(a.freeAcid! * 100, a.freeAcid! < 0.1 ? 1 : 0)}% dạng axit tự do ở pH {vn(props.ph!, 1)}.</li>
            ))}
            {[...new Map(abs.actives.flatMap((a) => a.tips.map((t) => [t.text, a] as const))).entries()]
              .map(([text, a]) => <li key={text}><strong>{a.name}:</strong> {text}</li>)}
          </ul>
        )}
      </div>
    </details>
  )
}
