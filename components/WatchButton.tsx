import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { unwatchIngredient, watchIngredient } from '@/app/my/watches/actions'

/** Nút theo dõi nguyên liệu (báo giảm giá, tin chia lẻ / mua chung gần bạn) */
export default function WatchButton({ ingredientId, watching, signedIn, back }: { ingredientId: string; watching: boolean; signedIn: boolean; back: string }) {
  if (!signedIn) {
    return <Link className="btn secondary pill small-btn" href={`/login?next=${encodeURIComponent(back)}`}><Icon name="notifications" /> Theo dõi</Link>
  }
  return (
    <form action={watching ? unwatchIngredient : watchIngredient} className="watch-form">
      <input type="hidden" name="ingredient_id" value={ingredientId} />
      <input type="hidden" name="back" value={back} />
      <button className={`btn pill small-btn${watching ? ' secondary' : ''}`} type="submit" title="Báo khi giá giảm hoặc có người gần bạn chia lẻ, mua chung">
        <Icon name="notifications" fill={watching} /> {watching ? 'Đang theo dõi' : 'Theo dõi giá và nguồn'}
      </button>
    </form>
  )
}
