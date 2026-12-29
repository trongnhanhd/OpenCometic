import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { fmtTime } from '@/lib/forum'
import { fmtG, type KitOrder } from '@/lib/kit-orders'
import { isFuture } from '@/lib/labels'

/** Dòng nhắc trên đơn thuộc một đợt đặt chung, cho người làm: làm chung một mẻ với các đơn khác. Một mình một đợt thì như đơn thường. */
export default function GroupNote({ group: g, waiting, slip }: { group: KitOrder['group']; /** hàng chưa gửi */ waiting: boolean; /** trang in phiếu cả mẻ */ slip: string }) {
  if (!g || g.people < 2) return null
  const open = isFuture(g.pay_by)
  return (
    <p className="small m-0"><Icon name="groups" /> Đợt đặt chung {g.people} người, {fmtG(g.total_gram)}.{waiting && open && ` Khách còn lại trả trước ${fmtTime(g.pay_by)}, nên đợi rồi làm một mẻ.`} <Link href={slip} target="_blank">In phiếu cả mẻ</Link></p>
  )
}
