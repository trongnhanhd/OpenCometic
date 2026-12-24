import type { ReactNode } from 'react'
import Icon from '@/components/Icon'
import { SEVERITY, WARNING_CATEGORY, label } from '@/lib/labels'
import type { Warning } from '@/lib/recipes'
import { groupWarnings } from '@/lib/warning-tabs'

/**
 * Cảnh báo gom thành hai thẻ cạnh nhau: việc bắt buộc phải làm (mức nguy hiểm, cảnh báo) và lưu ý thêm (mức thông tin).
 * Nhóm quan trọng luôn mở sẵn. extra: chống chỉ định, chất gây dị ứng của công thức, đứng đầu nhóm quan trọng.
 */
export default function WarningGroups({ warnings, extra = [] }: { warnings: Warning[]; extra?: { title: string; body: ReactNode }[] }) {
  const { key, notes } = groupWarnings(warnings)
  if (!key.length && !notes.length && !extra.length) return <p className="muted">Chưa có cảnh báo nào được duyệt cho công thức này.</p>
  const pending = (w: Warning) => w.status !== 'approved' && <span className="pending-badge">Đang chờ kiểm duyệt</span>
  return (
    <div className="warn-groups">
      {(key.length > 0 || extra.length > 0) && (
        <section className="card warn-key" aria-labelledby="canh-bao-quan-trong">
          <h3 id="canh-bao-quan-trong">Cảnh báo quan trọng <span className="muted">({key.length + extra.length})</span></h3>
          <ul>
            {extra.map((x) => <li key={x.title} className="danger"><Icon name="error" /><div><strong>{x.title}</strong><div>{x.body}</div></div></li>)}
            {key.map((w) => (
              <li key={w.id} className={w.severity}>
                <Icon name={w.severity === 'danger' ? 'error' : 'warning'} label={label(SEVERITY, w.severity)} />
                <div><strong>{label(WARNING_CATEGORY, w.category)}</strong> {pending(w)}<div>{w.text_vi}</div></div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {notes.length > 0 && (
        <section className="card warn-notes" aria-labelledby="luu-y-ky-thuat">
          <h3 id="luu-y-ky-thuat">Lưu ý kỹ thuật &amp; Bảo quản <span className="muted">({notes.length})</span></h3>
          <ul>{notes.map((w) => <li key={w.id}><strong>{label(WARNING_CATEGORY, w.category)}:</strong> {w.text_vi} {pending(w)}</li>)}</ul>
        </section>
      )}
    </div>
  )
}
