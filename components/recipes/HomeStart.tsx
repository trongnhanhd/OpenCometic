import Link from 'next/link'
import Icon from '@/components/Icon'
import { SKIN_TYPE } from '@/lib/labels'

/** Ba lối vào theo việc người dùng muốn làm, ngay dưới ô tìm kiếm ở trang chủ */
export default function HomeStart() {
  return (
    <section className="home-start" aria-label="Bắt đầu từ việc bạn cần">
      <div className="card">
        <h2><Icon name="face" /> Công thức hợp da bạn</h2>
        <div className="chips">
          {Object.entries(SKIN_TYPE).map(([k, v]) => <Link key={k} className="chip" href={`/?da=${k}`}>{v}</Link>)}
        </div>
      </div>
      <div className="card">
        <h2><Icon name="biotech" /> Phân tích thành phần mỹ phẩm</h2>
        <p className="small muted">Dán bảng thành phần trên nhãn để biết từng chất làm gì.</p>
        <Link className="home-go" href="/giai-ma-nhan">Phân tích một sản phẩm</Link>
      </div>
      <div className="card">
        <h2><Icon name="handyman" /> Tự pha lần đầu</h2>
        <p className="small muted">Đọc hướng dẫn an toàn, rồi chọn một công thức dễ hoặc tự tạo.</p>
        <span className="home-go-row">
          <Link className="home-go" href="/guide">Hướng dẫn</Link>
          <Link className="home-go" href="/?difficulty=beginner">Công thức dễ</Link>
          <Link className="home-go" href="/recipes/new">Tạo công thức</Link>
        </span>
      </div>
    </section>
  )
}
