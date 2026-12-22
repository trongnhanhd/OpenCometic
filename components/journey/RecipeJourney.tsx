import { loadJourneys } from '@/lib/journey-load'
import { getViewer } from '@/lib/supabase/server'
import JourneyBar from './JourneyBar'
import JourneyMap from './JourneyMap'

/**
 * Bản đồ của một công thức đã lưu, chỉ hiện với chính người soạn: hàng chặng ở đầu trang và thanh việc tiếp theo ở cuối màn hình.
 * bar=false ở trang làm từng bước, nơi mỗi bước đã có nút riêng.
 */
export default async function RecipeJourney({ slug, bar = true }: { slug: string | null | undefined; bar?: boolean }) {
  if (!slug) return null
  const { supabase, user } = await getViewer()
  if (!user) return null
  const { data: r } = await supabase.from('recipes').select('id, slug, status, author_id').eq('slug', slug).maybeSingle()
  if (!r || r.author_id !== user.id) return null
  const journey = (await loadJourneys(supabase, user.id, [r], true)).get(r.id)
  if (!journey) return null
  return (
    <>
      <div className="jline no-print"><JourneyMap stops={journey.stops} layout="line" /></div>
      {bar && <JourneyBar journey={journey} />}
    </>
  )
}
