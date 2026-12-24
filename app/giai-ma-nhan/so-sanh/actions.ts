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
  const ids: number[] = []
  for (const side of ['a', 'b']) {
    const text = cleanLabel(String(form.get(side) ?? '').slice(0, 6000))
    if (!text) {
      await setFlash('err', `Nhãn ${side.toUpperCase()} chưa có tên thành phần nào.`)
      redirect(ids[0] ? `${HERE}?a=${ids[0]}` : HERE)
    }
    const { data, error } = await supabase.rpc('start_label_analysis', { p_text: text, p_product_type: productType, p_claim: null })
    if (error) {
      await setFlash('err', error.message.replaceAll('giải mã', 'phân tích'))
      redirect(HERE)
    }
    ids.push((data as { id: number }).id)
  }
  redirect(`${HERE}?a=${ids[0]}&b=${ids[1]}#ket-qua`)
}
