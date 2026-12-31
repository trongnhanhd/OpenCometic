'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { saveOwn } from '@/lib/save-own'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const PROV = /^[a-z-]{2,40}$/
const ING = /^ing_[a-z0-9_]{1,100}$/
const DAY = /^\d{4}-\d{2}-\d{2}$/

async function done(path: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath('/sharing')
  revalidatePath(path.split('#')[0].split('?')[0])
  redirect(path)
}

async function signedIn(next: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return { supabase, uid: data.user.id }
}

/** Trang quay về sau khi lưu, chỉ nhận đường dẫn nội bộ */
const backTo = (f: FormData, fallback: string) => {
  const b = str(f, 'back')
  return b.startsWith('/') && !b.startsWith('//') ? b : fallback
}

export async function setMyArea(form: FormData) {
  const back = backTo(form, '/sharing')
  const { supabase, uid } = await signedIn(back)
  const province = str(form, 'province')
  if (!province) {
    const { error } = await supabase.from('member_areas').delete().eq('user_id', uid)
    await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã bỏ khu vực của bạn.')
  }
  if (!PROV.test(province)) await done(back, 'err', 'Tỉnh không hợp lệ.')
  const { error } = await saveOwn(supabase, 'member_areas', { user_id: uid }, {}, { province }, { updated_at: new Date().toISOString() })
  revalidatePath('/suppliers')
  await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã lưu khu vực của bạn. Cửa hàng và tin chia lẻ gần bạn sẽ được ưu tiên.')
}

export async function createOffer(form: FormData) {
  const { supabase } = await signedIn('/sharing#dang-tin')
  const ingredient_id = str(form, 'ingredient_id')
  const kind = str(form, 'kind')
  const amount = Number(str(form, 'amount_g').replace(',', '.'))
  const priceRaw = str(form, 'price_vnd').replace(/[.\s]/g, '')
  const price = priceRaw ? Number(priceRaw) : null
  const province = str(form, 'province')
  const expires = str(form, 'expires_on')
  if (!ING.test(ingredient_id)) await done('/sharing#dang-tin', 'err', 'Hãy chọn nguyên liệu.')
  if (!['share', 'give', 'swap'].includes(kind)) await done('/sharing#dang-tin', 'err', 'Hãy chọn hình thức.')
  if (!(amount > 0 && amount <= 100000)) await done('/sharing#dang-tin', 'err', 'Lượng phải từ 0,1 đến 100.000 g.')
  if (kind === 'share' && price != null && !(Number.isInteger(price) && price >= 0 && price <= 100000000))
    await done('/sharing#dang-tin', 'err', 'Giá không hợp lệ.')
  if (!PROV.test(province)) await done('/sharing#dang-tin', 'err', 'Hãy chọn tỉnh, thành phố.')
  if (expires && !DAY.test(expires)) await done('/sharing#dang-tin', 'err', 'Hạn dùng không hợp lệ.')
  if (form.get('agree') !== 'on') await done('/sharing#dang-tin', 'err', 'Hãy xác nhận các lưu ý an toàn trước khi đăng.')
  const { data, error } = await supabase
    .from('ingredient_offers')
    .insert({
      ingredient_id,
      kind,
      amount_g: amount,
      price_vnd: kind === 'share' ? price : null,
      province,
      area: str(form, 'area').slice(0, 80) || null,
      handover: ['meet', 'ship', 'both'].includes(str(form, 'handover')) ? str(form, 'handover') : 'both',
      expires_on: expires || null,
      note: str(form, 'note').slice(0, 500) || null,
    })
    .select('id')
    .single()
  if (error) await done('/sharing#dang-tin', 'err', error.message)
  await done(`/sharing/${data!.id}`, 'ok', 'Đã đăng tin. Bạn sẽ nhận thông báo khi có người muốn nhận.')
}

export async function setOfferStatus(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/sharing/${id}`)
  const status = str(form, 'status')
  if (!['open', 'reserved', 'closed'].includes(status)) await done(`/sharing/${id}`, 'err', 'Trạng thái không hợp lệ.')
  const { error } = await supabase.from('ingredient_offers').update({ status }).eq('id', id)
  await done(`/sharing/${id}`, error ? 'err' : 'ok', error ? error.message : status === 'closed' ? 'Đã đóng tin.' : status === 'reserved' ? 'Đã đánh dấu đã hẹn.' : 'Tin đang nhận yêu cầu trở lại.')
}

export async function deleteOffer(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/sharing/${id}`)
  const { error } = await supabase.from('ingredient_offers').delete().eq('id', id)
  await done('/sharing#cua-toi', error ? 'err' : 'ok', error ? error.message : 'Đã xoá tin.')
}

export async function hideOffer(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/sharing/${id}`)
  const show = str(form, 'show') === '1'
  const reason = str(form, 'reason').slice(0, 300)
  if (!show && !reason) await done(`/sharing/${id}`, 'err', 'Cần ghi lý do khi ẩn tin.')
  const { error } = await supabase.from('ingredient_offers').update(show ? { status: 'open', hidden_reason: null } : { status: 'hidden', hidden_reason: reason }).eq('id', id)
  await done(`/sharing/${id}`, error ? 'err' : 'ok', error ? error.message : show ? 'Đã hiện lại tin.' : 'Đã ẩn tin và báo người đăng.')
}

export async function requestOffer(form: FormData) {
  const id = Number(str(form, 'offer_id'))
  const { supabase } = await signedIn(`/sharing/${id}`)
  const message = str(form, 'message').slice(0, 500)
  if (!message) await done(`/sharing/${id}#yeu-cau`, 'err', 'Hãy viết vài dòng cho người đăng.')
  const { error } = await supabase.from('offer_requests').insert({ offer_id: id, message, contact: str(form, 'contact').slice(0, 120) || null })
  await done(`/sharing/${id}#yeu-cau`, error ? 'err' : 'ok',
    error ? (error.code === '23505' ? 'Bạn đã gửi yêu cầu cho tin này rồi.' : error.message) : 'Đã gửi yêu cầu. Bạn sẽ nhận thông báo khi người đăng trả lời.')
}

export async function withdrawRequest(form: FormData) {
  const id = Number(str(form, 'offer_id'))
  const { supabase, uid } = await signedIn(`/sharing/${id}`)
  const { error } = await supabase.from('offer_requests').update({ status: 'withdrawn' }).eq('offer_id', id).eq('user_id', uid)
  await done(`/sharing/${id}#yeu-cau`, error ? 'err' : 'ok', error ? error.message : 'Đã rút yêu cầu.')
}

export async function answerRequest(form: FormData) {
  const offerId = Number(str(form, 'offer_id'))
  const { supabase } = await signedIn(`/sharing/${offerId}`)
  const status = str(form, 'status')
  if (!['accepted', 'declined'].includes(status)) await done(`/sharing/${offerId}#yeu-cau`, 'err', 'Trạng thái không hợp lệ.')
  const { error } = await supabase
    .from('offer_requests')
    .update({ status, owner_reply: str(form, 'owner_reply').slice(0, 500) || null })
    .eq('id', Number(str(form, 'id')))
  await done(`/sharing/${offerId}#yeu-cau`, error ? 'err' : 'ok', error ? error.message : status === 'accepted' ? 'Đã đồng ý và báo người gửi.' : 'Đã trả lời người gửi.')
}
