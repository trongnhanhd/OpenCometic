'use server'

import { revalidatePath } from 'next/cache'
import { refreshTag } from '@/lib/shared-cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { ING_FUNCTION, ING_PHASE } from '@/lib/ingredients'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const pct = (f: FormData, k: string) => {
  const v = str(f, k).replace(',', '.')
  const n = Number(v)
  return v && Number.isFinite(n) && n >= 0 && n <= 100 ? n : null
}

async function client(next: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${next}`)
  return supabase
}

export async function proposeIngredient(form: FormData) {
  const supabase = await client('/ingredients/propose')
  const source = str(form, 'source_url')
  if (source && !/^https?:\/\//.test(source)) {
    await setFlash('err', 'Nguồn tham khảo phải là liên kết bắt đầu bằng http:// hoặc https://')
    redirect('/ingredients/propose')
  }
  const { error } = await supabase.from('ingredient_proposals').insert({
    name_vi: str(form, 'name_vi'),
    inci_name: str(form, 'inci_name'),
    name_en: str(form, 'name_en') || null,
    functions: form.getAll('functions').map(String).filter((x) => x in ING_FUNCTION).slice(0, 10),
    phase_hint: str(form, 'phase_hint') in ING_PHASE ? str(form, 'phase_hint') : null,
    typical_use_min: pct(form, 'typical_use_min'),
    typical_use_max: pct(form, 'typical_use_max'),
    notes: str(form, 'notes').slice(0, 2000) || null,
    source_url: source || null,
  })
  await setFlash(error ? 'err' : 'ok', error ? `Không gửi được: ${error.message}` : 'Đã gửi đề xuất. Bạn sẽ nhận thông báo khi điều hành viên duyệt.')
  revalidatePath('/ingredients/propose')
  revalidatePath('/admin/ingredients')
  redirect('/ingredients/propose')
}

export async function withdrawProposal(form: FormData) {
  const supabase = await client('/ingredients/propose')
  const { error } = await supabase.from('ingredient_proposals').delete().eq('id', Number(str(form, 'id'))).eq('status', 'pending')
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã rút đề xuất.')
  revalidatePath('/ingredients/propose')
  redirect('/ingredients/propose')
}

export async function reviewProposal(form: FormData) {
  const supabase = await client('/admin/ingredients')
  const approve = str(form, 'decision') === 'approve'
  const { data, error } = await supabase.rpc('review_ingredient_proposal', {
    p_id: Number(str(form, 'id')),
    p_approve: approve,
    p_ingredient_id: approve ? str(form, 'ingredient_id') : null,
    p_note: str(form, 'note') || null,
  })
  await setFlash(error ? 'err' : 'ok', error ? error.message : approve ? `Đã thêm nguyên liệu ${data} vào thư viện.` : 'Đã từ chối đề xuất.')
  revalidatePath('/admin/ingredients')
  revalidatePath('/ingredients')
  refreshTag('ingredients')
  redirect('/admin/ingredients')
}

/** Điều hành viên: duyệt, gộp hoặc từ chối nguyên liệu thành viên tự gõ tên */
export async function reviewCustomIngredient(form: FormData) {
  const supabase = await client('/admin/ingredients')
  const action = str(form, 'action')
  const { data, error } = await supabase.rpc('review_custom_ingredient', {
    p_id: str(form, 'id'),
    p_action: action,
    p_inci: str(form, 'inci') || null,
    p_name_vi: str(form, 'name_vi') || null,
    p_merge_into: str(form, 'merge_into') || null,
    p_note: str(form, 'note') || null,
  })
  await setFlash(error ? 'err' : 'ok', error ? error.message
    : action === 'approve' ? 'Đã duyệt nguyên liệu vào thư viện.' : action === 'merge' ? `Đã gộp vào ${data}.` : 'Đã từ chối nguyên liệu tự nhập.')
  revalidatePath('/admin/ingredients')
  revalidatePath('/ingredients')
  refreshTag('ingredients')
  redirect('/admin/ingredients#tu-nhap')
}
