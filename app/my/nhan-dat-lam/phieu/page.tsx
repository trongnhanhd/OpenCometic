import type { Metadata } from 'next'
import Link from '@/components/Link'
import { notFound, redirect } from 'next/navigation'
import PrintButton from '@/app/recipes/[slug]/print/PrintButton'
import { MadeSlip } from '@/components/admin/PackingSlip'
import Icon from '@/components/Icon'
import GroupSheet from '@/components/made/GroupSheet'
import { KIT_ORDER_SELECT, PAY_LABEL, type KitOrder } from '@/lib/kit-orders'
import type { MadeLine } from '@/lib/made'
import { showCode } from '@/lib/payment'
import { loadProvinces } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Phiếu làm', robots: { index: false } }

/** Phiếu làm của một đơn (?id=…) hoặc của cả đợt đặt chung (?dot=…), cho cửa hàng hoặc chuyên gia nhận đơn đó */
export default async function MakerSlip({ searchParams }: { searchParams: Promise<{ id?: string; dot?: string }> }) {
  const { id = '', dot } = await searchParams
  if (!/^[0-9a-f-]{36}$/.test(dot ?? id)) notFound()
  const { supabase, user } = await getViewer()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/my/nhan-dat-lam/phieu?${dot ? `dot=${dot}` : `id=${id}`}`)}`)
  if (dot)
    return (
      <>
        <div className="promo-acts no-print"><Link className="btn secondary pill" href="/my/nhan-dat-lam"><Icon name="arrow_back" /> Về đơn đặt làm</Link><PrintButton /></div>
        <GroupSheet db={supabase} id={dot} />
      </>
    )
  const [{ data }, provinces] = await Promise.all([
    supabase.from('kit_orders').select(`${KIT_ORDER_SELECT}, lines:made_order_lines(position, name_vi, inci_name, percentage)`).eq('id', id).eq('kind', 'made').maybeSingle(),
    loadProvinces(supabase),
  ])
  const o = data as unknown as (KitOrder & { lines: MadeLine[] }) | null
  // Người mua đọc được đơn của mình nhưng không đọc được công thức chốt lúc đặt
  if (!o?.lines.length) notFound()
  return (
    <>
      <div className="promo-acts no-print">
        <Link className="btn secondary pill" href={`/my/nhan-dat-lam#don-${o.id}`}><Icon name="arrow_back" /> Về đơn đặt làm</Link>
        <PrintButton />
      </div>
      <MadeSlip order={{ ...o, items: [] }} lines={o.lines} heading={`Phiếu làm ${showCode(o.payment_code)}`} payment={{ label: 'Thanh toán', text: PAY_LABEL.VIETQR }} province={provinces.find((p) => p.code === o.province)?.name_vi ?? o.province} />
    </>
  )
}
