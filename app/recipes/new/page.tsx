import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadEditorOptions } from '@/lib/editor-data'
import { emptyRecipe } from '@/lib/editor'
import RecipeEditor from '@/components/RecipeEditor'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đăng công thức' }

export default async function NewRecipePage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/recipes/new')
  const options = await loadEditorOptions(supabase)
  return (
    <>
      <h1>Đăng công thức mới</h1>
      <p className="muted">
        Công thức được lưu dưới dạng nháp, chỉ bạn và điều hành viên thấy. Khi bấm “Gửi duyệt”, hệ thống tự kiểm tra tổng 100%,
        chất bảo quản, pH và giới hạn pháp lý EU/ASEAN. Bằng việc đăng, bạn đồng ý chia sẻ công thức theo giấy phép CC BY-SA 4.0.
      </p>
      <RecipeEditor initial={emptyRecipe()} {...options} />
    </>
  )
}
