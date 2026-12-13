'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const num = (f: FormData, k: string) => Number(str(f, k).replace(/\s/g, '').replace(',', '.'))
const vnd = (f: FormData, k: string) => {
  const raw = str(f, k).replace(/[.\s,đ]/g, '')
  return raw ? Number(raw) : 0
}
const PROV = /^[a-z-]{2,40}$/
const ING = /^ing_[a-z0-9_]{1,100}$/
const DAY = /^\d{4}-\d{2}-\d{2}$/

async function done(path: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath('/group-buys')
  revalidatePath(path.split('#')[0].split('?')[0])
  redirect(path)
}

async function signedIn(next: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return { supabase, uid: data.user.id }
}

export async function createGroupBuy(form: FormData) {
  const back = '/group-buys#mo-dot'
  const { supabase } = await signedIn(back)
  const ingredient_id = str(form, 'ingredient_id')
  const supplierRaw = str(form, 'supplier_id')
  const supplier_id = supplierRaw ? Number(supplierRaw) : null
  const pack_g = num(form, 'pack_g')
  const pack_price_vnd = vnd(form, 'pack_price_vnd')
  const shipping_vnd = vnd(form, 'shipping_vnd')
  const organizer_g = str(form, 'organizer_g') ? num(form, 'organizer_g') : 0
  const min_join_g = str(form, 'min_join_g') ? num(form, 'min_join_g') : 10
  const province = str(form, 'province')
  const deadline = str(form, 'deadline')
  if (!ING.test(ingredient_id)) await done(back, 'err', 'Hãy chọn nguyên liệu.')
  if (supplier_id != null && !(Number.isInteger(supplier_id) && supplier_id > 0)) await done(back, 'err', 'Cửa hàng không hợp lệ.')
  if (!(pack_g >= 10 && pack_g <= 100000)) await done(back, 'err', 'Khối lượng gói phải từ 10 g đến 100 kg.')
  if (!(Number.isInteger(pack_price_vnd) && pack_price_vnd >= 1000 && pack_price_vnd <= 100000000)) await done(back, 'err', 'Giá gói phải từ 1.000 đ.')
  if (!(Number.isInteger(shipping_vnd) && shipping_vnd >= 0 && shipping_vnd <= 10000000)) await done(back, 'err', 'Phí gửi không hợp lệ.')
  if (!(organizer_g >= 0 && organizer_g < pack_g)) await done(back, 'err', 'Phần của bạn phải nhỏ hơn cả gói.')
  if (!(min_join_g > 0 && min_join_g <= pack_g - organizer_g)) await done(back, 'err', 'Phần tối thiểu phải nhỏ hơn phần còn lại của gói.')
  if (!PROV.test(province)) await done(back, 'err', 'Hãy chọn tỉnh, thành phố nhận hàng.')
  if (!DAY.test(deadline)) await done(back, 'err', 'Hãy chọn hạn chốt.')
  if (form.get('agree') !== 'on') await done(back, 'err', 'Hãy xác nhận các lưu ý trước khi mở đợt.')
  const { data, error } = await supabase
    .from('group_buys')
    .insert({
      ingredient_id,
      supplier_id,
      pack_g,
      pack_price_vnd,
      shipping_vnd,
      organizer_g,
      min_join_g,
      province,
      area: str(form, 'area').slice(0, 80) || null,
      deadline,
      note: str(form, 'note').slice(0, 800) || null,
    })
    .select('id')
    .single()
  if (error) await done(back, 'err', error.message)
  await done(`/group-buys/${data!.id}`, 'ok', 'Đã mở đợt mua chung. Bạn sẽ nhận thông báo khi có người tham gia và khi đủ gói.')
}

