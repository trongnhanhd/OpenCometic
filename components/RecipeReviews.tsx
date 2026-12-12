import Link from 'next/link'
import UserLink from '@/components/UserLink'
import { SKIN_TYPE } from '@/lib/labels'
import { deleteRating, moderateRating, rate } from '@/app/recipes/[slug]/actions'
import ReportButton from './ReportButton'
import HelpfulButton from './HelpfulButton'
import type { Helpful } from '@/lib/helpful'

export type RecipeReview = {
  user_id: string
  stars: number
  ease: number | null
  feel: number | null
  stability: number | null
  used_weeks: number | null
  skin_type: string | null
  body: string | null
  status: string
  created_at: string
  updated_at: string
  author: { display_name: string } | null
}
export type MyReview = Pick<RecipeReview, 'stars' | 'ease' | 'feel' | 'stability' | 'used_weeks' | 'skin_type' | 'body' | 'status'>
export type ReviewSummary = { avg_ease: number | null; avg_feel: number | null; avg_stability: number | null; review_count: number | null }

const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)
const one = (n: number | null | undefined) => (n == null ? null : Number(n).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }))

/**
 * Đánh giá công thức chi tiết: sao, tiêu chí (dễ làm, cảm giác trên da / tóc, độ ổn định), số tuần đã dùng,
 * loại da của người đánh giá, nhận xét. Lọc theo loại da; người đã ghi "đã làm thử" có nhãn riêng và được xếp trước.
 */
