import Link from '@/components/Link'
import { loadCheckout } from '@/app/kits/shop-actions'
import Icon from '@/components/Icon'
import { DIFFICULTY, label } from '@/lib/labels'
import type { MadeSource } from '@/lib/made'
import { loadMadeQuote } from '@/lib/made-load'
import { getViewer } from '@/lib/supabase/server'
import MadeWays from './MadeWays'

/** Phần thân trang Đặt làm, dùng chung cho công thức đã đăng, mẫu công thức và công thức đang thử. Người xem đã đăng nhập. */
export default async function MadeOrder({ source, grams, group, back, reviewed = false }: { source: MadeSource; grams?: number; /** mở sẵn cách đặt chung: "1", hoặc mã nơi làm */ group?: string; /** nơi tự làm khi chưa đặt được */ back: { href: string; text: string }; /** công thức đã qua kiểm duyệt */ reviewed?: boolean }) {
  const { supabase, user, isAdmin } = await getViewer()
  const [{ quote, error }, info] = await Promise.all([loadMadeQuote(supabase, source), loadCheckout()])
  // Không tự đặt ở hồ sơ nhận làm của chính mình
  const q = quote && { ...quote, makers: quote.makers.filter((m) => !m.user_id || m.user_id !== user?.id), groups: quote.groups.filter((g) => !g.maker?.user_id || g.maker.user_id !== user?.id) }
  const problem = error ?? q?.blocker ?? (q && !q.open && !isAdmin ? 'OpenCosmetic chưa nhận đơn đặt làm' : q && !q.self && q.makers.length === 0 ? 'Chưa có nơi nào khác nhận làm' : !info.ok ? info.error : null)
  return (
    <>
      <header className="page-head">
        <h1>Đặt làm{q && ` ${q.title}`}</h1>
        {q && !problem && <p className="lead">Sản phẩm được pha theo đúng công thức này rồi gửi tới bạn. Độ khó: {label(DIFFICULTY, q.difficulty).toLowerCase()}.</p>}
      </header>
      {problem || !q || !info.ok ? (
        <div className="notice" role="status"><p className="m-0">{problem ?? 'Chưa đọc được giá đặt làm'}.</p><p className="m-0 mt-s"><Link className="btn secondary pill small-btn" href={back.href} prefetch={false}>{back.text}</Link></p></div>
      ) : (
        <>
          {!q.open && <p className="notice small">Đang tắt nhận đơn: khách chưa thấy trang này, bạn đặt thử được vì là quản trị viên. <Link href="/admin/dat-lam">Mở nhận đơn</Link></p>}
          <div className="made-layout">
            <div className="card kit-inline"><MadeWays source={source} quote={q} info={info.data} grams={grams} admin={isAdmin} group={group} /></div>
            <aside className="card side-panel small">
              <h2 className="aside-title"><Icon name="health_and_safety" /> Trước khi đặt</h2>
              <ul className="tight-list m-0">
                {!reviewed && <li>Công thức này chưa qua kiểm duyệt. Người làm xem lại trước khi pha, không làm được thì huỷ đơn và hoàn tiền.</li>}
                {q.allergens.length > 0 && <li>Có chất dễ gây dị ứng: {q.allergens.join(', ')}.</li>}
                <li>Thử trên vùng da nhỏ 24 giờ trước khi dùng.</li>
                <li>Hàng làm riêng cho từng đơn nên chỉ huỷ được khi chưa trả tiền.</li>
              </ul>
            </aside>
          </div>
        </>
      )}
    </>
  )
}
