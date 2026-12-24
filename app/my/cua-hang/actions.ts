'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cleanCode } from '@/lib/promotions'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const PATH = '/my/cua-hang'
const DAY = /^\d{4}-\d{2}-\d{2}$/
const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const int = (f: FormData, k: string) => {
  const raw = str(f, k).replace(/[.\s]/g, '')
  return raw === '' ? null : Number(raw)
}
type Err = { message: string; code?: string } | null

async function done(error: Err, ok: string, hash = ''): Promise<never> {
  const message = error?.code === '42501' ? 'Cần gói Business còn hạn để làm việc này.' : error?.message
  await setFlash(error ? 'err' : 'ok', message ?? ok)
  revalidatePath(PATH)
  redirect(PATH + hash)
}
const fail = (message: string, hash: string) => done({ message }, '', hash)

export async function createPromo(form: FormData) {
  const here = '#tao-khuyen-mai'
  const rawCode = str(form, 'code')
  const code = cleanCode(rawCode)
  const percent = str(form, 'kind') === 'percent'
  const value = int(form, 'value')
  const where = str(form, 'channel')
  // "kits" là mọi bộ kit, "kit-12" là một bộ kit, số là một cửa hàng
  const kit = where.startsWith('kit-') ? Number(where.slice(4)) : null
  const supplier = kit || where === 'kits' ? null : Number(where)
  const from = str(form, 'starts_on')
  const to = str(form, 'ends_on')
  if (rawCode && !code) await fail('Mã gồm 4 đến 20 chữ không dấu hoặc số.', here)
  if (value == null || !Number.isInteger(value) || (percent ? value < 1 || value > 50 : value < 1000)) await fail('Mức giảm từ 1 đến 50%, hoặc từ 1.000 đ.', here)
  if ((from && !DAY.test(from)) || (to && !DAY.test(to)) || (from && to && to < from)) await fail('Ngày kết thúc phải sau ngày bắt đầu.', here)
  const supabase = await createClient()
  const { error } = await supabase.from('shop_promos').insert({
    channel: supplier ? 'store' : 'kits',
    supplier_id: supplier,
    kit_id: kit,
    title_vi: str(form, 'title_vi').slice(0, 120),
    code: code || null,
    percent: percent ? value : null,
    amount_vnd: percent ? null : value,
    max_discount_vnd: percent ? int(form, 'max_discount_vnd') : null,
    min_order_vnd: int(form, 'min_order_vnd') ?? 0,
    // Ngày theo giờ Việt Nam: bắt đầu 0 giờ, kết thúc hết ngày
    ...(from ? { starts_at: `${from}T00:00:00+07:00` } : {}),
    ends_at: to ? `${to}T23:59:59+07:00` : null,
    max_uses: int(form, 'max_uses'),
    per_member: int(form, 'per_member'),
    listed: form.get('listed') === 'on',
  })
  await done(error && (error.code === '23505' ? { message: `Bạn đã có mã ${code} rồi.` } : error.code === '23514' ? { message: 'Hãy kiểm tra lại tên, ngày và các con số.' } : error),
    'Đã tạo khuyến mãi.', error ? here : '#khuyen-mai')
}

export async function togglePromo(form: FormData) {
  const on = str(form, 'on') === '1'
  const supabase = await createClient()
  const { error } = await supabase.from('shop_promos').update({ active: on }).eq('id', Number(str(form, 'id')))
  await done(error, on ? 'Đã bật lại khuyến mãi.' : 'Đã tắt khuyến mãi. Đơn đã đặt giữ giá.', '#khuyen-mai')
}

