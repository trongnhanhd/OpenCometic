'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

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
  await done('/kits?cua-toi=1', error ? 'err' : 'ok', error ? error.message : 'Đã xoá bộ kit.')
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

export async function requestKit(form: FormData) {
  const id = Number(str(form, 'kit_id'))
  const { supabase } = await signedIn(`/kits/${id}`)
  const message = str(form, 'message').slice(0, 500)
  const quantity = Math.min(20, Math.max(1, Math.trunc(Number(str(form, 'quantity'))) || 1))
  if (!message) await done(`/kits/${id}#dat`, 'err', 'Hãy viết vài dòng cho người bán.')
  const { error } = await supabase.from('kit_requests').insert({ kit_id: id, quantity, message, contact: str(form, 'contact').slice(0, 120) || null })
  await done(`/kits/${id}#dat`, error ? 'err' : 'ok',
    error ? (error.code === '23505' ? 'Bạn đã gửi yêu cầu đặt bộ kit này rồi.' : error.message) : 'Đã gửi yêu cầu đặt. Bạn sẽ nhận thông báo khi người bán trả lời.')
}

export async function withdrawKitRequest(form: FormData) {
  const id = Number(str(form, 'kit_id'))
  const { supabase, uid } = await signedIn(`/kits/${id}`)
  const { error } = await supabase.from('kit_requests').update({ status: 'withdrawn' }).eq('kit_id', id).eq('user_id', uid)
  await done(`/kits/${id}#dat`, error ? 'err' : 'ok', error ? error.message : 'Đã rút yêu cầu đặt.')
}

export async function answerKitRequest(form: FormData) {
  const kitId = Number(str(form, 'kit_id'))
  const { supabase } = await signedIn(`/kits/${kitId}`)
  const status = str(form, 'status')
  if (!['accepted', 'declined'].includes(status)) await done(`/kits/${kitId}#dat`, 'err', 'Trạng thái không hợp lệ.')
  const { error } = await supabase
    .from('kit_requests')
    .update({ status, seller_reply: str(form, 'seller_reply').slice(0, 500) || null })
    .eq('id', Number(str(form, 'id')))
  await done(`/kits/${kitId}#dat`, error ? 'err' : 'ok', error ? error.message : status === 'accepted' ? 'Đã nhận đơn và báo người đặt.' : 'Đã trả lời người đặt.')
}
