'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { KHO, readProduct } from '@/lib/my-products'
import { vnToday } from '@/lib/reminders'
import { createClient } from '@/lib/supabase/server'

async function member() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${KHO}`)
  return { supabase, user: data.user }
}
const idOf = (form: FormData) => (/^\d{1,15}$/.test(String(form.get('id') ?? '')) ? Number(form.get('id')) : null)
/** Câu do cơ sở dữ liệu viết sẵn cho người dùng (raise exception) thì hiện nguyên văn */
const say = (e: { code?: string; message: string }) => (e.code === 'P0001' ? e.message : 'Chưa lưu được, hãy thử lại.')

/** Thêm một món, hoặc sửa món đang có khi biểu mẫu mang theo id */
export async function saveProduct(form: FormData) {
  const { supabase } = await member()
  const id = idOf(form)
  const row = readProduct((k) => String(form.get(k) ?? ''))
  if (typeof row === 'string') {
    await setFlash('err', row)
    redirect(id ? KHO : `${KHO}#them`)
  }
  const { error } = id ? await supabase.from('my_products').update(row).eq('id', id) : await supabase.from('my_products').insert(row)
  await setFlash(error ? 'err' : 'ok', error ? say(error) : id ? `Đã lưu ${row.name}.` : `Đã thêm ${row.name} vào kho.`)
  revalidatePath(KHO)
  redirect(KHO)
}

/** Dùng hết một món, hoặc nhập thêm một món. Ở lại đúng chỗ đang xem. */
export async function stepProduct(form: FormData) {
  const { supabase } = await member()
  const id = idOf(form)
  if (id) {
    const { error } = await supabase.rpc('use_product', { p_id: id, p_by: form.get('by') === '1' ? 1 : -1 })
    if (error) await setFlash('err', say(error))
  }
  revalidatePath(KHO)
}

/** Ghi ngày mở nắp là hôm nay */
export async function openProduct(form: FormData) {
  const { supabase } = await member()
  const id = idOf(form)
  if (id) {
    const { error } = await supabase.from('my_products').update({ opened_on: vnToday() }).eq('id', id)
    if (error) await setFlash('err', say(error))
  }
  revalidatePath(KHO)
}

export async function dropProduct(form: FormData) {
  const { supabase } = await member()
  const id = idOf(form)
  if (id) {
    const { error } = await supabase.from('my_products').delete().eq('id', id)
    await setFlash(error ? 'err' : 'ok', error ? say(error) : 'Đã bỏ món này khỏi kho.')
  }
  revalidatePath(KHO)
  redirect(KHO)
}

/** Bật hoặc tắt thư nhắc hạn. Chỉ gửi khi người dùng tự bấm bật. */
export async function setProductMail(form: FormData) {
  const { supabase, user } = await member()
  const on = form.get('on') === '1'
  const { error } = on
    ? await supabase.from('product_mail_optins').upsert({ user_id: user.id }, { onConflict: 'user_id', ignoreDuplicates: true })
    : await supabase.from('product_mail_optins').delete().eq('user_id', user.id)
  await setFlash(error ? 'err' : 'ok', error ? say(error) : on ? 'Đã bật thư nhắc hạn, nhiều nhất một thư mỗi tuần.' : 'Đã tắt thư nhắc hạn. Bạn vẫn thấy nhắc trong trang.')
  revalidatePath(KHO)
  redirect(`${KHO}#nhac-han`)
}