/** Sửa phần không làm đổi mức giảm khách đã thấy: tên, hạn, số lượt, đơn tối thiểu */
export async function editPromo(form: FormData) {
  const to = str(form, 'ends_on')
  if (to && !DAY.test(to)) await fail('Ngày kết thúc không hợp lệ.', '#khuyen-mai')
  const supabase = await createClient()
  const { error } = await supabase.from('shop_promos').update({
    title_vi: str(form, 'title_vi').slice(0, 120),
    ends_at: to ? `${to}T23:59:59+07:00` : null,
    min_order_vnd: int(form, 'min_order_vnd') ?? 0,
    max_uses: int(form, 'max_uses'),
    per_member: int(form, 'per_member'),
  }).eq('id', Number(str(form, 'id')))
  await done(error?.code === '23514' ? { message: 'Hãy kiểm tra lại tên, ngày và các con số.' } : error, 'Đã lưu khuyến mãi. Đơn đã đặt giữ giá.', '#khuyen-mai')
}

export async function saveProgram(form: FormData) {
  const here = '#chuong-trinh'
  const pct = int(form, 'commission_pct')
  const hold = int(form, 'hold_days')
  if (pct == null || !Number.isInteger(pct) || pct < 1 || pct > 50) await fail('Hoa hồng từ 1 đến 50%.', here)
  if (hold == null || !Number.isInteger(hold) || hold < 0 || hold > 60) await fail('Thời gian chờ từ 0 đến 60 ngày.', here)
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${PATH}`)
  const { error } = await supabase.from('shop_programs').upsert({
    owner_id: data.user.id, enabled: form.get('enabled') === 'on', commission_pct: pct, hold_days: hold, terms: str(form, 'terms').slice(0, 500) || null, updated_at: new Date().toISOString(),
  })
  await done(error, 'Đã lưu chương trình tiếp thị. Đơn đã đặt giữ mức hoa hồng cũ.', here)
}

/** Ô % để trống nghĩa là bỏ mức riêng */
async function readRate(form: FormData, here: string) {
  const pct = int(form, 'pct')
  if (pct != null && (!Number.isInteger(pct) || pct < 1 || pct > 50)) await fail('Hoa hồng từ 1 đến 50%.', here)
  return pct
}

export async function setAffiliateRate(form: FormData) {
  const pct = await readRate(form, '#tiep-thi')
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_affiliate_rate', { p_id: Number(str(form, 'id')), p_pct: pct })
  await done(error, pct == null ? 'Người này theo mức chung. Đơn đã đặt giữ mức cũ.' : `Đã đặt mức ${pct}% cho người này. Đơn đã đặt giữ mức cũ.`, '#tiep-thi')
}

export async function setKitRate(form: FormData) {
  const here = '#muc-bo-kit'
  const pct = str(form, 'clear') ? null : await readRate(form, here)
  if (pct == null && !str(form, 'clear')) await fail('Hãy nhập mức hoa hồng cho bộ kit.', here)
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_kit_rate', { p_kit: Number(str(form, 'kit_id')), p_pct: pct })
  await done(error, pct == null ? 'Đã bỏ mức riêng của bộ kit.' : `Đã đặt mức ${pct}% cho bộ kit. Đơn đã đặt giữ mức cũ.`, here)
}

export async function setAffiliateStatus(form: FormData) {
  const blocked = str(form, 'status') === 'blocked'
  const supabase = await createClient()
  const { error } = await supabase.from('shop_affiliates').update({ status: blocked ? 'blocked' : 'active' }).eq('id', Number(str(form, 'id')))
  await done(error, blocked ? 'Đã ngừng liên kết của người này. Hoa hồng đã ghi vẫn cần trả.' : 'Đã mở lại liên kết.', '#tiep-thi')
}

export async function payCommissions(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('pay_shop_commissions', { p_member: str(form, 'member_id'), p_expected: Number(str(form, 'amount')), p_note: str(form, 'note') || null })
  await done(error, 'Đã ghi nhận và báo người tiếp thị xác nhận.', '#hoa-hong')
}

export async function voidCommission(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('void_shop_commission', { p_id: Number(str(form, 'id')), p_reason: str(form, 'reason') })
  await done(error, 'Đã huỷ khoản hoa hồng và báo người tiếp thị.', '#hoa-hong')
}
