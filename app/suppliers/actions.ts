'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(path: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath('/suppliers')
  revalidatePath(path.split('#')[0])
  redirect(path)
}

async function signedIn(next: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return { supabase, uid: data.user.id }
}

export async function submitSupplier(form: FormData) {
  const { supabase } = await signedIn('/suppliers')
  const url = str(form, 'url')
  if (url && !/^https:\/\/\S+$/.test(url)) await done('/suppliers#gui', 'err', 'Website phải bắt đầu bằng https://')
  const { data, error } = await supabase.from('suppliers').insert({
    name: str(form, 'name').slice(0, 120),
    url: url || null,
    city: str(form, 'city').slice(0, 60) || null,
    province: /^[a-z-]{2,40}$/.test(str(form, 'province')) ? str(form, 'province') : null,
    ships_nationwide: form.get('ships_nationwide') === 'on',
    description: str(form, 'description').slice(0, 1000) || null,
  }).select('id').single()
  if (error) await done('/suppliers#gui', 'err', error.code === '23505' ? 'Website này đã có trong danh bạ.' : error.message)
  await done(`/suppliers/${data!.id}`, 'ok', 'Đã gửi cửa hàng. Điều hành viên sẽ duyệt trước khi hiện công khai.')
}

export async function addSupplierIngredient(form: FormData) {
  const id = Number(str(form, 'supplier_id'))
  const { supabase } = await signedIn(`/suppliers/${id}`)
  const ing = str(form, 'ingredient_id')
  const { error } = await supabase.from('supplier_ingredients').insert({ supplier_id: id, ingredient_id: ing })
  await done(`/suppliers/${id}#nguyen-lieu`, error ? 'err' : 'ok',
    error ? (error.code === '23505' ? 'Nguyên liệu này đã có trong danh sách.' : error.code === '23503' ? 'Không tìm thấy nguyên liệu.' : error.message) : 'Đã thêm nguyên liệu.')
}

export async function removeSupplierIngredient(form: FormData) {
  const id = Number(str(form, 'supplier_id'))
  const { supabase } = await signedIn(`/suppliers/${id}`)
  const { data, error } = await supabase.from('supplier_ingredients').delete().eq('supplier_id', id).eq('ingredient_id', str(form, 'ingredient_id')).select('ingredient_id')
  await done(`/suppliers/${id}#nguyen-lieu`, error || !data?.length ? 'err' : 'ok', error ? error.message : data?.length ? 'Đã gỡ nguyên liệu.' : 'Bạn chỉ gỡ được dòng mình đã thêm.')
}

export async function saveSupplierReview(form: FormData) {
  const id = Number(str(form, 'supplier_id'))
  const { supabase } = await signedIn(`/suppliers/${id}`)
  const stars = Number(str(form, 'stars'))
  if (!(stars >= 1 && stars <= 5)) await done(`/suppliers/${id}#danh-gia`, 'err', 'Chọn từ 1 đến 5 sao.')
  const { error } = await supabase.from('supplier_reviews').upsert(
    { supplier_id: id, stars, body: str(form, 'body').slice(0, 1000) || null },
    { onConflict: 'supplier_id,user_id' },
  )
  await done(`/suppliers/${id}#danh-gia`, error ? 'err' : 'ok', error ? error.message : 'Đã lưu đánh giá.')
}

export async function deleteSupplierReview(form: FormData) {
  const id = Number(str(form, 'supplier_id'))
  const { supabase, uid } = await signedIn(`/suppliers/${id}`)
  const { error } = await supabase.from('supplier_reviews').delete().eq('supplier_id', id).eq('user_id', uid)
  await done(`/suppliers/${id}#danh-gia`, error ? 'err' : 'ok', error ? error.message : 'Đã xoá đánh giá.')
}

export async function hideSupplierReview(form: FormData) {
  const id = Number(str(form, 'supplier_id'))
  const { supabase } = await signedIn(`/suppliers/${id}`)
  const { error } = await supabase.from('supplier_reviews').update({ status: str(form, 'status') === 'visible' ? 'visible' : 'hidden' })
    .eq('supplier_id', id).eq('user_id', str(form, 'user_id'))
  await done(`/suppliers/${id}#danh-gia`, error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật đánh giá.')
}

export async function moderateSupplier(form: FormData) {
  const id = Number(str(form, 'id'))
  const { supabase } = await signedIn('/admin/suppliers')
  const { error } = await supabase.rpc('moderate_supplier', { p_id: id, p_status: str(form, 'status'), p_note: str(form, 'note').slice(0, 1000) || null })
  const back = str(form, 'back') === 'detail' ? `/suppliers/${id}` : '/admin/suppliers'
  await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật cửa hàng.')
}

export async function saveSupplierPrice(form: FormData) {
  const id = Number(str(form, 'supplier_id'))
  const back = str(form, 'back') === 'ingredient' ? `/ingredients/${str(form, 'ingredient_id')}#noi-mua` : `/suppliers/${id}#nguyen-lieu`
  const { supabase } = await signedIn(back)
  const price = Math.round(Number(str(form, 'price_vnd').replace(/[.\s]/g, '').replace(',', '.')))
  const pack = Number(str(form, 'pack_g').replace(',', '.'))
  if (!(price >= 1000 && price <= 100_000_000)) await done(back, 'err', 'Giá gói từ 1.000 đ đến 100 triệu đ.')
  if (!(pack > 0 && pack <= 100_000)) await done(back, 'err', 'Khối lượng gói từ 0 đến 100.000 g.')
  const { error } = await supabase.from('supplier_prices').upsert(
    { supplier_id: id, ingredient_id: str(form, 'ingredient_id'), price_vnd: price, pack_g: pack, note: str(form, 'note').slice(0, 200) || null },
    { onConflict: 'supplier_id,ingredient_id,user_id' },
  )
  revalidatePath(`/ingredients/${str(form, 'ingredient_id')}`)
  await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã lưu báo giá. Cảm ơn bạn!')
}

export async function deleteSupplierPrice(form: FormData) {
  const id = Number(str(form, 'supplier_id'))
  const { supabase, uid } = await signedIn(`/suppliers/${id}`)
  const { error } = await supabase.from('supplier_prices').delete().eq('supplier_id', id).eq('ingredient_id', str(form, 'ingredient_id')).eq('user_id', uid)
  await done(`/suppliers/${id}#nguyen-lieu`, error ? 'err' : 'ok', error ? error.message : 'Đã xoá báo giá của bạn.')
}

export async function hideSupplierPrice(form: FormData) {
  const id = Number(str(form, 'supplier_id'))
  const { supabase } = await signedIn(`/suppliers/${id}`)
  const { error } = await supabase.from('supplier_prices').update({ status: str(form, 'status') === 'visible' ? 'visible' : 'hidden' })
    .eq('supplier_id', id).eq('ingredient_id', str(form, 'ingredient_id')).eq('user_id', str(form, 'user_id'))
  await done(`/suppliers/${id}#nguyen-lieu`, error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật báo giá.')
}
