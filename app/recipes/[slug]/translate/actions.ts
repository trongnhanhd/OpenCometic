'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(slug: string, kind: 'ok' | 'err', msg: string, hash = ''): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath(`/recipes/${slug}/translate`)
  revalidatePath(`/en/recipes/${slug}`)
  redirect(`/recipes/${slug}/translate${hash}`)
}

export async function saveTranslation(form: FormData) {
  const supabase = await createClient()
  const slug = str(form, 'slug')
  const steps = [...form.keys()]
    .filter((k) => /^step_\d+$/.test(k))
    .map((k) => ({ step_no: Number(k.slice(5)), text_en: str(form, k).slice(0, 2000) }))
  const { error } = await supabase.rpc('save_recipe_translation', {
    p_id: str(form, 'id'),
    p_title: str(form, 'title_en').slice(0, 200),
    p_description: str(form, 'description_en').slice(0, 2000),
    p_steps: steps,
  })
  await done(slug, error ? 'err' : 'ok', error ? error.message : 'Đã lưu bản dịch.')
}

export async function saveWarningTranslation(form: FormData) {
  const supabase = await createClient()
  const slug = str(form, 'slug')
  const { error } = await supabase.rpc('translate_warning', { p_id: str(form, 'id'), p_text: str(form, 'text_en').slice(0, 1000) })
  await done(slug, error ? 'err' : 'ok', error ? error.message : 'Đã lưu bản dịch cảnh báo.', '#canh-bao')
}
