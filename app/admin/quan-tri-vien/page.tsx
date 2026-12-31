import { redirect } from 'next/navigation'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import Empty from '@/components/Empty'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { fmtTime } from '@/lib/forum'
import { getViewer } from '@/lib/supabase/server'
import { grantAdmin, revokeAdmin } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Quản trị viên' }

type Admin = { id: string; display_name: string; email: string; is_owner: boolean; granted_at: string | null; granted_by: string | null }

export default async function AdminAdmins() {
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/quan-tri-vien')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const { data, error } = await supabase.rpc('list_admins')
  const admins = (data ?? []) as Admin[]
  const owner = admins.some((a) => a.is_owner && a.id === user.id)
  return (
    <>
      <header className="page-head">
        <h1>Quản trị viên</h1>
        <p className="lead">{owner
          ? 'Bạn là tài khoản tối cao: cấp và rút được quyền quản trị của người khác.'
          : 'Bạn cấp được quyền quản trị cho người khác. Chỉ tài khoản tối cao rút được quyền.'}</p>
      </header>
      <Flash />
      <section className="card panel" aria-labelledby="them">
        <h2 id="them">Thêm quản trị viên</h2>
        <ConfirmForm action={grantAdmin} className="row" ask={{
          title: 'Cấp quyền quản trị cho người này?', yes: 'Cấp quyền quản trị',
          text: `Người này sẽ xem và sửa được mọi mục trong khu quản trị, kể cả đơn hàng và giá, và cấp quyền được cho người khác. ${owner ? 'Bạn rút lại được bất cứ lúc nào.' : 'Bạn không tự rút lại được, chỉ tài khoản tối cao rút được.'}`,
        }}>
          <input type="email" name="email" required maxLength={254} autoComplete="off" placeholder="Email người đó dùng để đăng nhập" aria-label="Email người được cấp quyền" />
          <button className="btn" type="submit"><Icon name="add_moderator" /> Cấp quyền quản trị</button>
        </ConfirmForm>
        <p className="small muted">Người đó cần đăng nhập vào trang ít nhất một lần trước khi được cấp quyền.</p>
      </section>
      <section className="admin-section">
        <div className="section-head"><h2>Đang có quyền quản trị</h2>{!error && <span className="count-pill">{admins.length}</span>}</div>
        {error ? <p className="error">Chưa đọc được danh sách. Tải lại trang để thử lại.</p> : (
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Tài khoản</th><th>Được cấp</th>{owner && <th className="num">Rút quyền</th>}</tr></thead>
            <tbody>
              {admins.map((a) => (
                <tr key={a.id}>
                  <td>{a.display_name} {a.is_owner && <span className="chip mint">Tối cao</span>}<div className="muted small">{a.email}</div></td>
                  <td data-label="Được cấp">{a.granted_at ? <>{fmtTime(a.granted_at)}{a.granted_by && <div className="muted small">bởi {a.granted_by}</div>}</> : <Empty />}</td>
                  {owner && (
                    <td className="num" data-label="Rút quyền">
                      {a.is_owner ? <Empty why="không rút được" /> : (
                        <ConfirmForm action={revokeAdmin} ask={{
                          title: `Rút quyền quản trị của ${a.display_name}?`, yes: 'Rút quyền quản trị', danger: true,
                          text: 'Người này trở về thành viên thường và không vào được khu quản trị nữa.',
                        }}>
                          <input type="hidden" name="id" value={a.id} />
                          <button className="btn secondary danger small" type="submit">Rút quyền</button>
                        </ConfirmForm>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  )
}
