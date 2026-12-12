'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(error: { message: string } | null, ok: string, hash = ''): Promise<never> {
  await setFlash(error ? 'err' : 'ok', error ? error.message : ok)
  revalidatePath('/admin')
  revalidatePath('/')
  redirect('/admin' + hash)
}

export async function reviewWarning(form: FormData) {
  const supabase = await createClient()
  const status = str(form, 'status')
  const { error } = await supabase.rpc('review_warning', {
    p_id: str(form, 'id'),
    p_status: status,
    p_note: str(form, 'note') || null,
  })
  await done(error, `Đã chuyển cảnh báo ${str(form, 'id')} sang “${status}”.`, '#canh-bao')
}

export async function setRecipeStatus(form: FormData) {
  const supabase = await createClient()
  const status = str(form, 'status')
  const { error } = await supabase.rpc('set_recipe_status', {
    p_id: str(form, 'id'),
    p_status: status,
    p_note: str(form, 'note') || null,
  })
  await done(error, `Đã chuyển công thức ${str(form, 'id')} sang “${status}”.`, '#cong-thuc')
}

export async function setExpert(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_expert', { p_user: str(form, 'id'), p_title: str(form, 'expert_title').slice(0, 80) })
  await done(error, 'Đã cập nhật danh hiệu chuyên gia.', '#thanh-vien')
}

export async function setRole(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.from('profiles').update({ role: str(form, 'role') }).eq('id', str(form, 'id'))
  await done(error, 'Đã cập nhật vai trò.', '#thanh-vien')
}
