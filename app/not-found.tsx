import Link from 'next/link'

export const metadata = { title: 'Không tìm thấy trang', robots: { index: false } }

export default function NotFound() {
  return (
    <div className="error-page">
      <h1>Không tìm thấy trang</h1>
      <p className="muted">
        Trang bạn tìm không tồn tại, đã bị xoá, hoặc là bản nháp / công thức độc quyền mà bạn không có quyền xem.
        Nếu trang cần đăng nhập, hãy đăng nhập rồi thử lại.
      </p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <Link className="btn" href="/">Công thức mở</Link>
        <Link className="btn secondary" href="/ingredients">Thư viện nguyên liệu</Link>
        <Link className="btn secondary" href="/community">Cộng đồng</Link>
        <Link className="btn secondary" href="/login">Đăng nhập</Link>
      </div>
    </div>
  )
}
