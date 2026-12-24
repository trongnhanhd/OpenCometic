import { REGION_CODES, regionName } from './legal'

/** Kết quả quét an toàn trong recipes.safety_audit_log, xem docs/MODERATION.md */
export type AuditLevel = 'red' | 'yellow' | 'green'
export type RecipeAudit = {
  engine: 'sql' | 'python'
  scanned_at: string
  level: AuditLevel
  compliant_regions: string[]
  regions: { code: string; state: 'pass' | 'review' | 'fail' }[]
  checks: { has_water: boolean; preservatives: string[]; allergens: string[] }
  findings: { level: 'red' | 'yellow'; code: string; regions: string[]; name?: string; message: string; ref?: string }[]
}

export const AUDIT_CHIP: Record<AuditLevel, string> = { red: 'danger', yellow: 'warn', green: 'mint' }

export function auditText({ findings }: RecipeAudit): string {
  const n = (level: string) => findings.filter((f) => f.level === level).length
  const parts = [[n('red'), 'đỏ'], [n('yellow'), 'vàng']].filter(([c]) => c).map(([c, t]) => `${c} ${t}`)
  return parts.length ? `Máy quét: ${parts.join(', ')}` : 'Máy quét: không có cảnh báo'
}

/** Khu vực máy tự kết luận là đạt, theo thứ tự quen thuộc */
export const auditRegions = (a: RecipeAudit): string => REGION_CODES.filter((c) => a.compliant_regions.includes(c)).map(regionName).join(', ')
