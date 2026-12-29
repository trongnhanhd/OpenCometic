'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { SAMPLE_CODES, type Texture } from '@/lib/stability'
import { insertPlan } from '@/lib/stability-db'
import { cleanRow, isBlank, pantryChanges, sourceChanges, type SavedSource, type SrcRow } from '@/lib/make-sources'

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

const ING = /^ing_[a-z0-9_]{1,100}$/

/**
 * Ghi nơi lấy, số lô, hạn dùng của từng nguyên liệu trong mẻ. Chỉ thêm, sửa, xoá những dòng thật sự đổi.
 * Món chọn "Trong tủ" mà tủ chưa có thì thêm vào tủ; có tick "Nhớ vào tủ" thì điền số lô, hạn dùng tủ còn trống.
 */
export async function saveMakeSources(form: FormData) {
  const makeId = Number(str(form, 'make_id'))
  const back = `/my/batches/${makeId}#nguon-nguyen-lieu`
  const supabase = await auth(back)
  if (!Number.isInteger(makeId) || makeId <= 0) redirect('/my/batches')
  const ids = [...new Set(form.getAll('ing').map(String).filter((x) => ING.test(x) && form.has(`place_${x}`)))].slice(0, 80)
  const rows: Record<string, SrcRow> = Object.fromEntries(ids.map((id) => [id, cleanRow({
    place: str(form, `place_${id}`), other: str(form, `other_${id}`), lot: str(form, `lot_${id}`), expires: str(form, `exp_${id}`), note: str(form, `note_${id}`),
  })]))
  const [saved, pantry] = ids.length
    ? await Promise.all([
        supabase.from('make_ingredient_sources').select('ingredient_id, source_id, supplier_id, lot_note').eq('make_id', makeId).in('ingredient_id', ids),
        supabase.from('my_pantry').select('ingredient_id, expires_on, note').in('ingredient_id', ids),
      ])
    : [{ data: [], error: null }, { data: [], error: null }]
  if (saved.error || pantry.error) {
    await setFlash('err', `Chưa lưu được nguồn nguyên liệu: ${(saved.error ?? pantry.error)!.message}`)
    redirect(back)
  }
  const { insert, update, remove } = sourceChanges((saved.data ?? []) as SavedSource[], rows)
  const table = () => supabase.from('make_ingredient_sources')
  const results = await Promise.all([
    ...(insert.length ? [table().insert(insert.map((r) => ({ ...r, make_id: makeId })))] : []),
    ...update.map(({ ingredient_id, ...r }) => table().update(r).eq('make_id', makeId).eq('ingredient_id', ingredient_id)),
    ...(remove.length ? [table().delete().eq('make_id', makeId).in('ingredient_id', remove)] : []),
  ])
  const error = results.find((r) => r.error)?.error
  if (error) {
    await setFlash('err', `Chưa lưu hết được nguồn nguyên liệu: ${error.message}. Xem lại bảng rồi bấm lưu lần nữa.`)
  } else {
    const tu = pantryChanges((pantry.data ?? []) as { ingredient_id: string; expires_on: string | null; note: string | null }[], rows, form.get('remember') === 'on')
    const kept = await Promise.all([
      ...(tu.insert.length ? [supabase.from('my_pantry').insert(tu.insert)] : []),
      ...tu.update.map(({ ingredient_id, ...r }) => supabase.from('my_pantry').update(r).eq('ingredient_id', ingredient_id)),
    ])
    const n = Object.values(rows).filter((r) => !isBlank(r)).length
    await setFlash('ok', [
      `Đã ghi nguồn cho ${n} nguyên liệu của mẻ.`,
      kept.some((r) => r.error) ? 'Tủ nguyên liệu chưa cập nhật được.' : tu.insert.length + tu.update.length > 0 ? `Đã cập nhật ${tu.insert.length + tu.update.length} món trong tủ.` : '',
    ].filter(Boolean).join(' '))
    revalidatePath('/my/pantry')
  }
  revalidatePath(`/my/batches/${makeId}`)
  revalidatePath('/my/sources')
  redirect(back)
}
