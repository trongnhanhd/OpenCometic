import type { Metadata } from 'next'
import Link from '@/components/Link'
import { notFound, redirect } from 'next/navigation'
import PrintButton from '@/app/recipes/[slug]/print/PrintButton'
import PackingSlip from '@/components/admin/PackingSlip'
import Icon from '@/components/Icon'
import { formatVnd } from '@/lib/labels'
import { KIT_REQUEST_SELECT, orderTotal, type KitRequest } from '@/lib/kits'
import { weighList } from '@/lib/my-orders'
import { loadRecipe } from '@/lib/recipes'
import { loadProvinces } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Phiếu cân nguyên liệu', robots: { index: false } }

type SlipKit = { seller_id: string; title: string; batch_g: number; excluded_ids: string[]; includes_equipment: boolean; includes_packaging: boolean; price_vnd: number; recipe: { slug: string; title_vi: string } | null }

/** Phiếu cân cho người bán: từng nguyên liệu, quy cách gói chiết và số gam cần chuẩn bị của một đơn */
export default async function WeighSlip({ searchParams }: { searchParams: Promise<{ don?: string }> }) {
  const id = Number((await searchParams).don)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const { supabase, user } = await getViewer()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/cua-toi/don-hang/phieu?don=${id}`)}`)
  const { data } = await supabase.from('kit_requests')
    .select(`${KIT_REQUEST_SELECT}, kit:recipe_kits!inner(seller_id, title, batch_g, excluded_ids, includes_equipment, includes_packaging, price_vnd, recipe:recipes(slug, title_vi))`)
    .eq('id', id).eq('kit.seller_id', user.id).maybeSingle()
  const o = data as unknown as (KitRequest & { kit: SlipKit }) | null
  if (!o?.kit.recipe) notFound()
  const [recipe, provinces] = await Promise.all([loadRecipe(supabase, o.kit.recipe.slug), loadProvinces(supabase)])
  const { items, left } = weighList((recipe?.phases ?? []).flatMap((p) => p.items), Number(o.kit.batch_g), o.quantity, o.kit.excluded_ids)
  const cod = o.payment === 'cod'
  return (
    <>
      <div className="promo-acts no-print">
        <Link className="btn secondary pill" href={`/cua-toi/don-hang?ban=1&don=${o.id}#don-${o.id}`}><Icon name="arrow_back" /> Về đơn bán</Link>
        {items.length > 0 && <PrintButton />}
      </div>
      {items.length === 0 ? <p className="notice">Bạn chưa xem được bảng tỷ lệ của công thức này, có thể vì gói Pro đã hết hạn. <Link href="/nang-cap#goi" data-pro="recipe">Gia hạn Pro</Link> để in phiếu cân.</p> : (
        <PackingSlip heading={`Phiếu cân nguyên liệu, đơn #${o.id}`} province={provinces.find((p) => p.code === o.province)?.name_vi ?? o.province}
          payment={cod ? { label: 'Thu khi giao', text: formatVnd(orderTotal(o, o.kit.price_vnd).total) } : { label: 'Thanh toán', text: 'Chuyển khoản' }}
          sets={o.quantity} extras={[o.kit.includes_equipment ? 'Dụng cụ kèm theo như mô tả bộ kit' : '', o.kit.includes_packaging ? 'Chai lọ, bao bì thành phẩm' : ''].filter(Boolean)}
          order={{ recipe_title: `${o.kit.title}, ${o.kit.recipe.title_vi}`, batch_size_gram: o.kit.batch_g, created_at: o.created_at, recipient: o.recipient, phone: o.phone, address: o.address, note: o.message, carrier: o.carrier, tracking_code: o.tracking_code, left_out: left, items }} />
      )}
    </>
  )
}
