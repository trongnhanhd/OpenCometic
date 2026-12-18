'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const idOf = (f: FormData, k: string) => (/^\d{1,18}$/.test(str(f, k)) ? str(f, k) : '0')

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

/** Chuẩn hoá giá do người dùng gõ: "85.000", "85 000", "85000" */
const parseVnd = (v: string) => Math.round(Number(v.replace(/[.\s]/g, '').replace(',', '.')))
const parseGram = (v: string) => Number(v.replace(/\s/g, '').replace(',', '.'))

export async function submitClaim(form: FormData) {
  const id = idOf(form, 'supplier_id')
  const back = `/suppliers/lien-ket?ch=${id}`
  const { supabase } = await signedIn(back)
  const { error } = await supabase.from('supplier_claims').insert({
    supplier_id: Number(id),
    proof: str(form, 'proof').slice(0, 1000),
    contact: str(form, 'contact').slice(0, 120),
  })
  if (error) await done(back, 'err', error.code === '23505' ? 'Bạn đã có một yêu cầu đang chờ cho cửa hàng này.' : error.code === '23514' ? 'Hãy ghi rõ cách xác minh (ít nhất 10 ký tự) và cách liên hệ.' : error.message)
  await done('/suppliers/lien-ket#yeu-cau', 'ok', 'Đã gửi yêu cầu. Hãy đặt mã xác minh lên website hoặc trang bán hàng, ban quản trị sẽ kiểm tra.')
}

export async function withdrawClaim(form: FormData) {
  const { supabase } = await signedIn('/suppliers/lien-ket')
  const { error } = await supabase.rpc('withdraw_supplier_claim', { p_id: Number(idOf(form, 'id')) })
  await done('/suppliers/lien-ket#yeu-cau', error ? 'err' : 'ok', error ? error.message : 'Đã rút yêu cầu.')
}

export async function reviewClaim(form: FormData) {
  const { supabase } = await signedIn('/admin/suppliers')
  const { error } = await supabase.rpc('review_supplier_claim', {
    p_id: Number(idOf(form, 'id')),
    p_approve: str(form, 'decision') === 'approve',
    p_note: str(form, 'note').slice(0, 1000) || null,
  })
  await done('/admin/suppliers#lien-ket', error ? 'err' : 'ok', error ? error.message : 'Đã xử lý yêu cầu liên kết.')
}

export async function unlinkPartner(form: FormData) {
  const id = idOf(form, 'supplier_id')
  const { supabase } = await signedIn(`/suppliers/${id}`)
  const { error } = await supabase.rpc('unlink_supplier_partner', { p_supplier: Number(id), p_note: str(form, 'note').slice(0, 1000) || null })
  await done(`/suppliers/${id}`, error ? 'err' : 'ok', error ? error.message : 'Đã gỡ liên kết. Cửa hàng trở về danh bạ thường.')
}

export async function updatePartnerProfile(form: FormData) {
  const id = idOf(form, 'supplier_id')
  const back = `/suppliers/${id}/quan-ly#thong-tin`
  const { supabase } = await signedIn(back)
  const province = str(form, 'province')
  const { error } = await supabase.rpc('update_partner_supplier', {
    p_id: Number(id),
    p_name: str(form, 'name').slice(0, 120),
    p_city: str(form, 'city').slice(0, 60) || null,
    p_province: /^[a-z-]{2,40}$/.test(province) ? province : null,
    p_ships_nationwide: form.get('ships_nationwide') === 'on',
    p_description: str(form, 'description').slice(0, 1000) || null,
    p_contact: str(form, 'contact').slice(0, 120) || null,
    p_offers_coa: form.get('offers_coa') === 'on',
  })
  await done(back, error ? 'err' : 'ok', error ? (error.code === '23514' ? 'Tên 2–120 ký tự, liên hệ 3–120 ký tự.' : error.message) : 'Đã lưu thông tin cửa hàng.')
}

export async function saveListing(form: FormData) {
  const id = idOf(form, 'supplier_id')
  const back = `/suppliers/${id}/quan-ly#bang-gia`
  const { supabase } = await signedIn(back)
  const price = parseVnd(str(form, 'price_vnd'))
  const pack = parseGram(str(form, 'pack_g'))
  if (!(price >= 1000 && price <= 100_000_000)) await done(back, 'err', 'Giá gói từ 1.000 đ đến 100 triệu đ.')
  if (!(pack > 0 && pack <= 100_000)) await done(back, 'err', 'Khối lượng gói từ 0 đến 100.000 g.')
  const url = str(form, 'product_url')
  if (url && !/^https:\/\/\S+$/.test(url)) await done(back, 'err', 'Link sản phẩm phải bắt đầu bằng https://')
  const fields = {
    title: str(form, 'title').slice(0, 160) || null,
    pack_g: pack,
    price_vnd: price,
    product_url: url || null,
    in_stock: form.get('in_stock') === 'on',
    note: str(form, 'note').slice(0, 200) || null,
  }
  const listingId = idOf(form, 'listing_id')
  const { error } = listingId !== '0'
    ? await supabase.from('supplier_listings').update(fields).eq('id', listingId).eq('supplier_id', id)
    : await supabase.from('supplier_listings').insert({ supplier_id: Number(id), ingredient_id: str(form, 'ingredient_id'), ...fields })
  revalidatePath(`/suppliers/${id}`)
  if (!error && str(form, 'ingredient_id')) revalidatePath(`/ingredients/${str(form, 'ingredient_id')}`)
  await done(back, error ? 'err' : 'ok', error
    ? (error.code === '23505' ? 'Đã có dòng giá cho nguyên liệu và khối lượng gói này, hãy sửa dòng đó.' : error.code === '23503' ? 'Không tìm thấy nguyên liệu.' : error.message)
    : 'Đã lưu giá niêm yết.')
}

export async function deleteListing(form: FormData) {
  const id = idOf(form, 'supplier_id')
  const back = `/suppliers/${id}/quan-ly#bang-gia`
  const { supabase } = await signedIn(back)
  const { error } = await supabase.from('supplier_listings').delete().eq('id', idOf(form, 'listing_id')).eq('supplier_id', id)
  revalidatePath(`/suppliers/${id}`)
  await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã xoá dòng giá.')
}

export async function hideListing(form: FormData) {
  const id = idOf(form, 'supplier_id')
  const { supabase } = await signedIn(`/suppliers/${id}`)
  const { error } = await supabase.from('supplier_listings').update({ status: str(form, 'status') === 'visible' ? 'visible' : 'hidden' })
    .eq('id', idOf(form, 'listing_id')).eq('supplier_id', id)
  await done(`/suppliers/${id}#bang-gia`, error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật giá niêm yết.')
}
