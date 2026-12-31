import { redirect } from 'next/navigation'
import OrdersManager, { type OrderFilter } from '@/components/admin/OrdersManager'
import type { AdminKitOrder, MakerName } from '@/components/admin/KitOrderCard'
import type { PlanOrder } from '@/components/admin/PlanOrders'
import Flash from '@/components/Flash'
import { RECEIPT_SELECT, signReceipts, type Receipt } from '@/lib/receipts'
import { REFUND_SELECT, REFUND_STATUS, type RefundClaim } from '@/lib/refunds'
import { KIT_ORDER_SELECT, TO_SHIP, type KitOrder } from '@/lib/kit-orders'
import { loadProvinces } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đơn hàng' }

type Db = Awaited<ReturnType<typeof getViewer>>['supabase']
/** Đơn COD không qua bước chuyển tiền, nên có thêm mục gộp mọi đơn chờ đóng gói */
const TO_PACK = 'can-dong'
const KIT_FILTERS = [
  { key: TO_PACK, label: 'Cần đóng gói' },
  { key: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { key: 'PAID', label: 'Đã trả tiền, chờ đóng gói' },
  { key: 'SHIPPING', label: 'Đang giao' },
  { key: 'COMPLETED', label: 'Hoàn tất' },
  { key: 'CANCELLED', label: 'Đã huỷ' },
]
const MADE_LABEL: Record<string, string> = { [TO_PACK]: 'Cần làm', PAID: 'Đã trả tiền, chờ làm' }
const PLAN_FILTERS = [
  { key: 'PENDING_PAYMENT', label: 'Chờ thanh toán', status: 'pending' },
  { key: 'PAID', label: 'Đã thanh toán', status: 'paid' },
  { key: 'CANCELLED', label: 'Đã huỷ', status: 'cancelled' },
]
const RECEIPT_FILTERS = [
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'rejected', label: 'Đã từ chối' },
  { key: 'closed', label: 'Đơn đã xong hoặc huỷ' },
]
const REFUND_FILTERS = Object.entries(REFUND_STATUS).map(([key, label]) => ({ key, label }))
const LIMIT = 50
/** Mã đơn chỉ có chữ và số; bỏ phần còn lại để không lọt ký tự đại diện của LIKE */
const code = (q: string | undefined) => (q ?? '').replace(/[^a-z0-9]/gi, '').slice(0, 40)

/** Đơn bộ kit hoặc đơn đặt làm; hai loại chung một bảng, khác nhau ở kind */
async function shopOrders(kind: KitOrder['kind'], db: Db, tt: string | undefined, q: string) {
  const active = KIT_FILTERS.find((f) => f.key === tt)?.key ?? TO_PACK
  const pick = (key: string, columns: string, head: boolean) => {
    const base = db.from('kit_orders').select(columns, head ? { count: 'exact', head } : undefined).eq('kind', kind)
    // Đơn COD không chờ chuyển tiền: nằm ở mục Cần đóng gói, như bên người mua
    const rows = key === TO_PACK ? base.or(TO_SHIP) : key === 'PENDING_PAYMENT' ? base.eq('status', key).eq('payment_method', 'VIETQR') : base.eq('status', key)
    return q ? rows.ilike('payment_code', `%${q}%`) : rows
  }
  // Việc cần làm: đơn cũ trước. Đơn đã xong: đơn mới trước
  const [list, provinces, { data: makers }, ...counts] = await Promise.all([
    pick(active, kind === 'made' ? `${KIT_ORDER_SELECT}, lines:made_order_lines(position, name_vi, inci_name, percentage), payout:made_payouts(amount_vnd, paid_at)` : KIT_ORDER_SELECT, false).order('created_at', { ascending: active !== 'COMPLETED' && active !== 'CANCELLED' }).limit(LIMIT),
    loadProvinces(db),
    kind === 'made' ? db.from('made_makers').select('id, name').eq('status', 'approved').order('name') : Promise.resolve({ data: [] }),
    ...KIT_FILTERS.map((f) => pick(f.key, 'id', true)),
  ])
  const filters: OrderFilter[] = KIT_FILTERS.map((f, i) => ({ ...f, label: (kind === 'made' && MADE_LABEL[f.key]) || f.label, count: counts[i].count }))
  return { active, filters, failed: !!list.error, list: { kind, orders: (list.data ?? []) as unknown as AdminKitOrder[], provinces: new Map(provinces.map((p) => [p.code, p.name_vi])), makers: (makers ?? []) as MakerName[] } }
}

