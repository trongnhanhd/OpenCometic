'use server'

import { revalidatePath } from 'next/cache'
import { REGION_CODES } from '@/lib/legal'
import { redirect } from 'next/navigation'
import { invalidateTopIngredients } from '@/lib/api/ingredients.service'
import { FILE_COLUMNS, fileRecipe } from '@/lib/file-recipe'
import { createClient, getViewer } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { normName } from '@/lib/ingredient-names'
import { readDesign } from '@/lib/design-plan'

/** file: bấm “Lưu hồ sơ” trên bản đồ, lưu xong thì cất luôn hồ sơ và trả về nơi cần mở thay vì sang chặng gửi duyệt */
export async function saveRecipeAction(payload: Record<string, unknown>, file = false): Promise<{ to: string; error?: undefined } | { error: string }> {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/login?next=/recipes/new')
  const { details, target_regions, change_note, label_claim_vi, design, ...recipe } = payload as Record<string, unknown> & {
    details?: Record<string, string>
    target_regions?: string[]
    change_note?: string
    label_claim_vi?: string
    design?: unknown
  }
  // Tên gõ tay chưa khớp thư viện: đổi thành nguyên liệu có sẵn (nếu trùng tên/INCI) hoặc nguyên liệu tự nhập chờ duyệt
  type Item = Record<string, unknown> & { ingredient_id?: string; custom_name?: string }
  const phases = (Array.isArray(recipe.phases) ? recipe.phases : []) as { items?: Item[] }[]
  const custom = [...new Set(phases.flatMap((p) => p.items ?? []).filter((i) => !i.ingredient_id && i.custom_name?.trim()).map((i) => i.custom_name!.trim()))]
  if (custom.length) {
    const { data: resolved, error: e0 } = await supabase.rpc('resolve_ingredient_names', { p_names: custom })
    if (e0) return { error: e0.message }
    const idOf = new Map(((resolved ?? []) as { name: string; ingredient_id: string }[]).map((r) => [normName(r.name), r.ingredient_id]))
    for (const p of phases) {
      p.items = (p.items ?? []).map(({ custom_name, ...i }) => (i.ingredient_id ? i : { ...i, ingredient_id: idOf.get(normName(custom_name ?? '')) ?? '' }))
      if (p.items.some((i) => !i.ingredient_id)) return { error: 'Có dòng nguyên liệu chưa có tên hợp lệ (cần 2–120 ký tự).' }
    }
  }
  const { data, error } = await supabase.rpc('save_recipe', { p: recipe })
  if (error) return { error: error.message }
  const saved = data as { id: string; slug: string }
  invalidateTopIngredients()
  if (details) {
    const { error: e2 } = await supabase.rpc('save_recipe_details', {
      p_id: saved.id,
      p_benefits: details.benefits_vi ?? '',
      p_usage: details.usage_vi ?? '',
      p_target: details.target_users_vi ?? '',
      p_contra: details.contraindications_vi ?? '',
    })
    if (e2) {
      await setFlash('err', `Đã lưu công thức nhưng chưa lưu được phần công dụng / đối tượng: ${e2.message}`)
      redirect(`/recipes/${saved.slug}/edit`)
    }
  }
  if (target_regions) {
    const { error: e3 } = await supabase.rpc('save_recipe_regions', { p_id: saved.id, p_regions: target_regions })
    if (e3) {
      await setFlash('err', `Đã lưu công thức nhưng chưa lưu được khu vực pháp lý: ${e3.message}`)
      redirect(`/recipes/${saved.slug}/edit`)
    }
  }
  if (typeof label_claim_vi === 'string') {
    const { error: e5 } = await supabase.rpc('save_recipe_claim', { p_id: saved.id, p_claim: label_claim_vi })
    if (e5) {
      await setFlash('err', `Đã lưu công thức nhưng chưa lưu được lời quảng cáo: ${e5.message}`)
      redirect(`/recipes/${saved.slug}/edit`)
    }
  }
  if (typeof change_note === 'string') {
    const { error: e4 } = await supabase.rpc('set_recipe_change_note', { p_id: saved.id, p_note: change_note })
    if (e4) {
      await setFlash('err', `Đã lưu công thức nhưng chưa lưu được ghi chú thay đổi: ${e4.message}`)
      redirect(`/recipes/${saved.slug}/edit`)
    }
  }
  if (design) {
    const { error: e6 } = await supabase.from('recipe_designs').upsert({ recipe_id: saved.id, data: readDesign(design) }, { onConflict: 'recipe_id,user_id' })
    if (e6) {
      await setFlash('err', `Đã lưu công thức nhưng chưa lưu được giá vốn và bộ kit: ${e6.message}`)
      redirect(`/recipes/${saved.slug}/edit`)
    }
  }
  revalidatePath(`/recipes/${saved.slug}`)
  revalidatePath('/my')
  if (file === true) {
    const [{ data: r }, { isPremium }] = await Promise.all([
      supabase.from('recipes').select(FILE_COLUMNS).eq('id', saved.id).maybeSingle(),
      getViewer(),
    ])
    const filed = r ? await fileRecipe(supabase, r, auth.user.id, isPremium) : { error: 'Không đọc lại được công thức.' }
    if (filed.error !== undefined) {
      // Công thức đã lưu rồi: mở trang của nó, để bấm lại không tạo thêm bản thứ hai
      await setFlash('err', `Đã lưu công thức nhưng chưa lưu được hồ sơ: ${filed.error}`)
      redirect(`/recipes/${saved.slug}`)
    }
    revalidatePath('/my', 'layout')
    await setFlash('ok', filed.message)
    return { to: filed.to }
  }
  await setFlash('ok', 'Đã lưu công thức.')
  // Sang thẳng chặng gửi duyệt, nơi có kết quả kiểm tra và nút gửi
  redirect(`/recipes/${saved.slug}#gui-duyet`)
}

