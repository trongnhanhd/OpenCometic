import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import PrintButton from '@/app/recipes/[slug]/print/PrintButton'
import PackingSlip, { MadeSlip, type SlipOrder } from '@/components/admin/PackingSlip'
import Icon from '@/components/Icon'
import GroupSheet from '@/components/made/GroupSheet'
import { KIT_ORDER_SELECT, PAY_LABEL, TO_SHIP, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import type { MadeLine } from '@/lib/made'
import { showCode } from '@/lib/payment'
import { loadProvinces } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Phiếu đóng gói' }

/** Phiếu làm một mẻ của cả đợt đặt chung (?dot=…), phiếu của một đơn (?id=…), hoặc của mọi đơn bộ kit (?loai=dat-lam: đơn đặt làm) đang chờ, mỗi đơn một trang giấy */
export default async function PackingSlips({ searchParams }: { searchParams: Promise<{ id?: string; loai?: string; dot?: string }> }) {
  const { id, loai, dot } = await searchParams
  const made = loai === 'dat-lam'
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/don-hang')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  if (dot)
    return (
      <>
        <div className="promo-acts no-print"><Link className="btn secondary pill" href="/admin/don-hang?loai=dat-lam"><Icon name="arrow_back" /> Về đơn hàng</Link><PrintButton /></div>
        <GroupSheet db={supabase} id={dot} />
      </>
    )
  const base = supabase.from('kit_orders').select(`${KIT_ORDER_SELECT.replace('name_vi,', 'name_vi, ingredient:ingredients(inci_name),')}, lines:made_order_lines(position, name_vi, inci_name, percentage)`)
  const [{ data, error }, provinces] = await Promise.all([(id ? base.eq('id', id) : base.eq('kind', made ? 'made' : 'kit').or(TO_SHIP)).order('created_at').limit(50), loadProvinces(supabase)])
  const orders = (data ?? []) as unknown as (SlipOrder & KitOrder & { lines: MadeLine[] })[]
  return (
    <>
      <div className="promo-acts no-print">
        <Link className="btn secondary pill" href={`/admin/don-hang${made || orders[0]?.kind === 'made' ? '?loai=dat-lam' : ''}`}><Icon name="arrow_back" /> Về đơn hàng</Link>
        {orders.length > 0 && <PrintButton />}
      </div>
      {error ? <p className="error">Chưa đọc được đơn. Tải lại trang để thử lại.</p>
        : orders.length === 0 ? <p className="muted">{id ? 'Không tìm thấy đơn này.' : made ? 'Không có đơn nào chờ làm.' : 'Không có đơn nào chờ đóng gói.'}</p>
        : orders.map((o) => {
          const head = {
            payment: o.payment_method === 'COD' ? { label: 'Thu khi giao', text: formatVnd(o.total_vnd) } : { label: 'Thanh toán', text: PAY_LABEL.VIETQR },
            province: provinces.find((p) => p.code === o.province)?.name_vi ?? o.province,
          }
          return o.kind === 'made'
            ? <MadeSlip key={o.id} order={o} lines={o.lines} heading={`Phiếu làm ${showCode(o.payment_code)}`} {...head} />
            : <PackingSlip key={o.id} order={o} heading={`Phiếu đóng gói ${showCode(o.payment_code)}`} {...head} />
        })}
    </>
  )
}
