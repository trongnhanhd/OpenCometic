import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { SEGMENTS, campaignHref, type Segment } from '@/lib/campaign'

const COPY: Record<Segment, { title: string; text: string }> = {
  personal_user: { title: 'Nhận một công thức hợp với da bạn', text: 'Trả lời vài câu, xem ngay tỷ lệ từng chất và cách làm. Miễn phí.' },
  learner: { title: 'Chưa biết làm món nào trước?', text: 'Trả lời hai câu, nhận một công thức vừa sức kèm số gam từng chất. Miễn phí.' },
  spa_brand: { title: 'Cần công thức nền cho dòng sản phẩm riêng?', text: 'Trả lời ba câu, xem ngay một công thức nền có đủ tỷ lệ. Miễn phí.' },
}

/** Lời mời nhận công thức, đặt ở trang khách từ Google và mạng xã hội hay đọc xong rồi rời đi. Nơi đặt tự kiểm: chỉ hiện khi chưa đăng nhập. */
export default function Invite({ segment = 'personal_user' }: { segment?: Segment }) {
  return (
    <Link className="card cp-invite no-print" href={campaignHref(segment)}>
      <Icon name={segment === 'personal_user' ? 'spa' : SEGMENTS[segment].icon} /><span><strong>{COPY[segment].title}</strong><span className="small muted">{COPY[segment].text}</span></span><Icon name="arrow_forward" />
    </Link>
  )
}
