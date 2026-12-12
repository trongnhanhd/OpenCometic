'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const ID = /^ing_[a-z0-9_]{1,100}$/

async function done(id: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath(`/ingredients/${id}`)
  redirect(`/ingredients/${id}#thay-the`)
}

export async function suggestSubstitute(form: FormData) {
  const id = str(form, 'ingredient_id')
  if (!ID.test(id)) redirect('/ingredients')
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(`/ingredients/${id}`)}`)
  const other = str(form, 'substitute_id')
  const note = str(form, 'note').slice(0, 1000)
  if (!ID.test(other)) await done(id, 'err', 'Chọn nguyên liệu thay thế.')
  if (note.length < 10) await done(id, 'err', 'Ghi chú cần ít nhất 10 ký tự: cách đổi, tỉ lệ, khác biệt về kết cấu hay hiệu quả.')
  const { error } = await supabase.from('ingredient_substitutes').insert({ ingredient_id: id, substitute_id: other, note })
  if (error) await done(id, 'err', error.message)
  await done(id, 'ok', 'Đã gửi gợi ý. Gợi ý sẽ hiện sau khi điều hành viên duyệt.')
}

export async function deleteSubstitute(form: FormData) {
  const id = str(form, 'back_id')
  if (!ID.test(id)) redirect('/ingredients')
  const supabase = await createClient()
  const { data, error } = await supabase.from('ingredient_substitutes').delete().eq('id', Number(str(form, 'id'))).select('id')
  await done(id, error || !data?.length ? 'err' : 'ok', error ? error.message : data?.length ? 'Đã xoá gợi ý.' : 'Không xoá được gợi ý này.')
}

export async function moderateSubstituteAction(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('moderate_substitute', {
    p_id: Number(str(form, 'id')),
    p_status: str(form, 'status'),
    p_note: str(form, 'note') || null,
  })
  const id = str(form, 'back_id')
  if (str(form, 'back') === 'admin' || !ID.test(id)) {
    await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật gợi ý.')
    revalidatePath('/admin/ingredients')
    redirect('/admin/ingredients#thay-the')
  }
  await done(id, error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật gợi ý.')
}
