'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import type { Result } from '@/app/kits/shop-actions'
import { sendPendingEmails } from '@/lib/email'
import { createClient } from '@/lib/supabase/server'

export type JoinInput = { recipeId: string; maker: string | null; grams: number; quantity: number; recipient: string; phone: string; province: string; address: string; note: string }

/** Vào đợt đang gom, mở đợt mới, hoặc đổi phần của mình trong đợt */
export async function joinGroup(i: JoinInput): Promise<Result<string>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('join_made_group', {
    p_recipe_id: i.recipeId, p_maker: i.maker, p_gram: i.grams, p_quantity: i.quantity,
    p_recipient: i.recipient, p_phone: i.phone, p_province: i.province, p_address: i.address, p_note: i.note || null,
  })
  if (error) return { ok: false, error: error.message }
  revalidatePath('/dat-lam-chung')
  return { ok: true, data: data as string }
}

export async function leaveGroup(id: string): Promise<Result<null>> {
  const { error } = await (await createClient()).rpc('leave_made_group', { p_id: id })
  if (error) return { ok: false, error: error.message }
  revalidatePath('/dat-lam-chung')
  return { ok: true, data: null }
}

/** Đồng hồ vừa về 0: khoá đợt ngay thay vì chờ lượt chạy tự động. Khách chưa đăng nhập thì để lượt chạy tự động làm. */
export async function endGroups(): Promise<void> {
  const { error } = await (await createClient()).rpc('run_made_groups')
  if (!error) after(sendPendingEmails)
}
