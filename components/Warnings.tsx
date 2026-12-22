import { SEVERITY, WARNING_CATEGORY, label } from '@/lib/labels'
import type { Warning } from '@/lib/recipes'

export default function Warnings({ warnings, showAll = false }: { warnings: Warning[]; showAll?: boolean }) {
  // Công khai: cảnh báo đã duyệt + cảnh báo nguy hiểm đang chờ duyệt (kèm nhãn). RLS đã ẩn đề xuất chưa duyệt
  // của thành viên khỏi người khác; tác giả công thức và người đề xuất vẫn thấy để biết điều gì đang chặn xuất bản.
  const list = showAll ? warnings : warnings.filter((w) => w.status === 'approved' || (w.severity === 'danger' && w.status !== 'rejected'))
  if (!list.length) return <p className="muted">Chưa có cảnh báo nào được duyệt cho công thức này.</p>
  return (
    <div className="warning-list">
      {list.map((w) => (
        <div key={w.id} className={`warning ${w.severity}`}>
          <div className="meta">
            {label(SEVERITY, w.severity)} · {label(WARNING_CATEGORY, w.category)}
            {w.status !== 'approved' && <span className="pending-badge">Đang chờ kiểm duyệt</span>}
          </div>
          <div>{w.text_vi}</div>
        </div>
      ))}
    </div>
  )
}
