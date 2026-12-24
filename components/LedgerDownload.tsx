import Icon from '@/components/Icon'
import { periodOptions } from '@/lib/commission-ledger'

/** Chọn kỳ rồi tải sổ hoa hồng CSV */
export default function LedgerDownload({ role }: { role: 'cua-hang' | 'tiep-thi' }) {
  return (
    <form action="/api/commissions/csv" method="get" className="promo-form">
      <input type="hidden" name="vai" value={role} />
      <label className="field"><span>Tải sổ hoa hồng</span><select name="ky">{periodOptions(new Date()).map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select></label>
      <button className="btn secondary pill" type="submit"><Icon name="download" /> Tải CSV</button>
    </form>
  )
}
