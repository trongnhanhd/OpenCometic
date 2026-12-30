'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cleanZalo } from '@/lib/campaign'
import { setFlash } from '@/lib/flash'
import { refreshTag } from '@/lib/shared-cache'
import { getViewer } from '@/lib/supabase/server'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
async function done(kind: 'ok' | 'err', message: string, at = ''): Promise<never> {
  await setFlash(kind, message)
  revalidatePath('/admin/chien-dich')
  redirect(`/admin/chien-dich${at}`)
}
async function admin() {
  const { supabase, isAdmin } = await getViewer()
  return isAdmin ? supabase : done('err', 'Chỉ quản trị viên dùng được trang này.')
}

/** Zalo nhận tư vấn và mã Pixel TikTok; để trống thì trang nhận công thức bỏ phần đó đi */
export async function saveCampaignSettings(form: FormData) {
  const db = await admin()
  const rawZalo = str(form, 'zalo'), pixel = str(form, 'pixel').toUpperCase()
  const zalo = rawZalo ? cleanZalo(rawZalo) : null
  if (rawZalo && !zalo) return done('err', 'Zalo chưa đúng: dán số điện thoại Zalo hoặc liên kết zalo.me của Zalo OA.')
  if (pixel && !/^[A-Z0-9]{10,40}$/.test(pixel)) return done('err', 'Mã Pixel chưa đúng: chỉ gồm chữ và số, ví dụ C4K8M2Q9X7T1B3N5R6V0.')
  const { data, error } = await db.from('campaign_settings').update({ zalo, tiktok_pixel: pixel || null }).eq('id', true).select('id')
  refreshTag('campaign')
  return done(error || !data?.length ? 'err' : 'ok', error?.message ?? (data?.length ? 'Đã lưu. Trang nhận công thức dùng ngay từ bây giờ.' : 'Chưa lưu được cài đặt.'))
}

export async function saveLeadStatus(form: FormData) {
  const db = await admin()
  const { data, error } = await db.from('campaign_leads').update({ status: str(form, 'status'), note: str(form, 'note').slice(0, 500) || null }).eq('id', str(form, 'id')).select('id')
  return done(error || !data?.length ? 'err' : 'ok', error?.message ?? (data?.length ? 'Đã lưu ghi chú.' : 'Không tìm thấy dòng này.'), '#khach')
}

/** Khách yêu cầu xoá thông tin mà chưa có tài khoản */
export async function deleteLead(form: FormData) {
  const db = await admin()
  const { data, error } = await db.from('campaign_leads').delete().eq('id', str(form, 'id')).select('id')
  return done(error || !data?.length ? 'err' : 'ok', error?.message ?? (data?.length ? 'Đã xoá.' : 'Không tìm thấy dòng này.'), '#khach')
}
