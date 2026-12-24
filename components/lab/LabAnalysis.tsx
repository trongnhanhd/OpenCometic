'use client'

import { useMemo, useState } from 'react'
import RecipeTabs from '@/components/recipes/RecipeTabs'
import { phBands, type ActiveDose, type LabData, type Merged, type ProductType, type SkinResult, type TraitDose } from '@/lib/lab'
import { emulsionCheck, TECH, techAlerts, type TechAlert } from '@/lib/lab-tech'
import { absorption, type OptInput } from '@/lib/optimize'
import { ctxFromProfile, skinFactor, type Ctx } from '@/lib/optimize-ctx'
import { allFindings, sortFindings } from '@/lib/optimize-plan'
import type { ProfileInput } from '@/lib/skin-research'
import { ActiveDoseChart, ContributionChart, SkinScoreBars, TraitDoseChart } from './charts'
import LabFeel from './LabFeel'
import LabTech from './LabTech'

const WATERY = new Set(['ing_aqua', 'ing_aloe', 'ing_witch_hazel'])
const startCtx = (p: ProfileInput): Ctx => ({ ...ctxFromProfile(p), goal: p.skin_type === 'oily' ? 'light' : p.skin_type === 'dry' ? 'rich' : 'balanced' })

function Badge({ alerts, what }: { alerts: Pick<TechAlert, 'level' | 'text'>[]; what: string }) {
  if (!alerts.length) return null
  return (
    <span className={`tab-alert${alerts.some((a) => a.level === 'serious') ? ' red' : ''}`} title={alerts.map((a) => a.text).join('\n')}>
      {alerts.length}<span className="sr-only"> {what}</span>
    </span>
  )
}

/** Các phân tích dưới phần Cân mẻ, chia ba tab. Tab nào cũng dựng sẵn nên chuyển tức thì và giữ nguyên lựa chọn bên trong. */
export default function LabAnalysis({ items, data, pt, ph, profile, scores, doses, actives, needed, weakPreservative, onApply, pro }: {
  items: Merged[]
  data: LabData
  pt: ProductType
  ph: number | null
  profile: ProfileInput
  scores: SkinResult[]
  doses: TraitDose[]
  actives: ActiveDose[]
  /** Đặc tính cần cho vấn đề da đang chọn */
  needed: Record<string, string[]>
  /** Lời nhắc của phép kiểm mẻ khi hệ bảo quản chưa đủ */
  weakPreservative: string[]
  onApply: (list: { id: string; pct: number }[]) => void
  pro: boolean
}) {
  const [ctx, setCtx] = useState(() => startCtx(profile))
  // Đổi loại da, khí hậu hoặc độ tuổi của hồ sơ thì lấy lại điều kiện dùng theo hồ sơ mới
  const skinKey = `${profile.skin_type}-${profile.climate_zone}-${profile.age_group}`
  const [seenKey, setSeenKey] = useState(skinKey)
  if (seenKey !== skinKey) { setSeenKey(skinKey); setCtx(startCtx(profile)) }

  const inp: OptInput = useMemo(() => ({
    items: items.map((x) => ({ id: x.ing.id, name: x.ing.name_vi, pct: x.pct, functions: x.ing.functions, phase_hint: x.ing.phase_hint, typical_min: x.ing.typical_min, typical_max: x.ing.typical_max, is_qs: x.ing.id === 'ing_aqua' })),
    product_type: pt,
    contains_water: items.some((x) => WATERY.has(x.ing.id) && x.pct >= 1),
    ph: ph != null ? [ph, ph] : null,
  }), [items, pt, ph])
  const findings = useMemo(() => sortFindings(allFindings(inp, ctx)).filter((c) => !c.id.startsWith('dose-')), [inp, ctx])
  const absorbed = useMemo(() => absorption(inp, skinFactor(ctx)).actives, [inp, ctx])
  const emulsion = useMemo(() => emulsionCheck(items, data, pt), [items, data, pt])
  const phInfo = useMemo(() => phBands(items), [items])
  const alerts = useMemo(() => techAlerts(findings, emulsion, weakPreservative), [findings, emulsion, weakPreservative])

  return (
    <RecipeTabs label="Phân tích công thức" fromTop tabs={[
      {
        key: 'hop-da', label: 'Độ hợp da & Liều dùng',
        content: (
          <div className="lab-panel">
            <SkinScoreBars scores={scores} mine={profile.skin_type} />
            <ContributionChart key={profile.skin_type} scores={scores} initial={profile.skin_type} />
            {doses.length > 0 && <TraitDoseChart doses={doses} needed={needed} />}
            {actives.length > 0 && <ActiveDoseChart doses={actives} />}
          </div>
        ),
      },
      {
        key: 'ky-thuat', label: 'Kỹ thuật & Bảo quản', badge: <Badge alerts={alerts} what="cảnh báo về bảo quản, nhũ hoá" />,
        content: <LabTech alerts={alerts} emulsion={emulsion} items={items} data={data} ph={ph} phInfo={phInfo} absorbed={absorbed} onApply={onApply} />,
      },
      {
        key: 'cam-quan', label: 'Cảm quan & Khí hậu',
        badge: <Badge alerts={findings.flatMap((f) => (f.level === 'serious' && !TECH.includes(f.id) ? [{ level: 'serious' as const, text: f.text }] : []))} what="mục cần sửa" />,
        content: <LabFeel inp={inp} ctx={ctx} onCtx={(patch) => setCtx((c) => ({ ...c, ...patch }))} findings={findings} ingredients={data.ingredients} onApply={onApply} pro={pro} />,
      },
    ]} />
  )
}
