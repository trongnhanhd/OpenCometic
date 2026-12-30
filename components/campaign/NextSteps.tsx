import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { nextStep, zaloHref, type Segment } from '@/lib/campaign'
import { formatVnd } from '@/lib/labels'
import { PLAN_CAPS, PRO_RECIPES, perMonth } from '@/lib/plans'

/** Gói Pro theo năm đang bán; pct: rẻ hơn trả từng tháng bao nhiêu; list: giá chưa trừ mã; promo: tên mã đã trừ, hoặc lời báo có mã cho người chưa đăng nhập */
export type YearPlan = { price: number; list: number; months: number; pct: number; promo: string | null }

/**
 * Sau khi nhận công thức: gói Pro 12 tháng, một việc miễn phí làm được ngay, và Zalo khi có người trả lời.
 * verified: đã xác nhận email nên mở được mã thanh toán ngay tại trang (components/pro/ProModal nghe data-pro). Chưa thì onAsk đưa về ô nhập mã.
 */
export default function NextSteps({ segment, plan, zalo, premium, verified, onAsk }: { segment: Segment; plan: YearPlan | null; zalo: string | null; premium: boolean; verified: boolean; onAsk?: () => void }) {
  const { free, pro } = nextStep(segment, { labels: PLAN_CAPS.labels.pro, pif: PLAN_CAPS.pif.pro, recipes: PRO_RECIPES })
  return (
    <section className="cp-next" aria-labelledby="buoc-tiep">
      <h2 id="buoc-tiep">Bước tiếp theo</h2>
      {plan && !premium && (
        <div className="card cp-pro">
          <p className="chip mint m-0">Pro 12 tháng{plan.pct > 0 && `, rẻ hơn trả từng tháng ${plan.pct}%`}</p>
          <h3>{pro.title}</h3>
          <ul>{pro.points.map((x) => <li key={x}><Icon name="check_circle" /> {x}</li>)}</ul>
          <p className="cp-price m-0">{plan.price < plan.list && <><s className="muted"><span className="sr-only">Giá gốc: </span>{formatVnd(plan.list)}</s> </>}<strong>{formatVnd(plan.price)}</strong> <span className="small muted">cho 12 tháng, khoảng {formatVnd(perMonth(plan))} mỗi tháng</span></p>
          {plan.promo && <p className="plan-save cp-promo m-0">{plan.price < plan.list ? `${plan.promo}: đã trừ ${formatVnd(plan.list - plan.price)}` : plan.promo}</p>}
          {verified
            ? <Link className="btn pill" href="/nang-cap?ky=12#goi" data-pro="pro" aria-haspopup="dialog">Lấy Pro 12 tháng</Link>
            : <button type="button" className="btn pill" onClick={onAsk}>Xác nhận email để lấy Pro 12 tháng</button>}
          <p className="small muted m-0">Chuyển khoản một lần, không tự trừ tiền khi hết hạn. <Link href="/nang-cap">So sánh các gói</Link></p>
        </div>
      )}
      <div className="cp-next-more">
        <Link className="card cp-free" href={free.href}><strong>{free.label} <Icon name="arrow_forward" /></strong><span className="small muted">{free.text}</span></Link>
        {zalo && <a className="card cp-free" href={zaloHref(zalo)} target="_blank" rel="noopener"><strong>Hỏi qua Zalo <Icon name="chat_bubble_outline" /></strong><span className="small muted">Hỏi về công thức vừa nhận hoặc về các gói.</span></a>}
      </div>
    </section>
  )
}
