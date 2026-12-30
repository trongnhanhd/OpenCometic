'use server'

import type { ProAsk } from '@/lib/pro-upgrade'
import { bestQuotes, cleanCode } from '@/lib/promotions'
import { getViewer } from '@/lib/supabase/server'

export type Result<T> = { ok: true; data: T } | { ok: false; error: string }
export type ProPlan = { id: string; months: number; /** giá phải trả, đã trừ khuyến mãi đang chạy */ price: number; list: number; label: string | null; /** mã gửi kèm khi tạo đơn */ code: string | null }
export type ProOrder = { id: string; plan_id: string; price_vnd: number; payment_code: string }

/** Hai gói Pro đang bán (tháng và năm) theo giá quản trị đặt. Ghi luôn tính năng vừa bấm để biết người dùng cần gì; ghi lỗi không ảnh hưởng hộp giá. */
export async function loadProPlans(ask: ProAsk): Promise<Result<ProPlan[]>> {
  const { supabase, user } = await getViewer()
  const [{ data, error }, quotes] = await Promise.all([
    supabase.from('premium_plans').select('id, months, price_vnd, tier').eq('active', true).neq('tier', 'business').order('months'),
    user ? bestQuotes(supabase) : null,
    user ? supabase.rpc('note_upgrade_ask', { p_ask: ask }).then(({ error }) => { if (error) console.error(error.message) }) : null,
  ])
  if (error) return { ok: false, error: 'Chưa tải được giá gói Pro' }
  return {
    ok: true,
    data: (data ?? []).map((p) => {
      const q = quotes?.get(p.id)
      return { id: p.id, months: p.months, list: p.price_vnd, price: q?.price_vnd ?? p.price_vnd, label: q?.discount_vnd ? q.label : null, code: q?.code ?? null }
    }),
  }
}

/** Tạo đơn, hoặc lấy lại đơn đang chờ của đúng gói và mã này. Cơ sở dữ liệu kiểm lại mã nên giá không theo trình duyệt. */
export async function startProOrder(planId: string, rawCode: string | null = null): Promise<Result<ProOrder>> {
  const { supabase, user } = await getViewer()
  if (!user) return { ok: false, error: 'Phiên đăng nhập đã hết. Hãy tải lại trang và đăng nhập lại' }
  const code = cleanCode(rawCode)
  const { data, error } = await supabase.rpc('create_premium_order', { p_plan_id: planId, ...(code ? { p_code: code } : {}) })
  if (error) return { ok: false, error: error.message }
  const { id, plan_id, price_vnd, payment_code } = data as ProOrder
  return { ok: true, data: { id, plan_id, price_vnd, payment_code } }
}
