'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const ID = /^ing_[a-z0-9_]{1,100}$/

/** Sau khi đi chợ: thêm các nguyên liệu vừa mua vào tủ (bỏ qua thứ đã có). */
export async function addBoughtToPantry(form: FormData) {
  const raw = String(form.get('back') ?? '')
  const back = raw.startsWith('/shopping') && !raw.startsWith('//') ? raw.slice(0, 2000) : '/shopping'
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(back)}`)
  const ids = [...new Set(form.getAll('ing').map(String).filter((x) => ID.test(x)))].slice(0, 200)
  const { data: cur } = await supabase.from('my_pantry').select('ingredient_id').in('ingredient_id', ids)
  const have = new Set(((cur ?? []) as { ingredient_id: string }[]).map((r) => r.ingredient_id))
  const add = ids.filter((x) => !have.has(x))
  const { error } = add.length ? await supabase.from('my_pantry').insert(add.map((ingredient_id) => ({ ingredient_id }))) : { error: null }
  await setFlash(
    error ? 'err' : 'ok',
    error ? error.message : add.length ? `Đã thêm ${add.length} nguyên liệu vào tủ. Cập nhật lượng còn lại ở trang Tủ nguyên liệu nếu cần.` : 'Các nguyên liệu này đã có trong tủ.',
  )
  revalidatePath('/my/pantry')
  revalidatePath('/shopping')
  redirect(back)
}
