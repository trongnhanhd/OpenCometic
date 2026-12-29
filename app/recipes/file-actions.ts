'use server'

import { revalidatePath } from 'next/cache'
import { FILE_COLUMNS, fileRecipe } from '@/lib/file-recipe'
import { setFlash } from '@/lib/flash'
import { getViewer } from '@/lib/supabase/server'

/** Bấm “Lưu hồ sơ” trên bản đồ của một công thức đã lưu. Trả về nơi cần mở, để trình duyệt làm mới bản đồ rồi mới chuyển trang. */
export async function fileRecipeAction(slug: string): Promise<{ to: string; error?: undefined } | { error: string }> {
  const { supabase, user, isPremium } = await getViewer()
  if (!user) return { error: 'Phiên đăng nhập đã hết. Hãy đăng nhập lại rồi bấm lưu.' }
  const { data: r } = await supabase.from('recipes').select(FILE_COLUMNS).eq('slug', String(slug)).maybeSingle()
  if (!r) return { error: 'Không tìm thấy công thức này.' }
  const filed = await fileRecipe(supabase, r, user.id, isPremium)
  if (filed.error !== undefined) return { error: filed.error }
  revalidatePath('/my', 'layout')
  await setFlash('ok', filed.message)
  return { to: filed.to }
}
