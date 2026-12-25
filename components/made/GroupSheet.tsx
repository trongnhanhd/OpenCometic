import type { SupabaseClient } from '@supabase/supabase-js'
import { GroupSlip } from '@/components/admin/PackingSlip'
import { KIT_ORDER_SELECT, type KitOrder } from '@/lib/kit-orders'
import type { MadeLine } from '@/lib/made'
import { loadProvinces } from '@/lib/sharing'

type Row = KitOrder & { lines: MadeLine[] }

/** Phiếu làm một mẻ của cả đợt đặt chung. RLS quyết định người xem đọc được đơn nào: quản trị viên mọi đơn, nơi làm chỉ đơn của mình. */
export default async function GroupSheet({ db, id }: { db: SupabaseClient; id: string }) {
  const [{ data, error }, provinces] = await Promise.all([
    /^[0-9a-f-]{36}$/.test(id)
      ? db.from('kit_orders').select(`${KIT_ORDER_SELECT}, lines:made_order_lines(position, name_vi, inci_name, percentage)`).eq('group_id', id).not('paid_at', 'is', null).neq('status', 'CANCELLED').order('created_at')
      : Promise.resolve({ data: [], error: null }),
    loadProvinces(db),
  ])
  if (error) return <p className="error">Chưa đọc được đơn. Tải lại trang để thử lại.</p>
  // Đơn đã giao cho nơi khác, hoặc đơn của chính người mua (không đọc được công thức), không thuộc mẻ này
  const all = ((data ?? []) as unknown as Row[]).filter((o) => o.lines.length > 0)
  if (!all.length) return <p className="muted">Chưa có đơn nào trong đợt này đã trả tiền.</p>
  // Cùng đợt nhưng quản trị viên đã chuyển bớt đơn cho nơi khác: mỗi nơi một phiếu
  const makers = [...new Set(all.map((o) => o.maker_name ?? 'OpenCosmetic'))]
  return makers.map((maker) => {
    const orders = all.filter((o) => (o.maker_name ?? 'OpenCosmetic') === maker)
    return <GroupSlip key={maker} maker={maker} people={orders[0].group?.people ?? orders.length} lines={orders[0].lines} orders={orders.map((o) => ({ order: o, province: provinces.find((p) => p.code === o.province)?.name_vi ?? o.province }))} />
  })
}
