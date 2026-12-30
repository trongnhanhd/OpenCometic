import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { SENSORY, absorption, sensory, structure } from '@/lib/optimize'
import { bandsFor, ctxFromProfile, ctxText, skinFactor } from '@/lib/optimize-ctx'
import { allFindings, sortFindings, structureLinks, suggestions } from '@/lib/optimize-plan'
import { profileFindings, skeletonInput, type Catalog } from '@/lib/skin-optimize'
import { fmt } from '@/lib/optimize'
import type { ProfileInput, Skeleton } from '@/lib/skin-research'
import { SensoryChart, StructureChart } from '@/components/optimize/OptimizeCharts'

const LEVEL = {
  serious: { icon: 'error', label: 'Cần sửa', cls: 'sev-serious' },
  warning: { icon: 'warning', label: 'Nên sửa', cls: 'sev-warning' },
  info: { icon: 'lightbulb', label: 'Gợi ý', cls: 'sev-info' },
  good: { icon: 'check_circle', label: 'Đạt', cls: 'sev-good' },
} as const

/**
 * Khung công thức của hồ sơ nhìn như một công thức thật: cấu trúc, kết cấu so với điều kiện của hồ sơ,
 * và những việc nên làm. Dùng chung bộ máy với trang Tối ưu công thức.
 */
export default function SkinTexture({ p, sk, cat, profileId }: { p: ProfileInput; sk: Skeleton; cat: Catalog; profileId?: string }) {
  const inp = skeletonInput(sk, cat)
  const lab = profileId ? `/lab?hs=${encodeURIComponent(profileId)}` : '/lab'
  const ctx = ctxFromProfile(p)
  const sens = sensory(inp)
  const { bands, notes } = bandsFor(ctx)
  const rows = SENSORY.map((s) => ({
    key: s.key, label: s.label, hint: s.hint, value: sens[s.key], target: bands[s.key] ?? null,
    drivers: sens.drivers[s.key] ?? [], parts: sens.parts[s.key],
    shiftNote: notes.filter((n) => n.key === s.key).map((n) => n.text).join('; ') || undefined,
  }))
  const abs = absorption(inp, skinFactor(ctx))
  const sugg = suggestions(inp, ctx, cat)
  const findings = sortFindings([...profileFindings(p, sk), ...allFindings(inp, ctx)]).filter((f) => f.level !== 'good' || f.id === 'miss')

  return (
    <div className="skin-texture">
      <h3 className="aside-title"><Icon name="monitoring" /> Khung này sẽ ra kết cấu nào?</h3>
      <StructureChart data={structure(inp)} links={structureLinks(inp)} />
      <SensoryChart rows={rows} goalLabel={ctxText(ctx)} notes={notes.map((n) => n.text)} />
      <ul className="opt-check-list">
        {findings.map((f) => (
          <li key={f.id} className={LEVEL[f.level].cls}>
            <span className="opt-badge"><Icon name={LEVEL[f.level].icon} /> {LEVEL[f.level].label}</span>
            <div>
              <strong className="small">{f.role}</strong>
              <p className="small mt-0 mb-0">{f.text}{f.fix && <> <span className="muted"><Icon name="arrow_forward" /> {f.fix}</span></>}</p>
            </div>
          </li>
        ))}
      </ul>
      {abs.actives.length > 0 && (
        <ul className="small tight-list m-0">
          {abs.actives.map((a) => (
            <li key={a.id}>
              <strong>{a.name} {fmt(a.pct)}%</strong>
              {a.index != null && <span className="mono"> · vào da {a.index}/100</span>}
              <span className="muted"> · {a.verdict.toLowerCase()}</span>
            </li>
          ))}
        </ul>
      )}
      {sugg.length > 0 && (
        <p className="small m-0">
          <strong>Có thể chỉnh:</strong> {sugg.map((x) => x.title.toLowerCase()).join('; ')}.{' '}
          <Link href={lab}>Mở phòng pha chế</Link> để xem thay đổi cụ thể và áp dụng.
        </p>
      )}
      <p className="small muted m-xs">
        Tính như phần tối ưu công thức, theo điều kiện của hồ sơ: {ctxText(ctx)}.{' '}
        <Link href={lab}>Mở khung trong phòng pha chế</Link> để sửa và xem lại.
      </p>
    </div>
  )
}
