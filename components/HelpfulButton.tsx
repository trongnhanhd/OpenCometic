import { toggleHelpful } from '@/app/votes/actions'
import Icon from '@/components/Icon'

/** Nút "Hữu ích" cho nhận xét; tác giả nhận xét và khách chỉ thấy số bình chọn. */
export default function HelpfulButton(props: { type: 'rating' | 'ingredient_review'; id: string; back: string; count: number; voted: boolean; canVote: boolean }) {
  const { type, id, back, count, voted, canVote } = props
  if (!canVote) return count > 0 ? <span className="muted small"><Icon name="thumb_up" /> {count} người thấy hữu ích</span> : null
  return (
    <form action={toggleHelpful} className="helpful">
      <input type="hidden" name="entity_type" value={type} />
      <input type="hidden" name="entity_id" value={id} />
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="on" value={voted ? '0' : '1'} />
      <button className={`btn secondary small${voted ? ' on' : ''}`} type="submit" aria-pressed={voted}>
        <Icon name="thumb_up" fill={voted} /> Hữu ích{count > 0 ? ` (${count})` : ''}
      </button>
    </form>
  )
}
