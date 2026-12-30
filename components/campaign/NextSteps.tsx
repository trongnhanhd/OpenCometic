import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { WORKSPACE_PATH, nextStep, zaloHref, zaloText, type Client } from '@/lib/campaign'
import { formatVnd } from '@/lib/labels'
import type { YearPlan } from '@/lib/campaign-load'
import { PLAN_CAPS, PRO_RECIPES, perMonth } from '@/lib/plans'


/**
 * Sau khi nhận công thức: gói Pro 12 tháng, một việc miễn phí làm được ngay, và Zalo khi có người trả lời.
 * Khách tới được đây là đã xác nhận email, nên nút Pro mở mã thanh toán ngay tại trang (components/pro/ProModal nghe data-pro).
 * desk: đang ở bàn làm việc, nên thay lối sang bàn làm việc bằng một việc nữa.
 */
export default function NextSteps({ segment, plan, zalo, premium, desk = false }: { segment: Client; plan: YearPlan | null; zalo: string | null; premium: boolean; desk?: boolean }) {
  const { free, more, pro } = nextStep(segment, { labels: PLAN_CAPS.labels.pro, pif: PLAN_CAPS.pif.pro, recipes: PRO_RECIPES })
  return (
    <section className="cp-next" aria-labelledby="buoc-tiep">
      <h2 id="buoc-tiep">Bước tiếp theo</h2>
      {plan && !premium && (
        <div className="card cp-pro">
          <p className="chip mint m-0">Pro 12 tháng{plan.pct > 0 && `, rẻ hơn trả từng tháng ${plan.pct}%`}</p>
          <h3>{pro.title}</h3>
          <ul>{pro.points.map((x) => <li key={x}><Icon name="check_circle" /> {x}</li>)}</ul>
          <p className="cp-price m-0">{plan.price < plan.list && <><s className="muted"><span className="sr-only">Giá gốc: </span>{formatVnd(plan.list)}</s> </>}<strong>{formatVnd(plan.price)}</strong> <span className="small muted">cho 12 tháng, khoảng {formatVnd(perMonth(plan))} mỗi tháng</span></p>
          {plan.promo && <p className="plan-save cp-promo m-0">{plan.promo}: đã trừ {formatVnd(plan.list - plan.price)}</p>}
          <Link className="btn pill" href="/nang-cap?ky=12#goi" data-pro="pro" aria-haspopup="dialog">Lấy Pro 12 tháng</Link>
          <p className="small muted m-0">Chuyển khoản một lần, không tự trừ tiền khi hết hạn. <Link href="/nang-cap">So sánh các gói</Link></p>
        </div>
      )}
      <div className="cp-next-more">
        {[free, desk ? more : { href: WORKSPACE_PATH, label: 'Nhờ chuyên gia làm bản riêng', text: 'Gửi yêu cầu và xem đề xuất miễn phí, trước khi quyết định.' }].map((x) => (
          <Link key={x.href} className="card cp-free" href={x.href}><strong>{x.label} <Icon name="arrow_forward" /></strong><span className="small muted">{x.text}</span></Link>
        ))}
        {zalo && <a className="card cp-free" href={zaloHref(zalo)} target="_blank" rel="noopener"><strong>Hỏi qua Zalo{zaloText(zalo)} <Icon name="chat_bubble_outline" /></strong><span className="small muted">Hỏi về công thức vừa nhận hoặc về các gói.</span></a>}
      </div>
    </section>
  )
}
