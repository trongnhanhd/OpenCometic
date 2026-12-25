'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { affiliateCookie, visitorCookie } from '@/lib/affiliate'
import { CHANNELS } from '@/lib/member-page'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const PROV = /^[a-z-]{2,40}$/
const RCP = /^rcp_[a-z0-9_]{1,100}$/
const ING = /^[a-z0-9_:-]{1,120}$/

async function done(path: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath('/kits')
  revalidatePath(path.split('#')[0].split('?')[0])
  redirect(path)
}

async function signedIn(next: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return { supabase, uid: data.user.id }
}

/** Đọc và kiểm tra các trường của bộ kit (dùng chung cho đăng mới và sửa) */
async function readKit(form: FormData, back: string) {
  const title = str(form, 'title').slice(0, 120)
  const batch = Number(str(form, 'batch_g').replace(',', '.'))
  const priceRaw = str(form, 'price_vnd').replace(/[.\s]/g, '')
  const price = Number(priceRaw)
  const province = str(form, 'province')
  if (title.length < 3) await done(back, 'err', 'Tên bộ kit cần ít nhất 3 ký tự.')
  if (!(batch > 0 && batch <= 100000)) await done(back, 'err', 'Lượng thành phẩm phải từ 1 đến 100.000 g.')
  if (!priceRaw || !(Number.isInteger(price) && price >= 0 && price <= 100000000)) await done(back, 'err', 'Giá không hợp lệ (nhập 0 nếu tặng).')
  if (!PROV.test(province)) await done(back, 'err', 'Hãy chọn tỉnh, thành phố gửi hàng.')
  const shipRaw = str(form, 'ship_fee_vnd').replace(/[.\s]/g, '')
  const ship = shipRaw ? Number(shipRaw) : null
  if (ship != null && !(Number.isInteger(ship) && ship >= 0 && ship <= 10000000)) await done(back, 'err', 'Phí gửi không hợp lệ.')
  const prep = Math.min(30, Math.max(0, Math.trunc(Number(str(form, 'prep_days'))) || 0))
  const pay = form.getAll('pay_methods').map(String).filter((x) => x === 'cod' || x === 'transfer')
  if (!pay.length) await done(back, 'err', 'Hãy chọn ít nhất một cách nhận thanh toán.')
  const excluded = [...new Set(form.getAll('excluded').map(String).filter((x) => ING.test(x)))].slice(0, 60)
  return {
    title,
    description: str(form, 'description').slice(0, 2000) || null,
    batch_g: batch,
    price_vnd: price,
    excluded_ids: excluded,
    includes_equipment: form.get('includes_equipment') === 'on',
    includes_packaging: form.get('includes_packaging') === 'on',
    province,
    ships_nationwide: form.get('ships_nationwide') === 'on',
    ship_fee_vnd: ship,
    prep_days: prep,
    pay_methods: [...new Set(pay)],
  }
}

export async function createKit(form: FormData) {
  const recipe_id = str(form, 'recipe_id')
  const slug = str(form, 'slug')
  const back = `/kits/new?recipe=${encodeURIComponent(slug)}`
  const { supabase } = await signedIn(back)
  if (!RCP.test(recipe_id)) await done('/kits', 'err', 'Công thức không hợp lệ.')
  const fields = await readKit(form, back)
  if (form.get('agree') !== 'on') await done(back, 'err', 'Hãy xác nhận các cam kết của người bán trước khi đăng.')
  const { data, error } = await supabase.from('recipe_kits').insert({ recipe_id, ...fields }).select('id').single()
  if (error) await done(back, 'err', error.message)
  revalidatePath(`/recipes/${slug}`)
  await done(`/kits/${data!.id}`, 'ok', 'Đã đăng bộ kit. Bộ kit hiện ở trang công thức; bạn sẽ nhận thông báo khi có người đặt.')
}

export async function updateKit(form: FormData) {
  const id = Number(str(form, 'id'))
  const back = `/kits/${id}`
  const { supabase } = await signedIn(back)
  const fields = await readKit(form, `${back}?sua=1`)
  const { error } = await supabase.from('recipe_kits').update(fields).eq('id', id)
  await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã lưu bộ kit.')
}