async function plans(db: Db, tt: string | undefined, q: string) {
  const active = PLAN_FILTERS.find((f) => f.key === tt) ?? PLAN_FILTERS[0]
  const pick = (status: string, columns: string, head: boolean) => {
    const rows = db.from('premium_orders').select(columns, head ? { count: 'exact', head } : undefined).eq('status', status)
    return q ? rows.ilike('payment_code', `%${q}%`) : rows
  }
  const [list, { data: names }, ...counts] = await Promise.all([
    pick(active.status, 'id, plan_id, months, price_vnd, payment_code, status, created_at, paid_at, discount_vnd, discount_label, member:profiles!premium_orders_member_id_fkey(display_name)', false)
      .order('created_at', { ascending: active.key === 'PENDING_PAYMENT' }).limit(LIMIT),
    db.from('premium_plans').select('id, name_vi'),
    ...PLAN_FILTERS.map((f) => pick(f.status, 'id', true)),
  ])
  const filters: OrderFilter[] = PLAN_FILTERS.map((f, i) => ({ key: f.key, label: f.label, count: counts[i].count }))
  return { active: active.key, filters, failed: !!list.error, list: { kind: 'plan' as const, orders: (list.data ?? []) as unknown as PlanOrder[], planName: new Map((names ?? []).map((p) => [p.id as string, p.name_vi as string])) } }
}

async function receipts(db: Db, tt: string | undefined, q: string) {
  const active = RECEIPT_FILTERS.find((f) => f.key === tt)?.key ?? 'pending'
  const pick = (status: string, columns: string, head: boolean) => {
    const rows = db.from('payment_receipts').select(columns, head ? { count: 'exact', head } : undefined).eq('status', status)
    return q ? rows.ilike('payment_code', `%${q}%`) : rows
  }
  const [list, ...counts] = await Promise.all([
    pick(active, RECEIPT_SELECT, false).order('created_at', { ascending: active === 'pending' }).limit(LIMIT),
    ...RECEIPT_FILTERS.map((f) => pick(f.key, 'id', true)),
  ])
  const rows = (list.data ?? []) as unknown as Receipt[]
  return { active, filters: RECEIPT_FILTERS.map((f, i) => ({ ...f, count: counts[i].count })), failed: !!list.error, list: { kind: 'receipt' as const, orders: rows, photos: await signReceipts(db, rows.map((r) => r.photo)) } }
}

async function refunds(db: Db, tt: string | undefined, q: string) {
  const active = REFUND_FILTERS.find((f) => f.key === tt)?.key ?? 'pending'
  const pick = (status: string, columns: string, head: boolean) => {
    const rows = db.from('refund_claims').select(columns, head ? { count: 'exact', head } : undefined).eq('status', status)
    return q ? rows.ilike('payment_code', `%${q}%`) : rows
  }
  const [list, ...counts] = await Promise.all([
    pick(active, REFUND_SELECT, false).order('created_at', { ascending: active === 'pending' }).limit(LIMIT),
    ...REFUND_FILTERS.map((f) => pick(f.key, 'id', true)),
  ])
  const rows = (list.data ?? []) as unknown as RefundClaim[]
  return { active, filters: REFUND_FILTERS.map((f, i) => ({ ...f, count: counts[i].count })), failed: !!list.error, list: { kind: 'refund' as const, orders: rows, photos: await signReceipts(db, rows.flatMap((r) => (r.photo ? [r.photo] : []))) } }
}

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ loai?: string; tt?: string; q?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/don-hang')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const q = code(sp.q)
  const [view, { count: waiting }, { count: owed }] = await Promise.all([
    sp.loai === 'goi' ? plans(supabase, sp.tt, q) : sp.loai === 'hoan-tien' ? refunds(supabase, sp.tt, q) : sp.loai === 'bien-lai' ? receipts(supabase, sp.tt, q) : shopOrders(sp.loai === 'dat-lam' ? 'made' : 'kit', supabase, sp.tt, q),
    supabase.from('payment_receipts').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('refund_claims').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ])
  return (
    <>
      <header className="page-head"><h1>Đơn hàng</h1></header>
      <Flash />
      <OrdersManager {...view} q={q} receipts={waiting ?? 0} refunds={owed ?? 0} />
    </>
  )
}
