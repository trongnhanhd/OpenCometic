'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { SOURCE_KIND, SOURCE_STAGE } from '@/lib/sources'

const ING = /^ing_[a-z0-9_]{1,100}$/
const DAY = /^\d{4}-\d{2}-\d{2}$/
const str = (f: FormData, k: string, max: number) => String(f.get(k) ?? '').trim().slice(0, max)
/** Số thập phân, nhận dấu phẩy kiểu Việt ("2,5"). */
const num = (f: FormData, k: string) => {
  const s = str(f, k, 30).replace(/\s/g, '').replace(',', '.')
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : NaN
}
/** Số tiền, bỏ dấu chấm và dấu phẩy ngăn cách hàng nghìn ("120.000"). */
const money = (f: FormData, k: string) => {
  const s = str(f, k, 30).replace(/[\s.,đ₫]/g, '')
  if (!s) return null
  return /^\d+$/.test(s) ? Number(s) : NaN
}

async function client() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/sources')
  return supabase
}

function fields(f: FormData) {
  const links = str(f, 'links', 5000).split(/\s+/).filter(Boolean).slice(0, 10)
  const ing = str(f, 'ingredient_id', 110)
  const cost = money(f, 'cost_vnd')
  const yieldG = num(f, 'yield_g')
  const shelf = num(f, 'shelf_life_days')
  const made = str(f, 'made_on', 10)
  const bad =
    !str(f, 'name', 120) ? 'Cần đặt tên cho nguồn nguyên liệu.'
    : links.some((l) => !/^https?:\/\//.test(l)) ? 'Liên kết tài liệu phải bắt đầu bằng http:// hoặc https://'
    : (cost != null && (Number.isNaN(cost) || cost < 0)) || (yieldG != null && (Number.isNaN(yieldG) || yieldG <= 0)) ? 'Chi phí và sản lượng phải là số dương.'
    : shelf != null && (Number.isNaN(shelf) || shelf < 1 || shelf > 3650) ? 'Hạn dùng tính bằng ngày, từ 1 đến 3650.'
    : made && !DAY.test(made) ? 'Ngày làm không hợp lệ.'
    : null
  return {
    bad,
    row: {
      name: str(f, 'name', 120),
      ingredient_id: ING.test(ing) ? ing : null,
      kind: str(f, 'kind', 30) in SOURCE_KIND ? str(f, 'kind', 30) : 'other',
      stage: str(f, 'stage', 30) in SOURCE_STAGE ? str(f, 'stage', 30) : 'researching',
      origin_note: str(f, 'origin_note', 500) || null,
      method: str(f, 'method', 4000) || null,
      research: str(f, 'research', 4000) || null,
      links,
      cost_vnd: cost,
      yield_g: yieldG,
      shelf_life_days: shelf == null ? null : Math.round(shelf),
      made_on: made || null,
    },
  }
}

function done(back: string) {
  revalidatePath('/my/sources')
  revalidatePath('/ingredients', 'layout')
  redirect(back)
}

export async function addSource(form: FormData) {
  const supabase = await client()
  const { bad, row } = fields(form)
  if (bad) {
    await setFlash('err', bad)
    redirect('/my/sources#them')
  }
  const { data, error } = await supabase.from('my_ingredient_sources').insert(row).select('id').single()
  await setFlash(error ? 'err' : 'ok', error ? `Không lưu được: ${error.message}` : `Đã thêm “${row.name}” vào sổ nguồn nguyên liệu.`)
  done(error ? '/my/sources#them' : `/my/sources#nguon-${data.id}`)
}

export async function updateSource(form: FormData) {
  const supabase = await client()
  const id = Number(form.get('id'))
  if (!Number.isInteger(id) || id <= 0) redirect('/my/sources')
  const { bad, row } = fields(form)
  if (bad) {
    await setFlash('err', bad)
    redirect(`/my/sources#nguon-${id}`)
  }
  const { error } = await supabase.from('my_ingredient_sources').update(row).eq('id', id)
  await setFlash(error ? 'err' : 'ok', error ? `Không lưu được: ${error.message}` : 'Đã cập nhật nguồn nguyên liệu.')
  done(`/my/sources#nguon-${id}`)
}

export async function deleteSource(form: FormData) {
  const supabase = await client()
  const id = Number(form.get('id'))
  if (!Number.isInteger(id) || id <= 0) redirect('/my/sources')
  const { error } = await supabase.from('my_ingredient_sources').delete().eq('id', id)
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã xoá nguồn nguyên liệu.')
  done('/my/sources')
}
