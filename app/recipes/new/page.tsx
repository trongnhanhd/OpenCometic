import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadEditorOptions } from '@/lib/editor-data'
import { emptyRecipe } from '@/lib/editor'
import { skeletonToEditor } from '@/lib/skeleton-draft'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import RecipeEditor from '@/components/RecipeEditor'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đăng công thức' }

export default async function NewRecipePage({ searchParams }: { searchParams: Promise<{ hs?: string }> }) {
  const { hs } = await searchParams
  const { supabase, user } = await getViewer()
  if (!user) redirect(`/login?next=${encodeURIComponent(hs ? `/recipes/new?hs=${hs}` : '/recipes/new')}`)
  const [options, profile] = await Promise.all([
    loadEditorOptions(supabase),
    // RLS: chỉ chủ hồ sơ đọc được hồ sơ da của mình
    hs ? supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).eq('id', hs).maybeSingle().then((r) => r.data as SkinProfile | null) : null,
  ])
  const fromSkin = profile && profile.concerns.some((c) => c !== 'other')
  return (
    <>
      <h1>Đăng công thức mới</h1>
      {fromSkin ? (
        <p className="notice">
          Bản nháp được điền sẵn từ khung gợi ý cho hồ sơ da <strong>{profile.name}</strong>. Khung chưa được kiểm nghiệm: xem lại tỉ lệ, cảnh báo và
          đổi tên trước khi lưu. Chưa có gì được lưu cho tới khi bạn bấm lưu. <Link href="/my/skin">Quay lại hồ sơ da</Link>
        </p>
      ) : hs ? (
        <p className="notice">Không tìm thấy hồ sơ da này, hoặc hồ sơ chưa chọn vấn đề da nào. Bạn vẫn có thể soạn từ đầu.</p>
      ) : null}
      <p className="muted">
        Công thức được lưu dưới dạng nháp, chỉ bạn và điều hành viên thấy. Khi bấm “Gửi duyệt”, hệ thống tự kiểm tra tổng 100%,
        chất bảo quản, pH và giới hạn pháp lý EU/ASEAN. Bằng việc đăng, bạn đồng ý chia sẻ công thức theo giấy phép CC BY-SA 4.0.
      </p>
      <RecipeEditor initial={fromSkin ? skeletonToEditor(profile) : emptyRecipe()} {...options} />
    </>
  )
}
