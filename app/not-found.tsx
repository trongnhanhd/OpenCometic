import Link from '@/components/Link'
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'
import { getViewer } from '@/lib/supabase/server'

export const metadata = { title: 'Không tìm thấy trang', robots: { index: false } }

export default async function NotFound() {
  const signedIn = !!(SUPABASE_URL && SUPABASE_KEY) && !!(await getViewer()).user
  return (
    <div className="error-page" data-not-found>
      <h1>Không tìm thấy trang</h1>
      <p className="muted">
        Trang bạn tìm không tồn tại, đã bị xoá, hoặc là bản nháp / công thức độc quyền mà bạn không có quyền xem.
        {!signedIn && ' Nếu trang cần đăng nhập, hãy đăng nhập rồi thử lại.'}
      </p>
      <div className="row center-row">
        <Link className="btn" href="/">Công thức mở</Link>
        <Link className="btn secondary" href="/ingredients">Thư viện nguyên liệu</Link>
        <Link className="btn secondary" href="/community">Cộng đồng</Link>
        {!signedIn && <Link className="btn secondary" href="/login">Đăng nhập</Link>}
      </div>
    </div>
  )
}
