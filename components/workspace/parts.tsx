import Icon from '@/components/Icon'
import { zaloHref, zaloText } from '@/lib/campaign'
import { formatVnd } from '@/lib/labels'
import { splitLinks } from '@/lib/forum'

/** Số di động Việt Nam, viết liền hay cách đều được; khớp với cleanPhone. Báo ngay trên ô để không mất phần đã gõ */
export const PHONE = String.raw`\s*(\+?84|0)([\s.\-]*[0-9]){9}\s*`
export const day = (iso: string) => new Date(iso).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: 'numeric', month: 'numeric', year: 'numeric' }).replaceAll('-', '/')

/** Giá và số ngày trong đề xuất; để trống thì nói rõ là chưa báo */
export const Terms = ({ price, days }: { price: number | null; days: number | null }) => (
  <p className="ws-terms m-0"><strong>{price == null ? 'Chưa báo giá' : price === 0 ? 'Miễn phí' : formatVnd(price)}</strong>{days != null && <span className="muted"> trong {days} ngày</span>}</p>
)

/** Chữ do người khác viết: giữ xuống dòng, liên kết bấm được và không giúp trang đích lên hạng */
export const Words = ({ text }: { text: string }) => (
  <p className="prewrap ws-words m-0">{splitLinks(text).map((x, i) => (x.href ? <a key={i} href={x.href} target="_blank" rel="noopener nofollow ugc">{x.text}</a> : x.text))}</p>
)

export const ZaloLink = ({ phone }: { phone: string }) => (
  <a className="btn pill" href={zaloHref(phone)} target="_blank" rel="noopener"><Icon name="chat_bubble_outline" /> Nhắn Zalo{zaloText(phone)}</a>
)
