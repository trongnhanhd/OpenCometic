'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { AGE_GROUP, CLIMATE_ZONE, CONCERN, PREFERENCE, SUN_EXPOSURE } from '@/lib/labels'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const one = (f: FormData, k: string, allowed: Record<string, string>) => {
  const v = str(f, k)
  return v in allowed ? v : null
}
const pick = (f: FormData, k: string, allowed: Record<string, string>) =>
  f.getAll(k).map(String).filter((v) => v in allowed)

function fields(form: FormData) {
  return {
    name: str(form, 'name'),
    skin_type: str(form, 'skin_type'),
    sensitivity: str(form, 'sensitivity') || 'low',
    concerns: pick(form, 'concerns', CONCERN),
    preferences: pick(form, 'preferences', PREFERENCE),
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
