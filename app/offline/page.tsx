import Link from '@/components/Link'
import Icon from '@/components/Icon'

export const metadata = { title: 'Đang ngoại tuyến', robots: { index: false } }

export default function OfflinePage() {
  return (
    <div className="error-page">
      <span className="supplier-icon error-icon" aria-hidden="true"><Icon name="explore" /></span>
      <h1>Bạn đang ngoại tuyến</h1>
      <p className="muted">
        Trang này chưa được lưu trên máy. Những công thức và nguyên liệu bạn đã mở khi có mạng vẫn xem lại được khi mất mạng.
      </p>
      <p><Link className="btn pill" href="/">Về trang chủ</Link></p>
    </div>
  )
}
