'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { DIFFICULTY, formatVnd } from '@/lib/labels'
import { getViewer } from '@/lib/supabase/server'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(kind: 'ok' | 'err', message: string, hash = ''): Promise<never> {
  await setFlash(kind, message)
  revalidatePath('/', 'layout')
  redirect(`/admin/dat-lam${hash}`)
}
async function admin() {
  const { supabase, isAdmin } = await getViewer()
  return isAdmin ? supabase : done('err', 'Chỉ quản trị viên dùng được trang này.')
}

/** Mở hoặc tắt nhận đơn: nút Đặt làm trên cả web hiện hoặc ẩn theo */
export async function setMadeOpen(form: FormData) {
  const db = await admin()
  const open = str(form, 'open') === '1'
  const { data, error } = await db.from('made_settings').update({ open }).eq('id', true).select('id')
  updateTag('market-open')
  return done(error || !data?.length ? 'err' : 'ok', error?.message ?? (open ? 'Đã mở nhận đơn đặt làm. Nút Đặt làm hiện trên mọi công thức.' : 'Đã tắt nhận đơn. Đơn đã đặt vẫn xử lý bình thường.'))
}

export async function saveMadePrices(form: FormData) {
  const db = await admin()
  for (const difficulty of Object.keys(DIFFICULTY)) {
    const { data, error } = await db.from('made_prices').update({ base_vnd: Number(str(form, `base:${difficulty}`)), step_vnd: Number(str(form, `step:${difficulty}`)) }).eq('difficulty', difficulty).select('difficulty')
    if (error || !data?.length) return done('err', `Chưa lưu giá mức ${DIFFICULTY[difficulty]}: ${error?.message ?? 'không ghi được'}.`)
  }
  return done('ok', 'Đã lưu giá. Đơn đặt từ bây giờ tính theo giá mới.')
}

export async function saveMadeSettings(form: FormData) {
  const db = await admin()
  const { data, error } = await db.from('made_settings').update({
    lead_days: Number(str(form, 'lead_days')), max_gram: Number(str(form, 'max_gram')), allow_cod: form.get('allow_cod') === 'on', producer: str(form, 'producer') || null,
  }).eq('id', true).select('id')
  return done(error || !data?.length ? 'err' : 'ok', error?.message ?? 'Đã lưu cài đặt.', '#cai-dat')
}

/** Giá riêng của một công thức; tích "Không nhận làm" thì bỏ qua giá */
export async function saveRecipePrice(form: FormData) {
  const db = await admin()
  const here = '#gia-rieng'
  const { data: r } = await db.from('recipes').select('id, title_vi').eq('status', 'published').eq('title_vi', str(form, 'recipe')).order('created_at').limit(1).maybeSingle()
  if (!r) return done('err', 'Hãy chọn một công thức đã đăng trong danh sách gợi ý.', here)
  const off = form.get('off') === 'on'
  const base = Number(str(form, 'base')) || null
  const step = str(form, 'step') === '' ? null : Number(str(form, 'step'))
  if (!off && (base == null || step == null)) return done('err', 'Hãy nhập cả hai giá, hoặc tích “Không nhận làm”.', here)
  const { error } = await db.from('made_recipe_prices').upsert({ recipe_id: r.id, off, base_vnd: base, step_vnd: step })
  return done(error ? 'err' : 'ok', error?.message ?? (off ? `Không nhận làm “${r.title_vi}” nữa.` : `Đã đặt giá riêng cho “${r.title_vi}”: từ ${formatVnd(base)}.`), here)
}

export async function dropRecipePrice(form: FormData) {
  const db = await admin()
  const { error } = await db.from('made_recipe_prices').delete().eq('recipe_id', str(form, 'id'))
  return done(error ? 'err' : 'ok', error?.message ?? 'Đã bỏ giá riêng, công thức dùng lại giá theo độ khó.', '#gia-rieng')
}
