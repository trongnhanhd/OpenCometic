import Icon from '@/components/Icon'
import { ALLERGEN_NAME } from '@/lib/lab-batch'
import { RECIPE_STATUS, label } from '@/lib/labels'
import { regionName } from '@/lib/legal'
import { AUDIT_CHIP, auditRegions, auditText, type RecipeAudit } from '@/lib/recipe-audit'

export type ReviewEntry = { id: number; to_status: string; actor_role: string; actor: string | null; notes: string | null; created_at: string }

const ROLE: Record<string, string> = { author: 'tác giả', moderator: 'điều hành viên', admin: 'quản trị viên' }
const when = (t: string) => new Date(t).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })

/** Kết quả máy quét và lịch sử duyệt của một công thức, mở ra ngay trong danh sách kiểm duyệt */
export default function AuditReport({ audit, history }: { audit: RecipeAudit | null; history: ReviewEntry[] }) {
  if (!audit && history.length === 0) return null
  const ok = audit && auditRegions(audit)
  return (
    <details className="audit" open={audit?.level === 'red'}>
      <summary>
        {audit ? <span className={`chip ${AUDIT_CHIP[audit.level]}`}><Icon name="shield" /> {auditText(audit)}</span> : <span className="chip">Chưa quét</span>}
        <span className="small muted">{audit ? (ok ? `Đạt ${ok}` : 'Chưa đạt khu vực nào') : 'Xem lịch sử duyệt'}</span>
      </summary>
      {audit && (
        <>
          {audit.findings.length > 0 && (
            <ul className="audit-list">
              {audit.findings.map((f, i) => (
                <li key={i} className={f.level}>
                  <b>{f.level === 'red' ? 'Đỏ' : 'Vàng'}{f.name && `, ${f.name}`}{f.regions.length > 0 && f.code !== 'region_unverified' && ` (${f.regions.map(regionName).join(', ')})`}:</b> {f.message}
                  {f.ref && <span className="muted"> {f.ref}</span>}
                </li>
              ))}
            </ul>
          )}
          <p className="small muted">
            {audit.checks.allergens.length > 0 && <>Chất gây dị ứng: {audit.checks.allergens.map((a) => ALLERGEN_NAME[a] ?? a).join(', ')}. </>}
            Quét lúc {when(audit.scanned_at)}{audit.engine === 'sql' && ', phần phối hợp chất sẽ quét thêm trong vòng một giờ'}.
          </p>
        </>
      )}
      {history.length > 0 && (
        <ol className="audit-history small">
          {history.map((h) => (
            <li key={h.id}>
              {when(h.created_at)}: {label(RECIPE_STATUS, h.to_status)}, {h.actor_role === 'system' ? 'hệ thống' : `${h.actor ?? 'tài khoản đã xoá'} (${ROLE[h.actor_role]})`}
              {h.notes && <>. {h.notes}</>}
            </li>
          ))}
        </ol>
      )}
    </details>
  )
}
