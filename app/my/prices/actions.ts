'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { loadApproved } from '@/lib/approved-ingredients'
import { setFlash } from '@/lib/flash'
import { ingLabel, makeMatcher } from '@/lib/ingredient-names'
import { MAX_PRICE_ROWS, parseGrams, parseVnd } from '@/lib/price-import'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const ID = /^ing_[a-z0-9_]{1,100}$/

/** recipe: đang điền giá cho công thức nào thì lưu xong quay lại đúng công thức đó */
async function done(kind: 'ok' | 'err', msg: string, hash = '', recipe = ''): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath('/my/prices')
  redirect(`/my/prices${recipe && `?recipe=${encodeURIComponent(recipe)}`}${hash}`)
}

type In = { id: string | null; name: string; price_vnd: number; pack_g: number; supplier: string | null }

/** Đọc dữ liệu gửi lên: khung giá của một công thức (ing, price-mã, pack-mã), khung nhập hàng loạt (rows, JSON) hoặc khung thêm một giá (tên, giá, gói, nơi mua). */
function readRows(form: FormData): In[] | string {
  const ids = form.getAll('ing').map(String).filter((x) => ID.test(x)).slice(0, MAX_PRICE_ROWS)
  if (ids.length) {
    const out: In[] = []
    for (const id of ids) {
      const [p, g] = [str(form, `price-${id}`), str(form, `pack-${id}`)]
      if (!p && !g) continue
      const [price, pack] = [parseVnd(p), parseGrams(g)]
      if (price == null || pack == null) return `${str(form, `name-${id}`).slice(0, 120) || 'Có một dòng'}: điền cả giá gói (ví dụ 120000 hoặc 120k) và khối lượng gói (ví dụ 500 hoặc 1kg).`
      out.push({ id, name: '', price_vnd: price, pack_g: pack, supplier: null })
    }
    return out.length ? out : 'Điền giá cho ít nhất một nguyên liệu.'
  }
  const json = str(form, 'rows')
  if (json) {
    let arr: unknown
    try { arr = JSON.parse(json) } catch { return 'Dữ liệu nhập không hợp lệ.' }
    if (!Array.isArray(arr)) return 'Dữ liệu nhập không hợp lệ.'
    if (arr.length > MAX_PRICE_ROWS) return `Mỗi lần lưu tối đa ${MAX_PRICE_ROWS} dòng.`
    const out: In[] = []
    for (const r of arr as Record<string, unknown>[]) {
      const name = String(r?.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 120)
      const price = Number(r?.price_vnd)
      const pack = Number(r?.pack_g)
      if (name.length < 2 || !(price > 0 && price <= 1e9) || !(pack > 0 && pack <= 1e6)) continue
      const id = typeof r?.id === 'string' && ID.test(r.id) ? r.id : null
      out.push({ id, name, price_vnd: Math.round(price), pack_g: pack, supplier: String(r?.supplier ?? '').trim().slice(0, 120) || null })
    }
    return out.length ? out : 'Không có dòng giá hợp lệ nào.'
  }
  const name = str(form, 'name').replace(/\s+/g, ' ').slice(0, 120)
  const id = ID.test(str(form, 'ingredient_id')) ? str(form, 'ingredient_id') : null
  const price = parseVnd(str(form, 'price_vnd'))
  const pack = parseGrams(str(form, 'pack_g'))
  if (!id && name.length < 2) return 'Gõ tên nguyên liệu.'
  if (price == null) return 'Giá phải là số dương (đồng), ví dụ 120000 hoặc 120k.'
  if (pack == null) return 'Khối lượng gói phải là số gam dương, ví dụ 500 hoặc 1kg.'
  return [{ id, name, price_vnd: price, pack_g: pack, supplier: str(form, 'supplier').slice(0, 120) || null }]
}

