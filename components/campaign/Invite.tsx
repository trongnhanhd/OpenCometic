import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { CAMPAIGN_PATH } from '@/lib/campaign'

/** Lời mời nhận công thức, đặt ở trang khách từ Google và mạng xã hội hay đọc xong rồi rời đi. Chỉ hiện khi chưa đăng nhập. */
export default function Invite({ title = 'Nhận một công thức hợp với da bạn', text = 'Trả lời vài câu, xem ngay tỷ lệ từng chất và cách làm. Miễn phí.' }: { title?: string; text?: string }) {
  return (
    <Link className="card cp-invite no-print" href={`${CAMPAIGN_PATH}?nhom=da`}>
      <Icon name="spa" /><span><strong>{title}</strong><span className="small muted">{text}</span></span><Icon name="arrow_forward" />
    </Link>
  )
}
