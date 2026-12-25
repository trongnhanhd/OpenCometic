'use server'

import { after } from 'next/server'
import type { PlacedOrder, Result } from '@/app/kits/shop-actions'
import { sendPendingEmails } from '@/lib/email'
import type { KitOrder } from '@/lib/kit-orders'
import type { MadeSource } from '@/lib/made'
import { madeArgs } from '@/lib/made-load'
import { createClient } from '@/lib/supabase/server'

export type MadeOrderInput = {
  source: MadeSource
  grams: number
  quantity: number
  /** tổng tiền đang hiện; CSDL tính lại và báo nếu lệch */
  total: number
  recipient: string
  phone: string
  province: string
  address: string
  note: string
  payment: KitOrder['payment_method']
  /** nơi làm khách chọn; trống là OpenCosmetic */
  maker: string | null
}

export async function placeMadeOrder(i: MadeOrderInput): Promise<Result<PlacedOrder>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('create_made_order', {
    ...madeArgs(i.source), p_gram: i.grams, p_quantity: i.quantity, p_expected_total_vnd: i.total,
    p_recipient: i.recipient, p_phone: i.phone, p_province: i.province, p_address: i.address, p_note: i.note || null, p_payment_method: i.payment, p_maker: i.maker,
  })
  if (error) return { ok: false, error: error.message }
  after(sendPendingEmails)
  const { id, payment_code, payment_method, total_vnd, hold_until } = data as PlacedOrder
  return { ok: true, data: { id, payment_code, payment_method, total_vnd, hold_until } }
}