export async function setKitStatus(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/kits/${id}`)
  const status = str(form, 'status')
  if (!['open', 'sold_out', 'paused'].includes(status)) await done(`/kits/${id}`, 'err', 'Trạng thái không hợp lệ.')
  const { error } = await supabase.from('recipe_kits').update({ status }).eq('id', id)
  await done(`/kits/${id}`, error ? 'err' : 'ok', error ? error.message
    : status === 'open' ? 'Bộ kit đang bán trở lại.' : status === 'sold_out' ? 'Đã báo tạm hết hàng.' : 'Đã tạm dừng bán.')
}

export async function deleteKit(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/kits/${id}`)
  const { error } = await supabase.from('recipe_kits').delete().eq('id', id)
  await done('/cua-toi/don-hang?ban=1#bo-kit', error ? 'err' : 'ok', error ? error.message : 'Đã xoá bộ kit.')
}

export async function hideKit(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/kits/${id}`)
  const show = str(form, 'show') === '1'
  const reason = str(form, 'reason').slice(0, 300)
  if (!show && !reason) await done(`/kits/${id}`, 'err', 'Cần ghi lý do khi ẩn bộ kit.')
  const { error } = await supabase.from('recipe_kits').update(show ? { status: 'paused', hidden_reason: null } : { status: 'hidden', hidden_reason: reason }).eq('id', id)
  await done(`/kits/${id}`, error ? 'err' : 'ok', error ? error.message : show ? 'Đã bỏ ẩn; bộ kit ở trạng thái tạm dừng cho tới khi người bán mở lại.' : 'Đã ẩn bộ kit và báo người bán.')
}

const PHONE = /^\+?[0-9 .-]{8,20}$/

/** Đặt mua bộ kit: thông tin giao hàng, cách thanh toán */
export async function placeOrder(form: FormData) {
  const id = Number(str(form, 'kit_id'))
  const back = `/kits/${id}/mua`
  const { supabase } = await signedIn(back)
  const quantity = Math.min(20, Math.max(1, Math.trunc(Number(str(form, 'quantity'))) || 1))
  const recipient = str(form, 'recipient').slice(0, 80)
  const phone = str(form, 'phone')
  const province = str(form, 'province')
  const address = str(form, 'address').slice(0, 300)
  const payment = str(form, 'payment')
  if (recipient.length < 2) await done(back, 'err', 'Hãy nhập tên người nhận.')
  if (!PHONE.test(phone)) await done(back, 'err', 'Số điện thoại không hợp lệ.')
  if (!PROV.test(province)) await done(back, 'err', 'Hãy chọn tỉnh, thành phố nhận hàng.')
  if (address.length < 5) await done(back, 'err', 'Hãy nhập địa chỉ giao hàng (số nhà, đường, phường, quận).')
  if (!['cod', 'transfer'].includes(payment)) await done(back, 'err', 'Hãy chọn cách thanh toán.')
  // Khách tới từ liên kết tiếp thị của chính cửa hàng này thì ghi nhận người giới thiệu; cơ sở dữ liệu kiểm tra lại mã
  const { data: kit } = await supabase.from('recipe_kits').select('seller_id').eq('id', id).maybeSingle()
  const jar = await cookies()
  const affiliate = kit ? jar.get(affiliateCookie(kit.seller_id))?.value.slice(0, 24) : undefined
  // Khách tới từ trang @ten của người bán thì ghi kênh, để báo cáo cửa hàng biết đơn tới từ đâu
  const visitor = kit ? jar.get(visitorCookie(kit.seller_id))?.value : undefined
  const source = visitor ? (visitor in CHANNELS ? visitor : 'khac') : null
  const { data, error } = await supabase
    .from('kit_requests')
    .insert({ kit_id: id, quantity, recipient, phone, province, address, payment, message: str(form, 'message').slice(0, 500) || null,
      promo_code: str(form, 'promo_code').slice(0, 24) || null, affiliate_code: affiliate ?? null, source })
    .select('id')
    .single()
  if (error) await done(back, 'err', error.code === '23505' ? 'Bạn đang có một đơn chờ xác nhận cho bộ kit này.' : error.message)
  revalidatePath('/cua-toi/don-hang')
  await done(`/cua-toi/don-hang?don=${data!.id}`, 'ok', 'Đã đặt hàng. Người bán sẽ xác nhận đơn; bạn nhận thông báo ở mỗi bước.')
}

export type KitQuoteResult = { discount: number; label: string | null; error: string | null }

/** Mức giảm cho một đơn đang điền; mã không dùng được thì có lý do */
export async function quoteKit(kitId: number, quantity: number, code: string): Promise<KitQuoteResult> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('quote_kit', { p_kit: kitId, p_qty: quantity, p_code: code.slice(0, 24) || null })
  const q = (data as { discount_vnd: number; label: string | null; error: string | null }[] | null)?.[0]
  return { discount: q?.discount_vnd ?? 0, label: q?.label ?? null, error: q?.error ?? error?.message ?? null }
}

/** Đổi trạng thái đơn. Cơ sở dữ liệu giữ nguyên trạng thái khi bước này không còn hợp lệ (đơn vừa được bên kia xử lý), nên phải đọc lại. */
async function changeOrder(supabase: Awaited<ReturnType<typeof createClient>>, id: number, patch: Record<string, string | null>) {
  const { data, error } = await supabase.from('kit_requests').update(patch).eq('id', id).select('status').maybeSingle()
  if (error) return error
  return data?.status === patch.status ? null : { message: 'Đơn vừa thay đổi nên chưa làm được bước này. Hãy xem lại trạng thái đơn.' }
}

/** Người mua: huỷ đơn còn chờ, hoặc báo đã nhận hàng */
export async function buyerUpdateOrder(form: FormData) {
  const id = Number(str(form, 'id'))
  const back = backTo(form, '/cua-toi/don-hang')
  const { supabase } = await signedIn(back)
  const status = str(form, 'status')
  if (!['withdrawn', 'received'].includes(status)) await done(back, 'err', 'Thao tác không hợp lệ.')
  const error = await changeOrder(supabase, id, { status })
  revalidatePath('/cua-toi/don-hang')
  await done(back, error ? 'err' : 'ok', error ? error.message : status === 'received' ? 'Đã ghi nhận bạn đã nhận hàng. Hãy đánh giá người bán nhé.' : 'Đã huỷ đơn.')
}

/** Người bán: nhận hoặc từ chối đơn, ghi giao xong hay hoàn hàng, trả lời */
export async function sellerUpdateOrder(form: FormData) {
  const id = Number(str(form, 'id'))
  const back = backTo(form, '/cua-toi/don-hang?ban=1')
  const { supabase } = await signedIn(back)
  const status = str(form, 'status')
  if (!['accepted', 'declined', 'received', 'returned'].includes(status)) await done(back, 'err', 'Thao tác không hợp lệ.')
  const patch: Record<string, string | null> = { status }
  if (form.has('seller_reply')) patch.seller_reply = str(form, 'seller_reply').slice(0, 500) || null
  const error = await changeOrder(supabase, id, patch)
  revalidatePath('/cua-toi/don-hang')
  await done(back, error ? 'err' : 'ok', error ? error.message
    : status === 'accepted' ? 'Đã nhận đơn và báo người mua.'
      : status === 'received' ? 'Đã đánh dấu giao xong.' : status === 'returned' ? 'Đã ghi hoàn hàng.' : 'Đã từ chối đơn.')
}

async function sellerStep(form: FormData, fn: string, args: Record<string, string | null>, ok: string) {
  const back = backTo(form, '/cua-toi/don-hang?ban=1')
  const { supabase } = await signedIn(back)
  const { error } = await supabase.rpc(fn, { p_id: Number(str(form, 'id')), ...args })
  await done(back, error ? 'err' : 'ok', error ? `${error.message}.` : ok)
}
/** Người bán báo đã đóng gói xong */
export async function packOrder(form: FormData) {
  await sellerStep(form, 'pack_kit_request', {}, 'Đã đóng gói. Khi giao cho đơn vị vận chuyển, hãy nhập mã vận đơn.')
}
/** Người bán giao hàng, hoặc sửa vận đơn của đơn đang giao */
export async function shipOrder(form: FormData) {
  await sellerStep(form, 'ship_kit_request', { p_carrier: str(form, 'carrier'), p_code: str(form, 'tracking_code') || null }, 'Đã lưu vận đơn và báo người mua.')
}

/** Trang quay về sau khi lưu, chỉ nhận đường dẫn nội bộ */
const backTo = (f: FormData, fallback: string) => {
  const b = str(f, 'back')
  return b.startsWith('/') && !b.startsWith('//') ? b : fallback
}
