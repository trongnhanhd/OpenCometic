'use server'

import { getViewer } from '@/lib/supabase/server'

export type Result<T> = { ok: true; data: T } | { ok: false; error: string }
export type ProPlan = { id: string; months: number; /** giá phải trả, đã trừ khuyến mãi đang chạy */ price: number; list: number; label: string | null }
export type ProOrder = { id: string; plan_id: string; price_vnd: number; payment_code: string }

/** Hai gói Pro đang bán (tháng và năm) theo giá quản trị đặt */
export async function loadProPlans(): Promise<Result<ProPlan[]>> {
  const { supabase, user } = await getViewer()
  const [{ data, error }, { data: quotes }] = await Promise.all([
    supabase.from('premium_plans').select('id, months, price_vnd, tier').eq('active', true).neq('tier', 'business').order('months'),
    user ? supabase.rpc('quote_premium', { p_code: null }) : Promise.resolve({ data: [] }),
  ])
  if (error) return { ok: false, error: 'Chưa tải được giá gói Pro' }
  const byId = new Map(((quotes ?? []) as { plan_id: string; price_vnd: number; discount_vnd: number; label: string | null }[]).map((q) => [q.plan_id, q]))
  return {
    ok: true,
    data: (data ?? []).map((p) => {
      const q = byId.get(p.id)
      return { id: p.id, months: p.months, list: p.price_vnd, price: q?.price_vnd ?? p.price_vnd, label: q?.discount_vnd ? q.label : null }
    }),
  }
}

/** Tạo đơn, hoặc lấy lại đơn đang chờ của đúng gói này */
export async function startProOrder(planId: string): Promise<Result<ProOrder>> {
  const { supabase, user } = await getViewer()
  if (!user) return { ok: false, error: 'Phiên đăng nhập đã hết. Hãy tải lại trang và đăng nhập lại' }
  const { data, error } = await supabase.rpc('create_premium_order', { p_plan_id: planId })
  if (error) return { ok: false, error: error.message }
  const { id, plan_id, price_vnd, payment_code } = data as ProOrder
  return { ok: true, data: { id, plan_id, price_vnd, payment_code } }
}

/** Hộp nâng cấp hỏi định kỳ để biết tiền đã về chưa */
export async function proOrderPaid(id: string): Promise<boolean> {
  const { supabase } = await getViewer()
  const { data } = await supabase.from('premium_orders').select('status').eq('id', id).maybeSingle()
  return data?.status === 'paid'
}
