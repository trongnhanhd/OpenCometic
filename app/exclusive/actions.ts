'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient, getViewer } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { CONCERN, PREFERENCE } from '@/lib/labels'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const pick = (f: FormData, k: string, allowed: Record<string, string>) =>
  f.getAll(k).map(String).filter((v) => v in allowed)

export async function createRequest(form: FormData) {
  const { supabase, isPremium } = await getViewer()
  if (!isPremium) {
    await setFlash('err', 'Đặt thiết kế dành cho thành viên Pro. Nâng cấp gói Pro rồi gửi lại yêu cầu.')
    redirect('/nang-cap#goi')
  }
  if (form.get('consent') !== 'on') {
    await setFlash('err', 'Bạn cần đồng ý để OpenCosmetic lưu hồ sơ da phục vụ thiết kế công thức.')
    redirect('/?tab=pro&dat=1#dat-thiet-ke')
  }
  const rawType = str(form, 'request_type')
  const type = rawType === 'kit' || rawType === 'product' ? rawType : 'recipe'
  const shipping =
    type !== 'recipe'
      ? {
          size_label: str(form, type === 'kit' ? 'size_kit' : 'size_product'),
          quantity: Math.min(20, Math.max(1, Number(str(form, type === 'kit' ? 'qty_kit' : 'qty_product')) || 1)),
          include_equipment: type === 'kit' && form.get('include_equipment') === 'on',
          ship_name: str(form, 'ship_name'),
          ship_phone: str(form, 'ship_phone'),
          ship_address: str(form, 'ship_address'),
        }
      : {}
  if (type !== 'recipe' && (!shipping.size_label || !shipping.ship_name || !/^[0-9+ .()-]{8,20}$/.test(shipping.ship_phone ?? '') || (shipping.ship_address ?? '').length < 10)) {
    await setFlash('err', type === 'kit'
      ? 'Gói công thức + nguyên liệu cần khối lượng mẻ, số bộ, tên người nhận, số điện thoại và địa chỉ giao hàng đầy đủ.'
      : 'Gói sản phẩm cần dung tích, số hũ, tên người nhận, số điện thoại và địa chỉ giao hàng đầy đủ.')
    redirect('/?tab=pro&dat=1#dat-thiet-ke')
  }
  // Dạng sản phẩm chọn bằng nút (hoặc "Khác" kèm ô gõ); mục tiêu gom từ các nút chọn và phần mô tả thêm
  const rawForm = str(form, 'product_form')
  const productForm = (rawForm === 'other' ? str(form, 'product_form_other') : rawForm).slice(0, 120)
  const goalTags = form.getAll('goal_tags').map(String).map((g) => g.trim()).filter(Boolean).slice(0, 10)
  const goals = [goalTags.join(', '), str(form, 'goals')].filter(Boolean).join('. ').slice(0, 2000)
  if (productForm.length < 2 || goals.length < 5) {
    await setFlash('err', 'Hãy chọn dạng sản phẩm và ít nhất một mục tiêu (hoặc mô tả mong muốn).')
    redirect('/?tab=pro&dat=1#dat-thiet-ke')
  }
  const { data, error } = await supabase
    .from('custom_requests')
    .insert({
      request_type: type,
      ...shipping,
      category: str(form, 'category'),
      product_form: productForm,
      skin_type: str(form, 'skin_type'),
      concerns: pick(form, 'concerns', CONCERN),
      sensitivity: str(form, 'sensitivity') || 'low',
      allergies: str(form, 'allergies') || null,
      current_products: str(form, 'current_products') || null,
      climate: str(form, 'climate') || null,
      pregnant_or_nursing: form.get('pregnant_or_nursing') === 'on',
      preferences: pick(form, 'preferences', PREFERENCE),
      goals,
    })
    .select('id')
    .single()
  if (error || !data) {
    await setFlash('err', error?.message ?? 'Không gửi được yêu cầu.')
    redirect('/?tab=pro&dat=1#dat-thiet-ke')
  }
  await setFlash('ok', 'Đã gửi yêu cầu. Ban quản trị sẽ xem hồ sơ da và báo giá cho bạn.')
  revalidatePath('/')
  redirect(`/exclusive/${data.id}`)
}

export async function cancelRequest(form: FormData) {
  const supabase = await createClient()
  const id = str(form, 'id')
  const { error } = await supabase.rpc('update_custom_request', { p_id: id, p_action: 'cancel' })
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã huỷ yêu cầu.')
  revalidatePath('/')
  redirect(`/exclusive/${id}`)
}

export async function updateShipping(form: FormData) {
  const supabase = await createClient()
  const id = str(form, 'id')
  const { error } = await supabase.rpc('update_shipping', {
    p_id: id,
    p_name: str(form, 'ship_name'),
    p_phone: str(form, 'ship_phone'),
    p_address: str(form, 'ship_address'),
  })
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật thông tin giao hàng.')
  redirect(`/exclusive/${id}`)
}
