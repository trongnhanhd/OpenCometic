import { reportContent } from '@/app/reports/actions'
import { REPORT_REASON } from '@/lib/reports'

/** Nút "Báo cáo" thu gọn; chỉ hiện cho thành viên đã đăng nhập và không phải tác giả nội dung. */
export default function ReportButton({ type, id, back, label = 'Báo cáo' }: { type: string; id: string | number; back: string; label?: string }) {
  return (
    <details className="report">
      <summary className="linkish small">{label}</summary>
      <form action={reportContent} className="card stack small">
        <input type="hidden" name="entity_type" value={type} />
        <input type="hidden" name="entity_id" value={String(id)} />
        <input type="hidden" name="back" value={back} />
        <select name="reason" required defaultValue="">
          <option value="" disabled>Chọn lý do…</option>
          {Object.entries(REPORT_REASON).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <textarea name="note" maxLength={1000} rows={2} placeholder="Mô tả thêm (không bắt buộc)" />
        <div><button className="btn secondary small-btn" type="submit">Gửi báo cáo</button></div>
        <p className="muted" style={{ margin: 0 }}>Chỉ điều hành viên thấy báo cáo.</p>
      </form>
    </details>
  )
}
