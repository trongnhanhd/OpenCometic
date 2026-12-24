'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { cleanCode } from '@/lib/promotions'

const PATH = '/admin/promotions'
const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const int = (f: FormData, k: string) => {
  const raw = str(f, k).replace(/[.\s]/g, '')
  return raw === '' ? null : Number(raw)
}

async function done(error: { message: string } | null, ok: string, hash = ''): Promise<never> {
  await setFlash(error ? 'err' : 'ok', error ? error.message : ok)
  revalidatePath(PATH)
  redirect(PATH + hash)
}
const fail = (message: string, hash: string) => done({ message }, '', hash)

export async function saveSettings(form: FormData) {
  const keys = ['referee_discount_pct', 'member_commission_pct', 'expert_commission_pct', 'staff_commission_pct', 'expert_discount_pct', 'hold_days', 'min_payout_vnd'] as const
  const patch: Record<string, number | boolean | string> = { referral_enabled: form.get('referral_enabled') === 'on', updated_at: new Date().toISOString() }
  for (const k of keys) {
    const n = int(form, k)
    const [min, max] = k === 'min_payout_vnd' ? [1000, 10_000_000] : [0, k === 'hold_days' ? 90 : 50]
    if (n == null || !Number.isInteger(n) || n < min || n > max) await fail('Hãy kiểm tra lại các con số: tỷ lệ từ 0 đến 50%, thời gian chờ từ 0 đến 90 ngày.', '#gioi-thieu')
    patch[k] = n!
  }
  const supabase = await createClient()
  const { data, error } = await supabase.from('promo_settings').update(patch).eq('id', true).select('referral_enabled')
  await done(error ?? (data?.length ? null : { message: 'Chỉ quản trị viên đổi được thiết lập.' }), 'Đã lưu. Đơn đã tạo giữ mức cũ.', '#gioi-thieu')
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

export async function createCode(form: FormData) {
  const code = cleanCode(str(form, 'code'))
  const kind = str(form, 'kind')
  const value = int(form, 'value')
  const from = str(form, 'starts_on')
  const to = str(form, 'ends_on')
  const plan = str(form, 'plan_id')
  const audience = str(form, 'audience')
  if (!code) await fail('Mã gồm 4 đến 20 chữ không dấu hoặc số.', '#tao-ma')
  if (value == null || !Number.isInteger(value) || (kind === 'percent' ? value < 1 || value > 50 : value < 1000)) await fail('Mức giảm từ 1 đến 50%, hoặc từ 1.000 đ.', '#tao-ma')
  if ((from && !DAY.test(from)) || (to && !DAY.test(to)) || (from && to && to < from)) await fail('Ngày kết thúc phải sau ngày bắt đầu.', '#tao-ma')
  const supabase = await createClient()
  const { error } = await supabase.from('promo_codes').insert({
    code, title_vi: str(form, 'title_vi').slice(0, 120),
    percent: kind === 'percent' ? value : null,
    amount_vnd: kind === 'percent' ? null : value,
    max_discount_vnd: kind === 'percent' ? int(form, 'max_discount_vnd') : null,
    plan_ids: plan ? [plan] : null,
    audience: ['all', 'new', 'expert'].includes(audience) ? audience : 'all',
    // Ngày theo giờ Việt Nam: bắt đầu 0 giờ, kết thúc hết ngày
    ...(from ? { starts_at: `${from}T00:00:00+07:00` } : {}),
    ends_at: to ? `${to}T23:59:59+07:00` : null,
    max_uses: int(form, 'max_uses'),
    per_member: int(form, 'per_member') ?? 1,
    featured: form.get('featured') === 'on',
  })
  await done(error && { message: error.code === '23505' ? `Mã ${code} đã có rồi.` : error.code === '23514' ? 'Hãy kiểm tra lại tên, ngày và các con số của mã.' : error.message }, `Đã tạo mã ${code}.`, error ? '#tao-ma' : '#ma')
}

export async function updateCode(form: FormData) {
  const field = str(form, 'field') === 'featured' ? 'featured' : 'active'
  const on = str(form, 'on') === '1'
  const supabase = await createClient()
  const { error } = await supabase.from('promo_codes').update({ [field]: on }).eq('id', Number(str(form, 'id')))
  await done(error, field === 'active' ? (on ? 'Đã bật lại mã.' : 'Đã tắt mã. Đơn đã tạo với mã này giữ giá.') : on ? 'Mã sẽ hiện trên dải khuyến mãi trong khoảng một phút.' : 'Mã sẽ thôi hiện trên dải khuyến mãi trong khoảng một phút.', '#ma')
}

export async function processPayout(form: FormData) {
  const action = str(form, 'action')
  const supabase = await createClient()
  const { error } = await supabase.rpc('process_payout', { p_id: Number(str(form, 'id')), p_action: action, p_note: str(form, 'note') || null })
  await done(error, action === 'paid' ? 'Đã ghi nhận đã chuyển tiền và báo người nhận.' : 'Đã từ chối; tiền trở lại số dư của người giới thiệu.', '#rut-tien')
}

export async function voidCommission(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('void_commission', { p_id: Number(str(form, 'id')), p_reason: str(form, 'reason') })
  await done(error, 'Đã huỷ khoản hoa hồng.', '#hoa-hong')
}
