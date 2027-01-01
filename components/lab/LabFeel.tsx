'use client'

import { useMemo, useState } from 'react'
import Icon, { type IconName } from '@/components/Icon'
import type { LabIngredient } from '@/lib/lab'
import { GOALS, SENSORY, sensory, structure, type Goal, type OptInput } from '@/lib/optimize'
import { AGES, CLIMATES, HABITS, bandsFor, ctxText, type Ctx, type Habit } from '@/lib/optimize-ctx'
import { applyAll, structureLinks, suggestions, type Finding } from '@/lib/optimize-plan'
import { SensoryChart, StructureChart } from '@/components/optimize/OptimizeCharts'

const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const LEVEL = {
  serious: { icon: 'error', label: 'Cần sửa', cls: 'sev-serious' },
  warning: { icon: 'warning', label: 'Nên sửa', cls: 'sev-warning' },
  info: { icon: 'lightbulb', label: 'Gợi ý', cls: 'sev-info' },
  good: { icon: 'check_circle', label: 'Đạt', cls: 'sev-good' },
} as const satisfies Record<string, { icon: IconName; label: string; cls: string }>

/** Điều kiện dùng, nhận xét, cấu trúc và cảm giác trên da, cập nhật theo công thức đang soạn trong phòng pha chế */
export default function LabFeel({ inp, ctx, onCtx, findings, ingredients, onApply, pro }: {
  inp: OptInput
  ctx: Ctx
  onCtx: (patch: Partial<Ctx>) => void
  findings: Finding[]
  ingredients: LabIngredient[]
  onApply: (list: { id: string; pct: number }[], ph?: [number, number]) => void
  /** áp dụng / xem trước gợi ý chỉ dành cho gói Pro */
  pro: boolean
}) {
  const [preview, setPreview] = useState<string | null>(null)
  const set = (patch: Partial<Ctx>) => { onCtx(patch); setPreview(null) }
  const toggle = (h: Habit) => set({ habits: ctx.habits.includes(h) ? ctx.habits.filter((x) => x !== h) : [...ctx.habits, h] })
  const cat = useMemo(() => new Map(ingredients.map((i) => [i.id, { id: i.id, name: i.name_vi, functions: i.functions, phase_hint: i.phase_hint, typical_min: i.typical_min, typical_max: i.typical_max }])), [ingredients])
  const sens = useMemo(() => sensory(inp), [inp])
  const sugg = useMemo(() => suggestions(inp, ctx, cat), [inp, ctx, cat])
  const { bands, notes } = useMemo(() => bandsFor(ctx), [ctx])
  const picked = sugg.find((s) => s.id === preview) ?? null
  const rows = SENSORY.map((s) => ({
    key: s.key, label: s.label, hint: s.hint, value: sens[s.key], target: bands[s.key] ?? null,
    drivers: sens.drivers[s.key] ?? [], after: picked ? picked.after[s.key] : undefined,
    shiftNote: notes.filter((n) => n.key === s.key).map((n) => n.text).join('; ') || undefined, parts: sens.parts[s.key],
  }))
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
          {findings.map((c) => (
            <li key={c.id} className={LEVEL[c.level].cls}>
              <span className="opt-badge"><Icon name={LEVEL[c.level].icon} /> {LEVEL[c.level].label}</span>
              <div><strong className="small">{c.role}</strong><p className="small mt-0 mb-0">{c.text}{c.fix && <> <span className="muted"><Icon name="arrow_forward" /> {c.fix}</span></>}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <StructureChart data={structure(inp)} links={structureLinks(inp)} />

      <SensoryChart rows={rows} goalLabel={ctxText(ctx)} afterLabel={picked ? `Sau “${picked.title}”` : undefined} notes={notes.map((n) => n.text)} />

      {sugg.length > 0 && !pro && (
        <section className="card" aria-labelledby="goi-y-cai-tien">
          <h3 id="goi-y-cai-tien" className="mt-0">Gợi ý cải tiến ({sugg.length})</h3>
          <ul className="plain-list pro-sugg">
            {sugg.map((s) => <li key={s.id}><div><strong>{s.title}</strong><p className="small muted m-0">{s.why}</p></div><a className="btn small" href="/nang-cap#goi" data-pro="optimize" aria-haspopup="dialog" aria-label={`Áp dụng 1 chạm: ${s.title} (gói Pro)`}><Icon name="lock" /> Áp dụng 1 chạm</a></li>)}
          </ul>
          <p className="small muted mb-0">Thay đổi cụ thể, xem trước trên biểu đồ và áp dụng một chạm dành cho thành viên Pro.</p>
        </section>
      )}
      {sugg.length > 0 && pro && (
        <div className="card opt-sugg-all">
          <div>
            <strong>Gợi ý cải tiến ({sugg.length})</strong>
            <p className="small muted m-0">Áp hết một lần: máy áp lần lượt rồi tính lại danh sách trên công thức mới, tới khi không còn gợi ý nào.</p>
          </div>
          <button type="button" className="btn" onClick={() => { const p = applyAll(inp, ctx, cat); onApply(p.items, p.ph ?? undefined); setPreview(null) }}>
            Áp dụng tất cả
          </button>
        </div>
      )}
      {sugg.length > 0 && pro && (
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
                    {moved.map((k) => <li key={k.key}>{k.label}: <span className="mono">{vn(s.before[k.key])} → {vn(s.after[k.key])}</span> <Icon name={s.after[k.key] > s.before[k.key] ? 'arrow_upward' : 'arrow_downward'} label={s.after[k.key] > s.before[k.key] ? 'tăng' : 'giảm'} /></li>)}
                  </ul>
                )}
                <div className="row small">
                  <button type="button" className="btn small" onClick={() => { onApply(s.items, s.ph); setPreview(null) }}>Áp dụng</button>
                  <button type="button" className="btn secondary small hold-xl" aria-pressed={preview === s.id} onClick={() => setPreview(preview === s.id ? null : s.id)}>{preview === s.id ? 'Bỏ xem trước' : 'Xem trước trên biểu đồ'}</button>
                </div>
              </div>
            )
          })}
        </section>
      )}
    </div>
  )
}
