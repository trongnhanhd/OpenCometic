import { stopIndex, STOPS, type Journey, type Task } from '@/lib/journey'
import { loadRecipeJourney } from '@/lib/journey-load'
import Link from '@/components/Link'
import Icon from '@/components/Icon'
import FinishForm from './FinishForm'
import JourneyBar from './JourneyBar'
import OwnMap from './OwnMap'

/**
 * Bản đồ của một công thức đã lưu, của mình hay của người khác: thanh việc ở cuối màn hình.
 * card: thêm khung việc tiếp theo ngay trong trang, cho trang cần chỉ rõ lối sang bước sau, chỉ với người soạn.
 * next: thay việc tiếp theo khi trang đang mở chính là nơi làm việc đó, để nút không dẫn về chỗ đang đứng.
 */
export default async function RecipeJourney({ slug, card = false, next }: { slug: string | null | undefined; card?: boolean; next?: Partial<Task> }) {
  if (!slug) return null
  const r = await loadRecipeJourney(slug)
  if (!r) return null
  const { foreign, journey: found } = r
  const task = next && found.task.stop === 'dossier' ? { ...found.task, ...next } : found.task
  const journey: Journey = { ...found, task, stops: found.stops.map((s) => (s.key === task.stop && task !== found.task ? { ...s, guide: task, tasks: [task] } : s)) }
  return (
    <>
      <OwnMap slug={foreign ? undefined : r.slug} />
      {card && !foreign && <NextCard journey={journey} />}
      <JourneyBar journey={journey} slug={r.slug} name={r.title} foreign={foreign} />
    </>
  )
}

export function NextCard({ journey: { task, alt, finished, rest } }: { journey: Journey }) {
  const at = stopIndex(task.stop)
  return (
    <section className={`next-stop no-print mb-m${rest ? '' : ' now'}`} aria-label="Việc tiếp theo">
      <Icon name={finished ? 'check_circle' : rest ? 'explore' : 'flag'} />
      <div>
        {!rest && <div className="small">Việc tiếp theo, bước {at + 1}/{STOPS.length}: {STOPS[at].title}</div>}
        <strong>{task.text}</strong>
        <div className="small muted">{task.why}</div>
      </div>
      <div className="row">
        {alt?.end ? <FinishForm slug={alt.end} text={alt.text} /> : alt && <Link className="btn secondary small pill" href={alt.href}>{alt.text}</Link>}
        {task.cta && task.href && <Link className="btn small pill" href={task.href}>{task.cta}</Link>}
      </div>
    </section>
  )
}
