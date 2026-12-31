import { redirect } from 'next/navigation'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { fmtTime } from '@/lib/forum'
import { getViewer } from '@/lib/supabase/server'
import { setBotLock } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Khoá máy tự động' }

export default async function AdminBotLock() {
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/khoa-may')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const { data: lock } = await supabase.from('bot_lock').select('open, changed_at').maybeSingle()
  if (!lock) return <p className="error">Chưa đọc được trạng thái khoá. Tải lại trang để thử lại.</p>
  const { open, changed_at: at } = lock as { open: boolean; changed_at: string | null }
  return (
    <>
      <header className="page-head">
        <h1>Khoá máy tự động</h1>
        <p className="lead">Chặn hoặc cho phép công cụ tự động và bot cào dữ liệu mở trang. Khách dùng trình duyệt và Google luôn vào bình thường.</p>
      </header>
      <Flash />
      <section className={`card panel made-switch${open ? ' on' : ''}`} aria-labelledby="khoa">
        <div>
          <h2 id="khoa" className="m-0"><Icon name={open ? 'lock_open' : 'lock'} /> {open ? 'Khoá đang mở' : 'Khoá đang đóng'}</h2>
          <p className="small m-0">{open ? 'Máy tự động xem được các trang công khai. Dùng xong thì đóng lại.' : 'Máy tự động mở trang thì bị từ chối.'}</p>
          {at && <p className="small muted m-0">{open ? 'Mở' : 'Đóng'} lúc {fmtTime(at)}</p>}
        </div>
        {open ? (
          <form action={setBotLock}><input type="hidden" name="open" value="0" /><button className="btn" type="submit"><Icon name="lock" /> Đóng khoá</button></form>
        ) : (
          <ConfirmForm action={setBotLock} ask={{
            title: 'Mở khoá cho máy tự động?', yes: 'Mở khoá',
            text: 'Mọi công cụ tự động đều vào được, kể cả công cụ chép hàng loạt nội dung công khai. Khoá không tự đóng, dùng xong bạn nhớ đóng lại.',
          }}><input type="hidden" name="open" value="1" /><button className="btn" type="submit"><Icon name="lock_open" /> Mở khoá</button></ConfirmForm>
        )}
      </section>
      <section className="admin-section">
        <div className="section-head"><h2>Vẫn giữ khi khoá mở</h2></div>
        <ul className="small">
          <li>Trang cần đăng nhập, công thức Pro và khu quản trị vẫn cần đúng tài khoản.</li>
          <li>Mỗi địa chỉ mạng chỉ mở được số trang có hạn trong một phút.</li>
          <li>Tệp robots.txt vẫn dặn bot huấn luyện AI không vào. Bot nào cố tình bỏ qua lời dặn thì chỉ khoá đóng mới chặn được.</li>
        </ul>
      </section>
    </>
  )
}