export async function joinGroupBuy(form: FormData) {
  const id = Number(str(form, 'id'))
  const back = `/group-buys/${id}#tham-gia`
  const { supabase, uid } = await signedIn(back)
  const amount_g = num(form, 'amount_g')
  if (!(amount_g > 0 && amount_g <= 100000)) await done(back, 'err', 'Hãy nhập số gam bạn cần.')
  const contact = str(form, 'contact').slice(0, 120) || null
  const { data: existing } = await supabase.from('group_buy_joins').select('user_id').eq('group_buy_id', id).eq('user_id', uid).maybeSingle()
  const { error } = existing
    ? await supabase.from('group_buy_joins').update({ amount_g, contact }).eq('group_buy_id', id).eq('user_id', uid)
    : await supabase.from('group_buy_joins').insert({ group_buy_id: id, amount_g, contact })
  await done(back, error ? 'err' : 'ok', error ? error.message : existing ? 'Đã cập nhật phần của bạn.' : 'Đã đăng ký phần của bạn. Bạn sẽ nhận thông báo khi đủ gói và khi đặt hàng.')
}

export async function leaveGroupBuy(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase, uid } = await signedIn(`/group-buys/${id}`)
  const { error } = await supabase.from('group_buy_joins').delete().eq('group_buy_id', id).eq('user_id', uid)
  await done(`/group-buys/${id}#tham-gia`, error ? 'err' : 'ok', error ? error.message : 'Đã rút khỏi đợt mua chung.')
}

export async function setGroupBuyStatus(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/group-buys/${id}`)
  const status = str(form, 'status')
  if (!['open', 'ordered', 'done', 'cancelled'].includes(status)) await done(`/group-buys/${id}`, 'err', 'Trạng thái không hợp lệ.')
  const msg: Record<string, string> = {
    open: 'Đã mở lại đợt mua chung.',
    ordered: 'Đã chuyển sang “Đã đặt hàng” và báo người tham gia.',
    done: 'Đã đánh dấu chia xong. Cảm ơn bạn!',
    cancelled: 'Đã huỷ đợt và báo người tham gia.',
  }
  const { error } = await supabase.from('group_buys').update({ status }).eq('id', id)
  await done(`/group-buys/${id}`, error ? 'err' : 'ok', error ? error.message : msg[status])
}

export async function updateGroupBuyNote(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/group-buys/${id}`)
  const deadline = str(form, 'deadline')
  if (!DAY.test(deadline)) await done(`/group-buys/${id}`, 'err', 'Hạn chốt không hợp lệ.')
  const { error } = await supabase
    .from('group_buys')
    .update({ deadline, area: str(form, 'area').slice(0, 80) || null, note: str(form, 'note').slice(0, 800) || null })
    .eq('id', id)
  await done(`/group-buys/${id}`, error ? 'err' : 'ok', error ? error.message : 'Đã lưu thay đổi.')
}

export async function markPaid(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/group-buys/${id}`)
  const paid = str(form, 'paid') === '1'
  const { error } = await supabase.from('group_buy_joins').update({ paid }).eq('group_buy_id', id).eq('user_id', str(form, 'user_id'))
  await done(`/group-buys/${id}#nguoi-tham-gia`, error ? 'err' : 'ok', error ? error.message : paid ? 'Đã ghi nhận đã trả tiền.' : 'Đã bỏ đánh dấu.')
}

export async function deleteGroupBuy(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/group-buys/${id}`)
  const { data, error } = await supabase.from('group_buys').delete().eq('id', id).select('id')
  if (!error && (data ?? []).length === 0) await done(`/group-buys/${id}`, 'err', 'Đã có người tham gia, hãy huỷ đợt thay vì xoá.')
  await done('/group-buys#cua-toi', error ? 'err' : 'ok', error ? error.message : 'Đã xoá đợt mua chung.')
}

export async function hideGroupBuy(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/group-buys/${id}`)
  const show = str(form, 'show') === '1'
  const reason = str(form, 'reason').slice(0, 300)
  if (!show && !reason) await done(`/group-buys/${id}`, 'err', 'Cần ghi lý do khi ẩn.')
  const { error } = await supabase.from('group_buys').update(show ? { status: 'open', hidden_reason: null } : { status: 'hidden', hidden_reason: reason }).eq('id', id)
  await done(`/group-buys/${id}`, error ? 'err' : 'ok', error ? error.message : show ? 'Đã hiện lại.' : 'Đã ẩn và báo người tổ chức.')
}
