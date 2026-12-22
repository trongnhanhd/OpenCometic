import type { Journey, Task } from '@/lib/journey'
import { loadJourneys } from '@/lib/journey-load'
import { getViewer } from '@/lib/supabase/server'
import Link from 'next/link'
import Icon from '@/components/Icon'
import JourneyBar from './JourneyBar'
import JourneyMap from './JourneyMap'
import OwnMap from './OwnMap'

/**
 * Bản đồ của một công thức đã lưu, chỉ hiện với chính người soạn: hàng chặng ở đầu trang và thanh việc tiếp theo ở cuối màn hình.
 * card: thêm khung việc tiếp theo ngay trong trang, cho trang cần chỉ rõ lối sang chặng sau.
 * next: thay việc tiếp theo khi trang đang mở chính là nơi làm việc đó, để nút không dẫn về chỗ đang đứng.
 * bar=false ở trang đã có nút riêng cho việc tiếp theo (làm từng bước, hoàn thành): chỉ còn nút nhỏ mở bản đồ.
 */
export default async function RecipeJourney({ slug, bar = true, card = false, next }: { slug: string | null | undefined; bar?: boolean; card?: boolean; next?: Partial<Task> }) {
  if (!slug) return null
  const { supabase, user } = await getViewer()
  if (!user) return null
  const { data: r } = await supabase.from('recipes').select('id, slug, status, author_id').eq('slug', slug).maybeSingle()
  if (!r || r.author_id !== user.id) return null
  const found = (await loadJourneys(supabase, user.id, [r], true)).get(r.id)
  if (!found) return null
  const task = next && found.task.stop === 'dossier' ? { ...found.task, ...next } : found.task
  const journey: Journey = { ...found, task, stops: found.stops.map((s) => (s.key === task.stop ? { ...s, guide: task } : s)) }
  return (
    <>
      <OwnMap slug={r.slug} />
      <div className="jline no-print"><JourneyMap stops={journey.stops} layout="line" /></div>
      {card && <NextCard journey={journey} />}
      <JourneyBar journey={journey} pill={!bar} />
    </>
  )
}

export function NextCard({ journey: { task, alt, finished } }: { journey: Journey }) {
  return (
    <section className="next-stop no-print mb-m" aria-label="Việc tiếp theo">
      <Icon name={finished ? 'check_circle' : 'explore'} />
      <div>
        <strong>{task.text}</strong>
        <div className="small muted">{task.why}</div>
      </div>
      <div className="row">
        {alt && <Link className="btn secondary small pill" href={alt.href}>{alt.text}</Link>}
        {task.cta && task.href && <Link className="btn small pill" href={task.href}>{task.cta}</Link>}
      </div>
    </section>
  )
}
