'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { SAMPLE_CODES, type Texture } from '@/lib/stability'
import { insertPlan } from '@/lib/stability-db'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const num = (f: FormData, k: string, min: number, max: number) => {
  const v = str(f, k).replace(',', '.')
  const n = Number(v)
  return v && Number.isFinite(n) && n >= min && n <= max ? n : null
}
const isoDate = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null)

async function auth(back: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(back)}`)
  return supabase
}

/** Tạo bộ mẫu thử nhanh cho một mẻ: các lọ được chọn, cùng khối lượng ban đầu. */
export async function createPlan(form: FormData) {
  const makeId = Number(str(form, 'make_id'))
  const back = `/my/batches/${makeId}`
  const supabase = await auth(back)
  const codes = SAMPLE_CODES.filter((c) => form.get(`s_${c}`) === 'on')
  if (!codes.length) {
    await setFlash('err', 'Chọn ít nhất một lọ.')
    redirect(back)
  }
  const msg = await insertPlan(supabase, makeId, codes, num(form, 'weight', 0.1, 10000), isoDate(str(form, 'started_on')))
  await setFlash(msg ? 'err' : 'ok', msg ?? `Đã tạo bộ mẫu ${codes.join(', ')}. Dán nhãn mã lọ và đặt mỗi lọ vào đúng điều kiện.`)
  revalidatePath(back)
  redirect(`${back}#thu-nhanh`)
}

/** Ghi (hoặc ghi đè) một lần kiểm tra lọ ở một mốc ngày. */
export async function saveStabCheck(form: FormData) {
  const makeId = Number(str(form, 'make_id'))
  const back = `/my/batches/${makeId}`
  const supabase = await auth(back)
  const sampleId = Number(str(form, 'sample_id'))
  const day = Number(str(form, 'day'))
  if (!Number.isInteger(day) || day < 0 || day > 365) {
    await setFlash('err', 'Chọn mốc ngày từ 0 đến 365.')
    redirect(back)
  }
  const texture = (['same', 'thinner', 'thicker', 'grainy'] as Texture[]).find((t) => t === str(form, 'texture')) ?? 'same'
  const date = isoDate(str(form, 'checked_on'))
  const row = {
    separated: form.get('separated') === 'on',
    color_changed: form.get('color_changed') === 'on',
    smell_changed: form.get('smell_changed') === 'on',
    mold: form.get('mold') === 'on',
    texture,
    ph: num(form, 'ph', 0, 14),
    weight_g: num(form, 'weight_g', 0, 10000),
    note: str(form, 'note').slice(0, 500) || null,
    ...(date ? { checked_on: date } : {}),
  }
  const { data: existing } = await supabase.from('stability_checks').select('id').eq('sample_id', sampleId).eq('day', day).maybeSingle()
  const { error } = existing
    ? await supabase.from('stability_checks').update(row).eq('id', existing.id)
    : await supabase.from('stability_checks').insert({ ...row, sample_id: sampleId, day })
  await setFlash(error ? 'err' : 'ok', error ? `Không lưu được: ${error.message}` : `Đã ghi lọ ngày ${day}.`)
  revalidatePath(back)
  revalidatePath('/my/batches')
  redirect(`${back}#thu-nhanh`)
}

export async function deletePlan(form: FormData) {
  const makeId = Number(str(form, 'make_id'))
  const back = `/my/batches/${makeId}`
  const supabase = await auth(back)
  const { error } = await supabase.from('stability_plans').delete().eq('make_id', makeId)
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã xoá bộ mẫu thử nhanh.')
  revalidatePath(back)
  redirect(back)
}
