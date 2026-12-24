import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadEditorOptions, usedIds } from '@/lib/editor-data'
import { emptyRecipe } from '@/lib/editor'
import { skeletonToEditor } from '@/lib/skeleton-draft'
import { labToEditor } from '@/lib/lab-draft'
import { decodeRows } from '@/lib/lab'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import RecipeEditor from '@/components/RecipeEditor'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tạo công thức' }

export default async function NewRecipePage({ searchParams }: { searchParams: Promise<{ hs?: string; lab?: string; pt?: string; ph?: string }> }) {
  const { hs, lab, pt, ph } = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  if (!user) {
    const q = new URLSearchParams(Object.entries({ hs, lab, pt, ph }).filter((e): e is [string, string] => !!e[1])).toString()
    redirect(`/login?next=${encodeURIComponent(q ? `/recipes/new?${q}` : '/recipes/new')}`)
  }
  const labRows = decodeRows(lab)
  const [profile, labIngs] = await Promise.all([
    // RLS: chỉ chủ hồ sơ đọc được hồ sơ da của mình
    hs ? supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).eq('id', hs).maybeSingle().then((r) => r.data as SkinProfile | null) : null,
    labRows.length
      ? supabase.from('ingredients').select('id, name_vi, phase_hint, functions').in('id', labRows.map((r) => r.id))
          .then((r) => (r.data ?? []) as { id: string; name_vi: string; phase_hint: string | null; functions: string[] }[])
      : [],
  ])
  const phNum = ph != null && ph !== '' && Number.isFinite(Number(ph)) ? Number(ph) : null
  const fromLab = labIngs.length > 0
  const fromSkin = profile && profile.concerns.some((c) => c !== 'other')
  const initial = fromLab ? labToEditor(labRows, labIngs, pt === 'rinse_off' ? 'rinse_off' : 'leave_on', phNum) : fromSkin ? skeletonToEditor(profile) : emptyRecipe()
  const options = await loadEditorOptions(supabase, user.id, usedIds(initial))
  return (
    <>
      <header className="page-head">
        <h1>Tạo công thức</h1>
        <p className="lead">
          Đặt yêu cầu, chọn nguyên liệu, xem giá vốn rồi dựng bộ kit. Bản nháp chỉ bạn và điều hành viên thấy cho tới khi được duyệt.
          Đã có sẵn công thức? <Link href="/recipes/dong-gop">Dùng form đóng góp nhanh</Link>.
        </p>
      </header>
      {fromLab ? (
        <p className="notice">
          Bản nháp được điền sẵn từ <Link href={`/lab?f=${encodeURIComponent(lab ?? '')}&pt=${pt === 'rinse_off' ? 'rinse_off' : 'leave_on'}${phNum != null ? `&ph=${phNum}` : ''}`}>phòng pha chế</Link>,
          các nguyên liệu đã chia pha theo gợi ý pha. Xem lại thứ tự pha, các bước và đặt tên trước khi lưu. Chưa có gì được lưu cho tới khi bạn bấm lưu.
        </p>
      ) : fromSkin ? (
        <p className="notice">
          Bản nháp được điền sẵn từ khung gợi ý cho hồ sơ da <strong>{profile.name}</strong>. Khung chưa được kiểm nghiệm: xem lại tỷ lệ, cảnh báo và
          đổi tên trước khi lưu. Chưa có gì được lưu cho tới khi bạn bấm lưu. <Link href="/my/skin">Quay lại hồ sơ da</Link>
        </p>
      ) : hs ? (
        <p className="notice">Không tìm thấy hồ sơ da này, hoặc hồ sơ chưa chọn vấn đề da nào. Bạn vẫn có thể soạn từ đầu.</p>
      ) : null}
      <RecipeEditor
        initial={initial}
        {...options}
        isPro={isPremium}
      />
      <p className="muted small">
        Khi bấm “Gửi duyệt”, hệ thống kiểm tra đầy đủ cả giới hạn pháp lý EU/ASEAN. Bằng việc đăng, bạn đồng ý chia sẻ công thức theo giấy
        phép CC BY-SA 4.0.
      </p>
    </>
  )
}
