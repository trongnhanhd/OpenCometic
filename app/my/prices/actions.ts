'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const num = (f: FormData, k: string) => Number(str(f, k).replace(/[.\s]/g, '').replace(',', '.'))

async function done(kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath('/my/prices')
  redirect('/my/prices')
}

export async function savePrice(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/prices')
  const ingredient_id = str(form, 'ingredient_id')
  const price_vnd = num(form, 'price_vnd')
  const pack_g = Number(str(form, 'pack_g').replace(',', '.'))
  if (!/^ing_[a-z0-9_]{1,100}$/.test(ingredient_id)) await done('err', 'Chọn nguyên liệu.')
  if (!(price_vnd > 0 && price_vnd <= 1e9)) await done('err', 'Giá phải là số dương (đồng).')
  if (!(pack_g > 0 && pack_g <= 1e6)) await done('err', 'Khối lượng gói phải là số gam dương.')
  const { error } = await supabase
    .from('my_ingredient_prices')
    .upsert({ user_id: data.user.id, ingredient_id, price_vnd, pack_g, supplier: str(form, 'supplier').slice(0, 120) || null }, { onConflict: 'user_id,ingredient_id' })
  await done(error ? 'err' : 'ok', error ? error.message : 'Đã lưu giá.')
}

export async function deletePrice(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.from('my_ingredient_prices').delete().eq('ingredient_id', str(form, 'ingredient_id'))
  await done(error ? 'err' : 'ok', error ? error.message : 'Đã xoá giá.')
}