/** Lưu một hoặc nhiều giá. Tên chưa khớp thư viện được lưu là nguyên liệu tự nhập (như tủ nguyên liệu). */
export async function savePrices(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/prices')
  const recipe = str(form, 'cong-thuc').slice(0, 200)
  const hash = recipe ? '' : str(form, 'rows') ? '#nhap-hang-loat' : '#them-gia'
  const rows = readRows(form)
  if (typeof rows === 'string') await done('err', rows, hash, recipe)
  const list = rows as In[]

  // Khớp tên ở máy chủ cho dòng chưa có mã (khung thêm một giá, hoặc gửi khi chưa chạy JavaScript)
  if (list.some((r) => !r.id)) {
    const [{ data: lib }, { data: own }] = await Promise.all([
      loadApproved(),
      supabase.from('ingredients').select('id, name_vi').eq('status', 'draft').eq('created_by', data.user.id),
    ])
    const match = makeMatcher([
      ...lib.map((i) => ({ id: i.id, label: ingLabel(i.name_vi, i.inci_name), inci: i.inci_name, names: [i.name_vi, i.name_en ?? ''].filter(Boolean) })),
      ...((own ?? []) as { id: string; name_vi: string }[]).map((i) => ({ id: i.id, label: i.name_vi, names: [i.name_vi], custom: true })),
    ])
    for (const r of list) if (!r.id) r.id = match(r.name)?.id ?? null
  }
  const unknown = [...new Set(list.filter((r) => !r.id).map((r) => r.name))]
  if (unknown.length) {
    const { data: resolved, error } = await supabase.rpc('resolve_ingredient_names', { p_names: unknown.slice(0, 60) })
    if (error) await done('err', error.message, hash, recipe)
    const byName = new Map(((resolved ?? []) as { name: string; ingredient_id: string }[]).map((x) => [x.name.toLowerCase(), x.ingredient_id]))
    for (const r of list) if (!r.id) r.id = byName.get(r.name.replace(/\s+/g, ' ').trim().toLowerCase()) ?? null
  }
  // Mỗi nguyên liệu một giá: dòng sau ghi đè dòng trước
  const byId = new Map<string, In>()
  for (const r of list) if (r.id) byId.set(r.id, r)
  const ids = [...byId.keys()]
  if (!ids.length) await done('err', 'Không lưu được dòng nào (tối đa 60 tên chưa có trong thư viện mỗi lần).', hash, recipe)

  // Quyền ghi chỉ cho cập nhật giá, khối lượng, nơi mua: tách dòng đã có giá (cập nhật) và dòng mới (thêm)
  const { data: cur } = await supabase.from('my_ingredient_prices').select('ingredient_id').in('ingredient_id', ids)
  const have = new Set(((cur ?? []) as { ingredient_id: string }[]).map((r) => r.ingredient_id))
  const fresh = ids.filter((id) => !have.has(id)).map((id) => byId.get(id)!)
  let err = ''
  if (fresh.length) {
    const { error } = await supabase.from('my_ingredient_prices')
      .insert(fresh.map((r) => ({ ingredient_id: r.id, price_vnd: r.price_vnd, pack_g: r.pack_g, supplier: r.supplier })))
    if (error) err = error.message
  }
  if (!err) {
    const upd = ids.filter((id) => have.has(id)).map((id) => byId.get(id)!)
    for (let i = 0; i < upd.length && !err; i += 10) {
      const res = await Promise.all(upd.slice(i, i + 10).map((r) => supabase.from('my_ingredient_prices')
        .update({ price_vnd: r.price_vnd, pack_g: r.pack_g, supplier: r.supplier }).eq('ingredient_id', r.id!)))
      err = res.find((x) => x.error)?.error?.message ?? ''
    }
  }
  const custom = list.filter((r) => r.name && r.id?.startsWith('ing_u_')).map((r) => r.name)
  const skipped = list.length - list.filter((r) => r.id).length
  await done(err ? 'err' : 'ok', err ? `Không lưu được: ${err}` : [
    ids.length === 1 ? (fresh.length ? 'Đã lưu giá.' : 'Đã cập nhật giá.')
      : `Đã lưu ${ids.length} giá (${fresh.length} mới, ${ids.length - fresh.length} cập nhật).`,
    skipped ? `${skipped} dòng không lưu được.` : '',
    custom.length ? `Chưa có trong thư viện (lưu là nguyên liệu tự nhập): ${[...new Set(custom)].join(', ')}.` : '',
  ].filter(Boolean).join(' '), err ? hash : '', recipe)
}

export async function deletePrice(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.from('my_ingredient_prices').delete().eq('ingredient_id', str(form, 'ingredient_id'))
  await done(error ? 'err' : 'ok', error ? error.message : 'Đã xoá giá.')
}
