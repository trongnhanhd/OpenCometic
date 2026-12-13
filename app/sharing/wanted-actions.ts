'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const PROV = /^[a-z-]{2,40}$/
const ING = /^ing_[a-z0-9_]{1,100}$/

async function done(path: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath('/sharing')
  revalidatePath('/sharing/wanted')
  revalidatePath(path.split('#')[0].split('?')[0])
  redirect(path)
}

async function signedIn(next: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return { supabase, uid: data.user.id }
}

const backTo = (f: FormData, fallback: string) => {
  const b = str(f, 'back')
  return b.startsWith('/') && !b.startsWith('//') ? b : fallback
}

export async function createWanted(form: FormData) {
  const back = '/sharing/wanted#dang-tin'
  const { supabase } = await signedIn(back)
  const ingredient_id = str(form, 'ingredient_id')
  const amount = Number(str(form, 'amount_g').replace(',', '.'))
  const priceRaw = str(form, 'max_price_vnd').replace(/[.\s,đ]/g, '')
  const price = priceRaw ? Number(priceRaw) : null
  const province = str(form, 'province')
  if (!ING.test(ingredient_id)) await done(back, 'err', 'Hãy chọn nguyên liệu.')
  if (!(amount > 0 && amount <= 10000)) await done(back, 'err', 'Lượng cần phải từ 0,1 g đến 10 kg.')
  if (price != null && !(Number.isInteger(price) && price >= 0 && price <= 10000000)) await done(back, 'err', 'Giá không hợp lệ.')
  if (!PROV.test(province)) await done(back, 'err', 'Hãy chọn tỉnh, thành phố.')
  const { data, error } = await supabase
    .from('ingredient_wanted')
    .insert({ ingredient_id, amount_g: amount, max_price_vnd: price, province, area: str(form, 'area').slice(0, 80) || null, note: str(form, 'note').slice(0, 500) || null })
    .select('id, alerted')
    .single()
  if (error) await done(back, 'err', error.message)
  const n = (data!.alerted as number) ?? 0
  await done(`/sharing/wanted/${data!.id}`, 'ok',
    n > 0 ? `Đã đăng tin và báo cho ${n} thành viên gần bạn có sẵn nguyên liệu này.` : 'Đã đăng tin. Chưa ai gần bạn ghi có nguyên liệu này trong tủ; tin vẫn hiện cho mọi người.')
}

export async function setWantedStatus(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/sharing/wanted/${id}`)
  const status = str(form, 'status')
  if (!['open', 'found', 'closed'].includes(status)) await done(`/sharing/wanted/${id}`, 'err', 'Trạng thái không hợp lệ.')
  const { error } = await supabase.from('ingredient_wanted').update({ status }).eq('id', id)
  await done(`/sharing/wanted/${id}`, error ? 'err' : 'ok', error ? error.message : status === 'open' ? 'Tin đang tìm trở lại.' : 'Đã đóng tin.')
}

export async function deleteWanted(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/sharing/wanted/${id}`)
  const { error } = await supabase.from('ingredient_wanted').delete().eq('id', id)
  await done('/sharing/wanted#cua-toi', error ? 'err' : 'ok', error ? error.message : 'Đã xoá tin.')
}

export async function hideWanted(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn(`/sharing/wanted/${id}`)
  const show = str(form, 'show') === '1'
  const reason = str(form, 'reason').slice(0, 300)
  if (!show && !reason) await done(`/sharing/wanted/${id}`, 'err', 'Cần ghi lý do khi ẩn tin.')
  const { error } = await supabase.from('ingredient_wanted').update(show ? { status: 'open', hidden_reason: null } : { status: 'hidden', hidden_reason: reason }).eq('id', id)
  await done(`/sharing/wanted/${id}`, error ? 'err' : 'ok', error ? error.message : show ? 'Đã hiện lại tin.' : 'Đã ẩn tin và báo người đăng.')
}

export async function replyWanted(form: FormData) {
  const id = Number(str(form, 'wanted_id'))
  const back = `/sharing/wanted/${id}#tra-loi`
  const { supabase } = await signedIn(back)
  const message = str(form, 'message').slice(0, 500)
  if (!message) await done(back, 'err', 'Hãy viết vài dòng cho người cần.')
  const offerRaw = str(form, 'offer_id')
  const { error } = await supabase
    .from('wanted_replies')
    .insert({ wanted_id: id, message, contact: str(form, 'contact').slice(0, 120) || null, offer_id: offerRaw ? Number(offerRaw) : null })
  await done(back, error ? 'err' : 'ok',
    error ? (error.code === '23505' ? 'Bạn đã trả lời tin này rồi.' : error.message) : 'Đã gửi. Bạn sẽ nhận thông báo nếu người cần chọn bạn.')
}

export async function withdrawReply(form: FormData) {
  const id = Number(str(form, 'wanted_id'))
  const { supabase, uid } = await signedIn(`/sharing/wanted/${id}`)
  const { error } = await supabase.from('wanted_replies').delete().eq('wanted_id', id).eq('user_id', uid)
  await done(`/sharing/wanted/${id}#tra-loi`, error ? 'err' : 'ok', error ? error.message : 'Đã rút trả lời.')
}

export async function chooseReply(form: FormData) {
  const wantedId = Number(str(form, 'wanted_id'))
  const back = `/sharing/wanted/${wantedId}#tra-loi`
  const { supabase } = await signedIn(back)
  const status = str(form, 'status')
  if (!['chosen', 'declined', 'pending'].includes(status)) await done(back, 'err', 'Trạng thái không hợp lệ.')
  const { error } = await supabase.from('wanted_replies').update({ status }).eq('id', Number(str(form, 'id')))
  await done(back, error ? 'err' : 'ok', error ? error.message : status === 'chosen' ? 'Đã chọn và báo người có nguyên liệu. Hãy liên hệ để hẹn nhận.' : 'Đã lưu.')
}

export async function setWantedAlerts(form: FormData) {
  const back = backTo(form, '/sharing/wanted')
  const { supabase, uid } = await signedIn(back)
  const on = str(form, 'on') === '1'
  const { data } = await supabase.from('member_areas').select('user_id').eq('user_id', uid).maybeSingle()
  if (!data) await done(back, 'err', 'Hãy chọn khu vực của bạn trước.')
  const { error } = await supabase.from('member_areas').update({ wanted_alerts: on }).eq('user_id', uid)
  await done(back, error ? 'err' : 'ok', error ? error.message : on ? 'Đã bật báo khi người gần bạn cần nguyên liệu bạn có.' : 'Đã tắt báo tin cần nguyên liệu.')
}
