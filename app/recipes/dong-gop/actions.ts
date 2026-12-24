'use server'

import { revalidatePath } from 'next/cache'
import { invalidateTopIngredients } from '@/lib/api/ingredients.service'
import type { toPayload } from '@/lib/editor'
import { setFlash } from '@/lib/flash'
import { createClient } from '@/lib/supabase/server'

export type SubmitOptions = { submit: boolean; license: boolean; tested: boolean }
/** saved: bản nháp đã lưu, kể cả khi chưa gửi được, để lần sau sửa đúng bản đó */
export type SubmitResult = { ok: boolean; saved?: { id: string; slug: string }; errors: string[] }

/** Lưu nháp, kiểm bằng validate_recipe_submission rồi mới gửi duyệt. Quyền, giới hạn, trùng lặp và số lượt mỗi ngày do CSDL quyết định. */
export async function submitCommunityRecipe(payload: ReturnType<typeof toPayload>, { submit, license, tested }: SubmitOptions): Promise<SubmitResult> {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return { ok: false, errors: ['Phiên đăng nhập đã hết. Hãy đăng nhập lại ở thẻ khác rồi bấm gửi, nội dung ở đây vẫn còn.'] }

  const { target_regions, details: _d, design: _g, label_claim_vi: _c, change_note: _n, ...recipe } = payload
  const { data, error } = await supabase.rpc('save_recipe', { p: recipe })
  if (error) return { ok: false, errors: [error.message] }
  const { id, slug } = data as { id: string; slug: string }
  const saved = { id, slug }
  const fail = (errors: string[]): SubmitResult => ({ ok: false, saved, errors })
  revalidatePath('/my')
  revalidatePath(`/recipes/${slug}`)

  const { error: regionError } = await supabase.rpc('save_recipe_regions', { p_id: id, p_regions: target_regions })
  if (regionError) return fail([regionError.message])
  if (!submit) return { ok: true, saved, errors: [] }

  const { data: check, error: checkError } = await supabase.rpc('validate_recipe_submission', { p_recipe_id: id })
  if (checkError) return fail([checkError.message])
  const { ok, errors } = check as { ok: boolean; errors: { message: string }[] }
  if (!ok) return fail(errors.map((e) => e.message))

  const { error: submitError } = await supabase.rpc('submit_recipe', { p_id: id, p_accept_license: license === true, p_tested: tested === true })
  if (submitError) return fail([submitError.message])
  revalidatePath('/admin', 'layout')
  invalidateTopIngredients()
  await setFlash('ok', `Đã gửi “${String(recipe.title_vi)}”. Kết quả duyệt sẽ có trong Thông báo.`)
  return { ok: true, saved, errors: [] }
}
