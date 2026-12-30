'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { MAKER_DESK, WORKSPACE_PATH, cleanPhone } from '@/lib/campaign'
import { sendPendingEmails } from '@/lib/email'
import { setFlash } from '@/lib/flash'
import { createClient } from '@/lib/supabase/server'
import { cleanMaker } from '@/lib/workspace'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const num = (f: FormData, k: string) => (str(f, k) ? Number(str(f, k)) : null)

/** Về đúng chỗ có dòng thông báo: trang có thể ngắn đi sau khi lưu, đứng nguyên chỗ cũ thì không thấy gì */
async function done(kind: 'ok' | 'err', message: string, to: string): Promise<never> {
  await setFlash(kind, message)
  revalidatePath(WORKSPACE_PATH)
  redirect(`${to}#thong-bao`)
}
/** Gọi hàm trong cơ sở dữ liệu, hàm tự kiểm quyền. Chỉ câu do hàm đó tự viết mới đưa cho người dùng xem. */
async function run(fn: string, args: Record<string, unknown>, ok: string, to: string): Promise<never> {
  const { error } = await (await createClient()).rpc(fn, args)
  if (error && error.code !== 'P0001') console.error(`${fn}: ${error.code} ${error.message}`)
  if (!error) after(sendPendingEmails)
  return done(error ? 'err' : 'ok', !error ? ok : error.code === 'P0001' ? `${error.message}.` : 'Chưa lưu được. Hãy thử lại sau ít phút.', to)
}

// ---- Khách
export async function sendOrder(form: FormData) {
  return run('send_formula_order', { p_note: str(form, 'note') }, 'Đã gửi yêu cầu. Có đề xuất thì bạn nhận được email.', WORKSPACE_PATH)
}
export async function acceptProposal(form: FormData) {
  const raw = str(form, 'phone'), phone = cleanPhone(raw)
  if (raw && !phone) return done('err', 'Số Zalo gồm 10 chữ số, ví dụ 0912 345 678.', WORKSPACE_PATH)
  return run('answer_proposal', { p_id: str(form, 'id'), p_accept: true, p_phone: phone }, 'Đã chọn. Hai bên thấy cách liên hệ của nhau từ bây giờ.', WORKSPACE_PATH)
}
export async function declineProposal(form: FormData) {
  return run('answer_proposal', { p_id: str(form, 'id'), p_accept: false }, 'Đã bỏ đề xuất này.', WORKSPACE_PATH)
}
export async function closeOrder(form: FormData) {
  return run('close_formula_order', { p_id: str(form, 'id') }, 'Đã đóng yêu cầu.', WORKSPACE_PATH)
}

// ---- Chuyên gia, xưởng
export async function saveMaker(form: FormData) {
  const input = cleanMaker(Object.fromEntries(['name', 'field', 'years', 'standard', 'intro', 'link', 'phone'].map((k) => [k, str(form, k)])))
  if (typeof input === 'string') return done('err', `${input}.`, MAKER_DESK)
  return run('save_maker_profile', { p: input }, 'Đã lưu hồ sơ.', MAKER_DESK)
}
export async function sendProposal(form: FormData) {
  return run('send_proposal', { p_order: str(form, 'order'), p_message: str(form, 'message'), p_price: num(form, 'price'), p_days: num(form, 'days') }, 'Đã gửi đề xuất. Khách trả lời thì bạn có thông báo.', MAKER_DESK)
}
export async function deliver(form: FormData) {
  return run('deliver_formula', { p_proposal: str(form, 'id'), p_recipe: str(form, 'recipe') }, 'Đã bàn giao công thức cho khách.', MAKER_DESK)
}
