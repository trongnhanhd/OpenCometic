import Link from 'next/link'
import { redirect } from 'next/navigation'
import PrintButton from '@/app/recipes/[slug]/print/PrintButton'
import PackingSlip, { type SlipOrder } from '@/components/admin/PackingSlip'
import Icon from '@/components/Icon'
import { KIT_ORDER_SELECT, TO_SHIP } from '@/lib/kit-orders'
import { loadProvinces } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Phiếu đóng gói' }

/** Phiếu của một đơn (?id=…), hoặc của mọi đơn đang chờ đóng gói, mỗi đơn một trang giấy */
export default async function PackingSlips({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/don-hang')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const base = supabase.from('kit_orders').select(KIT_ORDER_SELECT.replace('name_vi,', 'name_vi, ingredient:ingredients(inci_name),'))
  const [{ data, error }, provinces] = await Promise.all([(id ? base.eq('id', id) : base.or(TO_SHIP)).order('created_at').limit(50), loadProvinces(supabase)])
  const orders = (data ?? []) as unknown as SlipOrder[]
  return (
    <>
      <div className="promo-acts no-print">
        <Link className="btn secondary pill" href="/admin/don-hang"><Icon name="arrow_back" /> Về đơn hàng</Link>
        {orders.length > 0 && <PrintButton />}
      </div>
      {error ? <p className="error">Chưa đọc được đơn. Tải lại trang để thử lại.</p>
        : orders.length === 0 ? <p className="muted">{id ? 'Không tìm thấy đơn này.' : 'Không có đơn nào chờ đóng gói.'}</p>
        : orders.map((o) => <PackingSlip key={o.id} order={o} province={provinces.find((p) => p.code === o.province)?.name_vi ?? o.province} />)}
    </>
  )
}
