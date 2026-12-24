'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { AGE_GROUP, AVOID, CLIMATE_ZONE, CONCERN, PREFERENCE, PREFERENCE_AVOID, SUN_EXPOSURE } from '@/lib/labels'
import { SLOT, SYMPTOM } from '@/lib/routine'
import { ACTIVES } from '@/lib/skin-research'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const one = (f: FormData, k: string, allowed: Record<string, string>) => {
  const v = str(f, k)
  return v in allowed ? v : null
}
const pick = (f: FormData, k: string, allowed: Record<string, unknown>) =>
  f.getAll(k).map(String).filter((v) => v in allowed)

function fields(form: FormData) {
  const avoid = pick(form, 'avoid', AVOID)
  // Ba ưu tiên cũ đi theo ô chất cần tránh, vì điểm công thức và kế hoạch hoạt chất vẫn đọc ưu tiên
  const implied = Object.keys(PREFERENCE_AVOID).filter((k) => avoid.includes(PREFERENCE_AVOID[k]))
  return {
    name: str(form, 'name'),
    skin_type: str(form, 'skin_type'),
    sensitivity: str(form, 'sensitivity') || 'low',
    concerns: pick(form, 'concerns', CONCERN),
    preferences: [...pick(form, 'preferences', PREFERENCE).filter((k) => !PREFERENCE_AVOID[k]), ...implied],
    avoid_ingredients: avoid,
    allergies: str(form, 'allergies') || null,
    current_products: str(form, 'current_products') || null,
    climate: str(form, 'climate') || null,
    pregnant_or_nursing: form.get('pregnant_or_nursing') === 'on',
    age_group: one(form, 'age_group', AGE_GROUP),
    climate_zone: one(form, 'climate_zone', CLIMATE_ZONE),
    sun_exposure: one(form, 'sun_exposure', SUN_EXPOSURE),
    notes: str(form, 'notes') || null,
  }
}

async function done(error: { message: string } | null, ok: string, anchor = '') {
  await setFlash(error ? 'err' : 'ok', error ? error.message : ok)
  revalidatePath('/my/skin')
  redirect(`/my/skin${anchor}`)
}

export async function createSkinProfile(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('skin_profiles')
    .insert({ ...fields(form), is_default: form.get('is_default') === 'on' })
  await done(error, 'Đã lưu hồ sơ da.')
}

export async function updateSkinProfile(form: FormData) {
  const supabase = await createClient()
  const id = str(form, 'id')
  const { error } = await supabase.from('skin_profiles').update(fields(form)).eq('id', id)
  await done(error, 'Đã cập nhật hồ sơ da.', `#hs-${id}`)
}

export async function setDefaultSkinProfile(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.from('skin_profiles').update({ is_default: true }).eq('id', str(form, 'id'))
  await done(error, 'Đã đặt làm hồ sơ mặc định.')
}

export async function deleteSkinProfile(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.from('skin_profiles').delete().eq('id', str(form, 'id'))
  await done(error, 'Đã xoá hồ sơ da.')
}

// --- Lịch dùng hoạt chất ---

const today = () => new Date().toISOString().slice(0, 10)
const dateOf = (form: FormData, k: string) => {
  const v = str(form, k)
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : today()
}
const num = (form: FormData, k: string) => {
  const v = Number(str(form, k).replace(',', '.'))
  return Number.isFinite(v) && v > 0 && v <= 100 ? v : null
}

export async function addRoutineItem(form: FormData) {
  const supabase = await createClient()
  const profile_id = str(form, 'profile_id')
  const ingredient_id = str(form, 'ingredient_id') || null
  const label = (str(form, 'label') || (ingredient_id ? ACTIVES[ingredient_id]?.name ?? '' : '')).slice(0, 80)
  if (!label) return done({ message: 'Hãy ghi tên hoạt chất hoặc sản phẩm.' }, '', `#lich-${profile_id}`)
  const slotRaw = str(form, 'slot')
  const times = Math.min(14, Math.max(1, Number(str(form, 'times_per_week')) || 7))
  const { error } = await supabase.from('skin_routine_items').insert({
    profile_id,
    ingredient_id,
    label,
    pct: num(form, 'pct'),
    slot: slotRaw in SLOT ? slotRaw : 'evening',
    times_per_week: times,
    started_on: dateOf(form, 'started_on'),
    note: str(form, 'note') || null,
  })
  await done(error, 'Đã thêm vào lịch dùng.', `#lich-${profile_id}`)
}

export async function stopRoutineItem(form: FormData) {
  const supabase = await createClient()
  const profile_id = str(form, 'profile_id')
  const { error } = await supabase.from('skin_routine_items').update({ stopped_on: today() }).eq('id', str(form, 'id'))
  await done(error, 'Đã đánh dấu dừng dùng hôm nay.', `#lich-${profile_id}`)
}

export async function resumeRoutineItem(form: FormData) {
  const supabase = await createClient()
  const profile_id = str(form, 'profile_id')
  const { error } = await supabase
    .from('skin_routine_items')
    .update({ stopped_on: null, started_on: today() })
    .eq('id', str(form, 'id'))
  await done(error, 'Đã dùng lại từ hôm nay.', `#lich-${profile_id}`)
}

export async function deleteRoutineItem(form: FormData) {
  const supabase = await createClient()
  const profile_id = str(form, 'profile_id')
  const { error } = await supabase.from('skin_routine_items').delete().eq('id', str(form, 'id'))
  await done(error, 'Đã xoá khỏi lịch.', `#lich-${profile_id}`)
}

// --- Nhật ký theo dõi ---

export async function logCheckIn(form: FormData) {
  const supabase = await createClient()
  const profile_id = str(form, 'profile_id')
  const logged_on = dateOf(form, 'logged_on')
  const rating = Math.min(5, Math.max(1, Number(str(form, 'rating')) || 3))
  const symptoms = pick(form, 'symptoms', SYMPTOM)
  const note = str(form, 'note') || null
  const { error } = await supabase.from('skin_check_ins').insert({ profile_id, logged_on, rating, symptoms, note })
  // Mỗi ngày một dòng: ghi lại cùng ngày thì cập nhật dòng cũ
  if (error?.code === '23505') {
    const { error: e2 } = await supabase
      .from('skin_check_ins')
      .update({ rating, symptoms, note })
      .eq('profile_id', profile_id)
      .eq('logged_on', logged_on)
    return done(e2, 'Đã cập nhật nhật ký hôm đó.', `#nhat-ky-${profile_id}`)
  }
  await done(error, 'Đã ghi nhật ký da.', `#nhat-ky-${profile_id}`)
}

export async function deleteCheckIn(form: FormData) {
  const supabase = await createClient()
  const profile_id = str(form, 'profile_id')
  const { error } = await supabase.from('skin_check_ins').delete().eq('id', str(form, 'id'))
  await done(error, 'Đã xoá dòng nhật ký.', `#nhat-ky-${profile_id}`)
}
