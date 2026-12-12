import type { HazardHit } from '@/lib/hazards'

/** Danh sách chất cấm và phối hợp nguy hiểm; dùng được cả ở máy chủ và trình duyệt. */
export default function Hazards({ hazards, empty }: { hazards: HazardHit[]; empty?: string }) {
  if (!hazards.length) return empty ? <p className="muted small">{empty}</p> : null
  return (
    <div className="hazards">
      {hazards.map((h) => (
        <div key={h.id} className={`warning ${h.level === 'fail' ? 'danger' : 'warning'}`}>
          <div className="meta">{h.level === 'fail' ? 'Cấm · chặn xuất bản' : 'Cảnh báo'} · {h.title}</div>
          <div>{h.text}</div>
          <div className="small muted">Thành phần: {h.names.join(', ')} · Căn cứ: {h.basis}</div>
        </div>
      ))}
    </div>
  )
}
