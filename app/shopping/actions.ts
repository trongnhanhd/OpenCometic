'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const ID = /^ing_[a-z0-9_]{1,100}$/

/** Sau khi đi chợ: đưa nguyên liệu vừa mua vào tủ; thứ đang theo dõi lượng thì cộng thêm. */
export async function addBoughtToPantry(form: FormData) {
  const raw = String(form.get('back') ?? '')
  const back = raw.startsWith('/shopping') && !raw.startsWith('//') ? raw.slice(0, 4000) : '/shopping'
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(back)}`)
  // Mỗi mục là "mã:số gam cần mua"
  const bought = new Map<string, number>()
  for (const v of form.getAll('ing').map(String).slice(0, 200)) {
    const [id, g] = v.split(':')
    if (ID.test(id)) bought.set(id, Math.min(100000, Math.max(0, Number(g) || 0)))
  }
  const ids = [...bought.keys()]
  const { data: cur } = await supabase.from('my_pantry').select('ingredient_id, amount_g').in('ingredient_id', ids)
  const have = new Map(((cur ?? []) as { ingredient_id: string; amount_g: number | null }[]).map((r) => [r.ingredient_id, r.amount_g]))
  const add = ids.filter((x) => !have.has(x))
  // Đã có trong tủ và đang theo dõi lượng: cộng phần vừa mua
  const more = ids.filter((x) => have.get(x) != null && bought.get(x)! > 0)
  const results = await Promise.all([
    add.length ? supabase.from('my_pantry').insert(add.map((ingredient_id) => ({ ingredient_id }))) : { error: null },
    ...more.map((x) => supabase.from('my_pantry').update({ amount_g: Math.min(100000, Math.ceil((Number(have.get(x)) + bought.get(x)!) * 100) / 100) }).eq('ingredient_id', x).eq('user_id', data.user!.id)),
  ])
  const error = results.find((r) => r.error)?.error
  const n = add.length + more.length
  await setFlash(error ? 'err' : 'ok', error ? error.message : n ? `Đã đưa ${n} nguyên liệu vào tủ.` : 'Các nguyên liệu này đã có trong tủ.')
  revalidatePath('/my/pantry')
  revalidatePath('/shopping')
  redirect(back)
}
