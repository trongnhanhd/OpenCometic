'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { MAX_NAMES, splitNames } from '@/lib/ingredient-names'

const ID = /^ing_[a-z0-9_]{1,100}$/

export type PantryNamesResult = { ok: boolean; text: string }

/** Ghi các tên trong biểu mẫu vào tủ. Tên chưa có trong thư viện thành nguyên liệu tự nhập. */
async function savePantryNames(supabase: Awaited<ReturnType<typeof createClient>>, form: FormData): Promise<PantryNamesResult> {
  const fail = (text: string) => ({ ok: false, text })
  // Có JavaScript: ô nhập đã khớp sẵn tên với thư viện (names_id) và chỉ gửi tên chưa khớp (names_new)
  const matched = form.has('names_new') ? [...new Set(form.getAll('names_id').map(String).filter((x) => ID.test(x)))] : []
  const names = splitNames(String(form.has('names_new') ? form.get('names_new') : form.get('names') ?? '')).map((e) => e.name)
  if (!names.length && !matched.length) return fail('Hãy gõ ít nhất một tên nguyên liệu (từ 2 ký tự).')
  if (names.length + matched.length > MAX_NAMES) return fail(`Mỗi lần thêm tối đa ${MAX_NAMES} tên.`)
  const { data: resolved, error: e0 } = names.length ? await supabase.rpc('resolve_ingredient_names', { p_names: names }) : { data: [], error: null }
  if (e0) return fail(e0.message)
  const rows = [
    ...matched.map((id) => ({ name: id, ingredient_id: id, created: false })),
    ...((resolved ?? []) as { name: string; ingredient_id: string; created: boolean }[]),
  ]
  const { data: cur } = await supabase.from('my_pantry').select('ingredient_id')
  const have = new Set(((cur ?? []) as { ingredient_id: string }[]).map((r) => r.ingredient_id))
  const add = [...new Set(rows.map((r) => r.ingredient_id))].filter((id) => !have.has(id))
  const { error } = add.length ? await supabase.from('my_pantry').insert(add.map((ingredient_id) => ({ ingredient_id }))) : { error: null }
  if (error) return fail(error.message)
  const custom = rows.filter((r) => r.ingredient_id.startsWith('ing_u_') && r.name !== r.ingredient_id).map((r) => r.name)
  const skipped = rows.length - add.length
  return { ok: true, text: [
    `Đã thêm ${add.length} nguyên liệu vào tủ.`,
    skipped > 0 ? `${skipped} tên đã có sẵn trong tủ.` : '',
    custom.length ? `Chưa có trong thư viện (lưu là nguyên liệu tự nhập, chưa dùng để gợi ý công thức): ${custom.join(', ')}.` : '',
  ].filter(Boolean).join(' ') }
}

/** Trang tủ: thêm theo tên gõ tay, nhiều tên một lúc */
export async function addPantryNames(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/pantry')
  const r = await savePantryNames(supabase, form)
  await setFlash(r.ok ? 'ok' : 'err', r.text)
  revalidatePath('/my/pantry')
  redirect('/my/pantry#them-theo-ten')
}

/** Trang thư viện: thêm nguyên liệu thư viện còn thiếu, báo kết quả tại chỗ để không mất chỗ đang xem */
export async function addMissingToPantry(_prev: PantryNamesResult | null, form: FormData): Promise<PantryNamesResult> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return { ok: false, text: 'Bạn cần đăng nhập lại.' }
  const r = await savePantryNames(supabase, form)
  if (r.ok) {
    revalidatePath('/my/pantry')
    revalidatePath('/ingredients')
  }
  return r
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim().replace(',', '.')
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : NaN
}

export async function updatePantryItem(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/pantry')
  const id = String(form.get('ingredient_id') ?? '')
  if (!ID.test(id)) redirect('/my/pantry')
  const amount = num(form.get('amount_g'))
  const opened = String(form.get('opened_on') ?? '').trim()
  const expires = String(form.get('expires_on') ?? '').trim()
  const note = String(form.get('note') ?? '').trim().slice(0, 200)
  if (amount != null && (Number.isNaN(amount) || amount < 0 || amount > 100000)) {
    await setFlash('err', 'Lượng còn lại phải từ 0 đến 100.000 g.')
    redirect('/my/pantry#chi-tiet')
  }
  if ((opened && !DAY.test(opened)) || (expires && !DAY.test(expires))) {
    await setFlash('err', 'Ngày không hợp lệ.')
    redirect('/my/pantry#chi-tiet')
  }
  const { error } = await supabase
    .from('my_pantry')
    .update({ amount_g: amount, opened_on: opened || null, expires_on: expires || null, note: note || null })
    .eq('ingredient_id', id)
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật nguyên liệu trong tủ.')
  revalidatePath('/my/pantry')
  redirect('/my/pantry#chi-tiet')
}

/** Trang quay lại sau khi thêm từ thư viện: chỉ nhận đường dẫn nội bộ. */
function backTo(form: FormData, fallback: string) {
  const b = String(form.get('back') ?? '')
  return /^\/(?!\/)[^\s\\]*$/.test(b) && b.length <= 500 ? b : fallback
}

/** Thêm hoặc bỏ một nguyên liệu, trả kết quả tại chỗ thay vì chuyển trang (nút "+ Tủ" ở thư viện) */
export async function setPantryItem(id: string, add: boolean): Promise<{ error: string }> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return { error: 'Bạn cần đăng nhập lại.' }
  if (typeof id !== 'string' || !ID.test(id)) return { error: 'Nguyên liệu không hợp lệ.' }
  const { error } = add
    ? await supabase.from('my_pantry').insert({ ingredient_id: id })
    : await supabase.from('my_pantry').delete().eq('ingredient_id', id)
  if (error && error.code !== '23505') return { error: 'Không lưu được, hãy thử lại.' } // 23505: đã có trong tủ
  revalidatePath('/my/pantry')
  return { error: '' }
}

/** Thêm hoặc bỏ một nguyên liệu khỏi tủ ngay từ trang tủ hoặc trang chi tiết nguyên liệu. */
export async function togglePantryItem(form: FormData) {
  const supabase = await createClient()
  const id = String(form.get('ingredient_id') ?? '')
  const back = backTo(form, '/ingredients')
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(back)}`)
  if (!ID.test(id)) redirect(back)
  const add = form.get('op') !== 'remove'
  const { data: ing } = await supabase.from('ingredients').select('name_vi').eq('id', id).maybeSingle()
  const name = (ing as { name_vi: string } | null)?.name_vi ?? id
  let { error } = add
    ? await supabase.from('my_pantry').insert({ ingredient_id: id })
    : await supabase.from('my_pantry').delete().eq('ingredient_id', id)
  if (error?.code === '23505') error = null // đã có trong tủ
  await setFlash(error ? 'err' : 'ok', error ? `Không lưu được: ${error.message}` : add ? `Đã thêm ${name} vào tủ nguyên liệu.` : `Đã bỏ ${name} khỏi tủ nguyên liệu.`)
  revalidatePath('/my/pantry')
  revalidatePath(back.split(/[?#]/)[0])
  redirect(back)
}