export default function RecipeReviews(props: {
  slug: string
  recipeId: string
  hairCare: boolean
  canReview: boolean
  loggedIn: boolean
  userId: string | null
  isStaff: boolean
  hasMade: boolean
  mine: MyReview | null
  reviews: RecipeReview[]
  makers: Set<string>
  summary: ReviewSummary | null
  avgStars: number | null
  ratingCount: number
  filterSkin: string | null
  helpful: Helpful
}) {
  const { slug, recipeId, hairCare, canReview, loggedIn, userId, isStaff, hasMade, mine, reviews, makers, summary, avgStars, ratingCount, helpful } = props
  const votes = (r: RecipeReview) => helpful.counts.get(`${recipeId}:${r.user_id}`) ?? 0
  const criteria = [
    { key: 'ease', label: 'Dễ làm' },
    { key: 'feel', label: hairCare ? 'Cảm giác trên tóc' : 'Cảm giác trên da' },
    { key: 'stability', label: 'Độ ổn định' },
  ] as const
  const filter = props.filterSkin && props.filterSkin in SKIN_TYPE ? props.filterSkin : null
  // Người đã làm thử lên trước, rồi nhận xét được nhiều người thấy hữu ích, rồi mới nhất
  const sorted = [...reviews]
    .filter((r) => !filter || r.skin_type === filter)
    .sort((a, b) => Number(makers.has(b.user_id)) - Number(makers.has(a.user_id)) || votes(b) - votes(a) || b.updated_at.localeCompare(a.updated_at))
  const skinCounts = new Map<string, number>()
  for (const r of reviews) if (r.skin_type && r.status === 'visible') skinCounts.set(r.skin_type, (skinCounts.get(r.skin_type) ?? 0) + 1)
  const skinAvg = (s: string) => {
    const list = reviews.filter((r) => r.skin_type === s && r.status === 'visible')
    return list.length ? list.reduce((t, r) => t + r.stars, 0) / list.length : null
  }

  return (
    <section id="danh-gia">
      <h3>Đánh giá</h3>
      {ratingCount > 0 ? (
        <p className="small">
          <span className="stars">{starText(Math.round(avgStars ?? 0))}</span> {one(avgStars)} / 5 từ {ratingCount} đánh giá
          {criteria.map((c) => {
            const v = summary?.[`avg_${c.key}` as const]
            return v != null ? <span key={c.key}> · {c.label}: {one(v)}</span> : null
          })}
        </p>
      ) : (
        <p className="muted small">Chưa có đánh giá.</p>
      )}
      {skinCounts.size > 0 && (
        <div className="chips">
          <Link className={`chip${!filter ? ' active' : ''}`} href={`/recipes/${slug}#danh-gia`}>Mọi loại da</Link>
          {[...skinCounts.entries()].map(([s, n]) => (
            <Link key={s} className={`chip${filter === s ? ' active' : ''}`} href={`/recipes/${slug}?rv=${s}#danh-gia`}>
              {SKIN_TYPE[s]}: {one(skinAvg(s))}★ ({n})
            </Link>
          ))}
        </div>
      )}

      {canReview && (
        <form action={rate} className="card" style={{ margin: '0.6rem 0' }}>
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="recipe_id" value={recipeId} />
          <strong>{mine ? 'Sửa đánh giá của bạn' : 'Đánh giá của bạn'}</strong>
          {mine?.status === 'hidden' && <span className="muted small"> · đánh giá này đang bị điều hành viên ẩn</span>}
          <div className="review-criteria">
            <label>Tổng thể
              <select name="stars" defaultValue={String(mine?.stars ?? 5)}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}
              </select>
            </label>
            {criteria.map((c) => (
              <label key={c.key}>{c.label}
                <select name={c.key} defaultValue={mine?.[c.key] != null ? String(mine[c.key]) : ''}>
                  <option value="">Không chấm</option>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            ))}
            <label>Đã dùng
              <input name="used_weeks" type="number" min={0} max={104} defaultValue={mine?.used_weeks ?? ''} style={{ width: 70 }} /> tuần
            </label>
            {!hairCare && (
              <label>Loại da của bạn
                <select name="skin_type" defaultValue={mine?.skin_type ?? ''}>
                  <option value="">Không ghi</option>
                  {Object.entries(SKIN_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
            )}
          </div>
          <textarea name="body" maxLength={4000} defaultValue={mine?.body ?? ''} placeholder="Nhận xét: kết cấu, cảm giác sau khi dùng, có tách lớp / đổi mùi sau vài tuần không… (tuỳ chọn)" />
          <p className="muted small" style={{ margin: '0.3rem 0' }}>
            {hasMade ? 'Bạn đã ghi “đã làm thử”: đánh giá của bạn có nhãn này và được xếp trước.' : 'Ghi “Tôi đã làm thử” bên dưới để đánh giá có nhãn “Đã làm thử” và được xếp trước.'}
          </p>
          <div className="row">
            <button className="btn small" type="submit">{mine ? 'Lưu thay đổi' : 'Gửi đánh giá'}</button>
          </div>
        </form>
      )}
      {canReview && mine && (
        <form action={deleteRating} className="small">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="recipe_id" value={recipeId} />
          <button className="btn secondary small" type="submit">Xoá đánh giá của tôi</button>
        </form>
      )}
      {!loggedIn && <p className="small"><Link href={`/login?next=/recipes/${slug}`}>Đăng nhập</Link> để đánh giá công thức.</p>}

      {sorted.filter((r) => r.body || r.ease || r.feel || r.stability || r.user_id === userId || isStaff).map((r) => (
        <div key={r.user_id} className={`comment ${r.status === 'hidden' ? 'hidden' : ''}`}>
          <div className="small">
            <strong><UserLink id={r.user_id} name={r.author?.display_name} /></strong> <span className="stars">{starText(r.stars)}</span>
            {makers.has(r.user_id) && <span className="chip" style={{ marginLeft: '0.3rem' }}>Đã làm thử</span>}
            {r.skin_type && <span className="muted"> · {SKIN_TYPE[r.skin_type] ?? r.skin_type}</span>}
            {r.used_weeks != null && <span className="muted"> · dùng {r.used_weeks} tuần</span>}
            <span className="muted"> · {new Date(r.updated_at).toLocaleDateString('vi-VN')}{r.status === 'hidden' && ' · đã ẩn'}</span>
          </div>
          {criteria.some((c) => r[c.key] != null) && (
            <div className="small muted">{criteria.filter((c) => r[c.key] != null).map((c) => `${c.label}: ${r[c.key]}/5`).join(' · ')}</div>
          )}
          {r.body && <div className="prewrap">{r.body}</div>}
          {r.body && r.status === 'visible' && (
            <HelpfulButton type="rating" id={`${recipeId}:${r.user_id}`} back={`/recipes/${slug}#danh-gia`} count={votes(r)}
              voted={helpful.mine.has(`${recipeId}:${r.user_id}`)} canVote={loggedIn && userId !== r.user_id} />
          )}
          {loggedIn && userId !== r.user_id && r.status === 'visible' && r.body && (
            <ReportButton type="rating" id={`${recipeId}:${r.user_id}`} back={`/recipes/${slug}#danh-gia`} label="Báo cáo đánh giá" />
          )}
          {isStaff && (
            <form action={moderateRating} className="row small">
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="recipe_id" value={recipeId} />
              <input type="hidden" name="user_id" value={r.user_id} />
              <input type="hidden" name="status" value={r.status === 'hidden' ? 'visible' : 'hidden'} />
              <input name="note" placeholder="Lý do (tuỳ chọn)" style={{ width: 160 }} />
              <button className="btn secondary small" type="submit">{r.status === 'hidden' ? 'Hiện lại' : 'Ẩn'}</button>
            </form>
          )}
        </div>
      ))}
      {filter && sorted.length === 0 && <p className="muted small">Chưa có đánh giá từ người có {SKIN_TYPE[filter].toLowerCase()}.</p>}
    </section>
  )
}
