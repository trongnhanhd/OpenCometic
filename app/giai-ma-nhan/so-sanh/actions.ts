'use server'

import { redirect } from 'next/navigation'
import { cleanLabel } from '@/lib/clean-label'
import { setFlash } from '@/lib/flash'
import { getViewer } from '@/lib/supabase/server'

const HERE = '/giai-ma-nhan/so-sanh'

/** Lưu hai nhãn vào lịch sử rồi mở trang so sánh theo mã, để địa chỉ ngắn và tải lại được */
export async function compareLabels(form: FormData) {
  const { supabase, user, isPremium } = await getViewer()
  if (!user) redirect(`/login?next=${encodeURIComponent(HERE)}`)
  if (!isPremium) redirect(HERE)
  const productType = form.get('pt') === 'rinse_off' ? 'rinse_off' : 'leave_on'
  const [a, b] = ['a', 'b'].map((side) => cleanLabel(String(form.get(side) ?? '').slice(0, 6000)))
  if (!a || !b) {
    await setFlash('err', `Nhãn ${a ? 'B' : 'A'} chưa có tên thành phần nào.`)
    redirect(HERE)
  }
  // Hai nhãn tính một lượt; mở lại trang kết quả không tính thêm
  const { data, error } = await supabase.rpc('start_label_compare', { p_a: a, p_b: b, p_product_type: productType })
  if (error) {
    await setFlash('err', error.message)
    redirect(HERE)
  }
  const ids = data as { a: number; b: number }
  redirect(`${HERE}?a=${ids.a}&b=${ids.b}#ket-qua`)
}
