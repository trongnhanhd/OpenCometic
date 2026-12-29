import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { MAX_LABEL } from '@/lib/clean-label'
import LabelLogin from './LabelLogin'

/** Ô dán bảng thành phần gọn, đặt ở trang khác: gửi thẳng sang trang phân tích. Khách bấm thì hộp đăng nhập mở tại chỗ. */
export default function LabelPaste({ guest }: { guest: boolean }) {
  return (
    <form method="get" action="/giai-ma-nhan#ket-qua" className="label-paste">
      <label htmlFor="dan-nhan">Bảng thành phần trên nhãn</label>
      <textarea id="dan-nhan" name="f" rows={3} required maxLength={MAX_LABEL} spellCheck={false} placeholder="Aqua, Glycerin, Niacinamide, Phenoxyethanol..." />
      <div className="label-paste-foot">
        <select name="pt" aria-label="Loại sản phẩm" defaultValue="leave_on">
          <option value="leave_on">Lưu trên da</option>
          <option value="rinse_off">Rửa trôi</option>
        </select>
        <button className="btn" type="submit"><Icon name="search" /> Phân tích</button>
      </div>
      <p className="small">Chỉ có ảnh chụp nhãn? <Link href="/giai-ma-nhan">Quét từ ảnh</Link>. Muốn xem trước? <Link href="/giai-ma-nhan?mau=1#ket-qua" prefetch={false}>Mở kết quả mẫu</Link>.</p>
      {guest && <LabelLogin />}
    </form>
  )
}
