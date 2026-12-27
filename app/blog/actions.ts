'use server'

import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { NEWS_CONSENT } from '@/lib/newsletter'
import { getViewer } from '@/lib/supabase/server'

/** Đăng ký bản tin ở cuối bài viết: chỉ khi người đọc tự đánh dấu ô đồng ý, và lưu lại đúng câu họ đã đồng ý */
export async function joinNewsletter(form: FormData) {
  const raw = String(form.get('back') ?? '')
  const back = /^\/blog\/[a-z0-9-]+$/.test(raw) ? raw : '/blog'
  const { supabase, user } = await getViewer()
  if (!user) redirect(`/login?next=${encodeURIComponent(`${back}#ban-tin`)}`)
  if (form.get('ok') !== '1') {
    await setFlash('err', 'Hãy đánh dấu ô đồng ý trước khi đăng ký.')
    redirect(`${back}#ban-tin`)
  }
  const { error } = await supabase.from('newsletter_subscriptions').upsert({ user_id: user.id, place: 'blog', wording: NEWS_CONSENT }, { onConflict: 'user_id', ignoreDuplicates: true })
  await setFlash(error ? 'err' : 'ok', error ? 'Chưa lưu được, hãy thử lại.' : 'Đã đăng ký nhận bản tin.')
  redirect(`${back}#ban-tin`)
}
