import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { isFuture } from '@/lib/labels'
import { changeEmail, deleteAccount, setNewsletter, setReminderEmails, signOutOthers } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tài khoản và bảo mật' }

const PROVIDER_LABEL: Record<string, string> = { email: 'Liên kết email', google: 'Google', facebook: 'Facebook' }
const fmt = (ts: string | null | undefined) =>
  ts ? new Date(ts).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }) : '—'
const fmtDay = (ts: string | null | undefined) =>
  ts ? new Date(ts).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—'

export default async function AccountPage() {
  const { supabase, user, profile, premiumUntil, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/my/account')

  const [{ data: myRecipes }, { data: openRequests }, { count: otherAdmins }, { count: owed }, { count: disputes }, { count: muted }, { count: subscribed }] = await Promise.all([
    supabase.from('recipes').select('status').eq('author_id', user.id),
    supabase.from('custom_requests').select('id').eq('member_id', user.id).in('status', ['paid', 'in_progress']),
    isAdmin
      ? supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin').neq('id', user.id)
      : Promise.resolve({ count: 1 }),
    supabase.from('shop_commissions').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).eq('status', 'pending').not('member_id', 'is', null),
    supabase.from('kit_disputes').select('id, order:kit_requests!inner(kit:recipe_kits!inner(seller_id))', { count: 'exact', head: true }).eq('order.kit.seller_id', user.id).eq('status', 'open'),
    supabase.from('reminder_email_optouts').select('user_id', { count: 'exact', head: true }).eq('user_id', user.id),
    supabase.from('newsletter_subscriptions').select('user_id', { count: 'exact', head: true }).eq('user_id', user.id),
  ])
  const recipes = (myRecipes ?? []) as { status: string }[]
  const kept = recipes.filter((r) => r.status === 'published' || r.status === 'archived').length
  const dropped = recipes.length - kept
  const blockers: string[] = []
  if ((openRequests ?? []).length > 0) blockers.push(`Bạn còn ${(openRequests ?? []).length} yêu cầu công thức độc quyền đã thanh toán hoặc đang làm. Hãy chờ nhận công thức hoặc liên hệ ban quản trị.`)
  if (owed) blockers.push('Bạn còn hoa hồng chưa trả cho người tiếp thị. Hãy trả hoặc huỷ có lý do ở trang Cửa hàng của tôi.')
  if (disputes) blockers.push('Bạn còn khiếu nại đơn bộ kit chưa giải quyết. Hãy trả lời người mua ở trang Đơn bán.')
  if (isAdmin && !otherAdmins) blockers.push('Bạn là quản trị viên cuối cùng. Hãy chỉ định một quản trị viên khác trước.')

  const providers = Array.from(new Set((user.identities ?? []).map((i) => i.provider)))
  const pro = isFuture(premiumUntil)
  const pendingEmail = (user as { new_email?: string }).new_email

  return (
    <div className="narrow-page account-page">
      <header className="page-head">
        <p className="small muted m-0"><Link href="/my">Trang của tôi</Link> / Tài khoản</p>
        <h1>Tài khoản và bảo mật</h1>
        <p className="lead">Cách bạn đăng nhập, gói đang dùng, dữ liệu của bạn và xoá tài khoản.</p>
      </header>
      <Flash />

      <section className="card account-section" id="email" aria-labelledby="h-email">
        <h2 id="h-email"><Icon name="mail" /> Đăng nhập</h2>
        <dl className="account-facts">
          <div><dt>Email đăng nhập</dt><dd>{user.email ?? <span className="muted">chưa có</span>}</dd></div>
          <div>
            <dt>Cách đăng nhập</dt>
            <dd>{providers.length ? providers.map((p) => <span key={p} className="chip">{PROVIDER_LABEL[p] ?? p}</span>) : <span className="chip">Liên kết email</span>}</dd>
          </div>
          <div><dt>Tạo tài khoản</dt><dd>{fmtDay(user.created_at)}</dd></div>
          <div><dt>Đăng nhập gần nhất</dt><dd>{fmt(user.last_sign_in_at)}</dd></div>
        </dl>
        {pendingEmail && (
          <p className="notice small">Đang chờ xác nhận email mới <strong>{pendingEmail}</strong>. Mở thư và bấm liên kết xác nhận để hoàn tất.</p>
        )}
        <details className="account-more">
          <summary>Đổi email đăng nhập</summary>
          <form action={changeEmail} className="stack mt-s">
            <label className="field">Email mới<input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="ban@vidu.com" /></label>
            <p className="small muted m-0">
              Chúng tôi gửi liên kết xác nhận tới email mới (và có thể cả email cũ). Email chỉ đổi sau khi bạn bấm liên kết.
              {providers.some((p) => p !== 'email') && ' Đăng nhập bằng Google hoặc Facebook vẫn dùng được như cũ.'}
            </p>
            <div><button className="btn pill" type="submit">Gửi liên kết xác nhận</button></div>
          </form>
        </details>
        <p className="small muted mb-0">
          Tên hiển thị và giới thiệu sửa ở <Link href="/my#gioi-thieu">Trang của tôi</Link>. Email không bao giờ hiện công khai.
        </p>
      </section>

      <section className="card account-section" id="goi" aria-labelledby="h-goi">
        <h2 id="h-goi"><Icon name="workspace_premium" /> Gói đang dùng</h2>
        <p className="m-0">
          {pro ? <>Gói <strong>Pro</strong>, còn hạn tới <strong>{fmtDay(premiumUntil)}</strong>.</> : <>Gói <strong>Miễn phí</strong>{premiumUntil && <>. Gói Pro đã hết hạn ngày {fmtDay(premiumUntil)}</>}.</>}
          {profile?.role && profile.role !== 'member' && <> Vai trò: <strong>{profile.role === 'admin' ? 'quản trị viên' : 'điều hành viên'}</strong>.</>}
        </p>
        <p className="small mb-0"><Link href="/nang-cap">{pro ? 'Gia hạn và xem lịch sử thanh toán' : 'Xem quyền lợi gói Pro và lịch sử thanh toán'}</Link></p>
      </section>

      <section className="card account-section" id="thu-nhac" aria-labelledby="h-thu-nhac">
        <h2 id="h-thu-nhac"><Icon name="notifications" /> Thư nhắc hạn</h2>
        <p className="small muted">
          Dành cho cửa hàng và người tiếp thị: hoa hồng tới hạn, khoản chờ bạn xác nhận, khiếu nại chờ trả lời, gói Business sắp hết hạn. Nhiều nhất một thư mỗi ngày.
        </p>
        <form action={setReminderEmails} className="row-actions">
          <span className={`chip${muted ? '' : ' mint'}`}>{muted ? 'Đang tắt' : 'Đang bật'}</span>
          <button className="btn secondary pill" type="submit" name="on" value={muted ? '1' : '0'}>{muted ? 'Bật thư nhắc' : 'Tắt thư nhắc'}</button>
        </form>
      </section>

      <section className="card account-section" id="ban-tin" aria-labelledby="h-ban-tin">
        <h2 id="h-ban-tin"><Icon name="mail" /> Bản tin</h2>
        <p className="small muted">
          Công thức mới, kiến thức nguyên liệu và ưu đãi từ OpenCosmetic, gửi tới email đăng nhập của bạn. Huỷ lúc nào cũng được, ở đây hoặc bằng liên kết cuối thư.
        </p>
        <form action={setNewsletter} className="row-actions">
          <span className={`chip${subscribed ? ' mint' : ''}`}>{subscribed ? 'Đang nhận' : 'Chưa đăng ký'}</span>
          <button className="btn secondary pill" type="submit" name="on" value={subscribed ? '0' : '1'}>{subscribed ? 'Huỷ nhận bản tin' : 'Nhận bản tin'}</button>
        </form>
      </section>

      <section className="card account-section" id="phien" aria-labelledby="h-phien">
        <h2 id="h-phien"><Icon name="devices" /> Phiên đăng nhập</h2>
        <p className="small muted">Nếu bạn từng đăng nhập trên máy lạ hoặc làm mất điện thoại, đăng xuất mọi thiết bị khác. Phiên trên trình duyệt này vẫn giữ.</p>
        <div className="row-actions">
          <form action={signOutOthers}><button className="btn secondary pill" type="submit">Đăng xuất các thiết bị khác</button></form>
          <form action="/auth/signout" method="post"><button className="btn secondary pill" type="submit">Đăng xuất trên máy này</button></form>
        </div>
      </section>

      <section className="card account-section" id="du-lieu" aria-labelledby="h-du-lieu">
        <h2 id="h-du-lieu"><Icon name="download" /> Dữ liệu của tôi</h2>
        <p className="small muted">
          Tải một tệp JSON gồm hồ sơ, công thức (kèm nguyên liệu và các bước), nhật ký mẻ, kết quả thử ổn định, hồ sơ PIF, hồ sơ da, tủ nguyên liệu,
          nguồn và giá riêng, bài viết, bình luận, đánh giá, đơn gói Pro và thông báo của bạn.
        </p>
        <a className="btn secondary pill" href="/my/account/export" download><Icon name="download" /> Tải dữ liệu (JSON)</a>
      </section>

      <section className="card account-section danger-zone" id="xoa-tai-khoan" aria-labelledby="h-xoa">
        <h2 id="h-xoa"><Icon name="delete_forever" /> Xoá tài khoản</h2>
        <ul className="small">
          <li>Xoá vĩnh viễn email, hồ sơ, hồ sơ da, tủ nguyên liệu, nhật ký mẻ, hồ sơ PIF, bài cộng đồng, bình luận, đánh giá, đơn gói Pro và thông báo.</li>
          <li>
            {kept > 0
              ? <>{kept} công thức đã xuất bản được giữ lại vì đã chia sẻ theo giấy phép CC BY-SA 4.0, nhưng không còn ghi tên bạn.</>
              : <>Công thức đã xuất bản (nếu có) được giữ lại theo giấy phép CC BY-SA 4.0, nhưng không còn ghi tên bạn.</>}
            {dropped > 0 && <> {dropped} công thức nháp, chờ duyệt hoặc bị trả về sẽ bị xoá.</>}
          </li>
          {pro && <li>Thời hạn gói Pro còn lại sẽ mất và không được hoàn tiền.</li>}
          <li>Không khôi phục được. Hãy <a href="/my/account/export" download>tải dữ liệu</a> trước nếu muốn giữ một bản.</li>
        </ul>
        {blockers.length > 0 ? (
          <div className="notice">
            <strong>Chưa xoá được tài khoản lúc này.</strong>
            <ul className="m-0">{blockers.map((b) => <li key={b}>{b}</li>)}</ul>
          </div>
        ) : (
          <details className="account-more">
            <summary>Tôi muốn xoá tài khoản</summary>
            <form action={deleteAccount} className="stack mt-s">
              <label className="field"><span>Gõ <strong>XOÁ</strong> để xác nhận</span><input name="confirm" required autoComplete="off" spellCheck={false} /></label>
              <div><button className="btn danger pill" type="submit">Xoá vĩnh viễn tài khoản</button></div>
            </form>
          </details>
        )}
      </section>
    </div>
  )
}