/** Ghi một báo giá của mình cho một nguyên liệu; cùng nơi mua thì cập nhật giá cũ */
export async function saveQuoteAction(q: { ingredient_id: string; supplier: string; price_vnd: number; pack_g: number }): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return { error: 'Phiên đăng nhập đã hết. Hãy đăng nhập lại ở thẻ khác rồi thử tiếp.' }
  const ingredient_id = String(q?.ingredient_id ?? '')
  const supplier = String(q?.supplier ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 120)
  const price_vnd = Math.round(Number(q?.price_vnd))
  const pack_g = Math.round(Number(q?.pack_g) * 100) / 100
  if (!/^ing_[a-z0-9_]{1,100}$/.test(ingredient_id)) return { error: 'Nguyên liệu không hợp lệ.' }
  if (!supplier) return { error: 'Ghi tên nơi mua.' }
  if (!(price_vnd > 0 && price_vnd <= 1e9)) return { error: 'Giá phải là số dương (đồng).' }
  if (!(pack_g > 0 && pack_g <= 1e6)) return { error: 'Khối lượng gói phải là số gam dương.' }
  const { error } = await supabase.from('my_supplier_quotes').upsert({ ingredient_id, supplier, price_vnd, pack_g }, { onConflict: 'user_id,ingredient_id,supplier' })
  return error ? { error: error.message } : {}
}

export async function changeStatusAction(form: FormData) {
  const slug = String(form.get('slug') ?? '')
  const supabase = await createClient()
  const id = String(form.get('id') ?? '')
  const { error } = form.get('status') === 'pending_review'
    ? await supabase.rpc('submit_recipe', { p_id: id, p_accept_license: form.get('giay-phep') === '1', p_tested: form.get('da-thu') === '1' })
    : await supabase.rpc('set_recipe_status', { p_id: id, p_status: String(form.get('status') ?? ''), p_note: null })
  revalidatePath(`/recipes/${slug}`)
  revalidatePath('/my')
  revalidatePath('/admin')
  if (!error) invalidateTopIngredients()
  if (error) await setFlash('err', error.message)
  else await setFlash('ok', form.get('status') === 'pending_review' ? 'Đã gửi duyệt. Điều hành viên sẽ xem xét công thức và các cảnh báo.' : 'Đã cập nhật trạng thái.')
  redirect(`/recipes/${slug}#gui-duyet`)
}

/** Chọn khu vực pháp lý ngay trên trang công thức, trước khi gửi duyệt */
export async function saveRegionsAction(form: FormData) {
  const slug = String(form.get('slug') ?? '')
  const regions = form.getAll('kv').map(String).filter((c) => REGION_CODES.includes(c))
  if (!regions.length) await setFlash('err', 'Chọn ít nhất một khu vực.')
  else {
    const supabase = await createClient()
    const { error } = await supabase.rpc('save_recipe_regions', { p_id: String(form.get('id') ?? ''), p_regions: regions })
    revalidatePath(`/recipes/${slug}`)
    revalidatePath('/admin')
    if (error) await setFlash('err', error.message)
    else await setFlash('ok', 'Đã lưu khu vực và kiểm tra lại giới hạn thành phần.')
  }
  redirect(`/recipes/${slug}#gui-duyet`)
}

/** Tác giả: tạo phiên bản mới (bản sao, phiên bản + 1). Người khác: tạo bản phái sinh (phiên bản 1). */
/** Ban quản trị: chuyển bản chưa xuất bản giữa công thức mở và premium */
export async function setVisibilityAction(form: FormData) {
  const slug = String(form.get('slug') ?? '')
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_recipe_visibility', {
    p_id: String(form.get('id') ?? ''),
    p_visibility: String(form.get('visibility') ?? ''),
  })
  revalidatePath(`/recipes/${slug}`)
  revalidatePath('/admin')
  if (!error) invalidateTopIngredients()
  if (error) await setFlash('err', error.message)
  else await setFlash('ok', form.get('visibility') === 'premium'
    ? 'Đã chuyển thành công thức Pro. Hoàn thiện các tiêu chuẩn Pro rồi gửi duyệt.'
    : 'Đã chuyển thành công thức mở (CC BY-SA 4.0).')
  redirect(`/recipes/${slug}`)
}

export async function forkRecipeAction(form: FormData) {
  const slug = String(form.get('slug') ?? '')
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect(`/login?next=/recipes/${slug}`)
  const { data, error } = await supabase.rpc('fork_recipe', { p_id: String(form.get('id') ?? '') })
  if (error) {
    await setFlash('err', error.message)
    redirect(`/recipes/${slug}`)
  }
  const res = data as { slug: string; existing: boolean }
  revalidatePath('/my')
  const ok = res.existing
    ? 'Bạn đã có một bản đang soạn từ công thức này, mở lại bản đó.'
    : 'Đã tạo bản sao ở trạng thái nháp. Sửa xong thì gửi duyệt; bản đang xuất bản vẫn giữ nguyên cho tới khi bản mới được duyệt.'
  await setFlash('ok', ok)
  redirect(`/recipes/${res.slug}/edit`)
}
