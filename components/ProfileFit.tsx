import Link from '@/components/Link'
import { CONCERN, SKIN_TYPE, label } from '@/lib/labels'
import { verdictClass } from '@/lib/skin'
import { setSkinFeedback } from '@/app/recipes/[slug]/actions'

export type Fit = { score: number; verdict: string; skin_score: number; matched: string[]; conflicts: string[] }
export type MyFeedback = { verdict: number; note: string | null; updated_at: string }
type ProfileLite = { id: string; name: string; skin_type: string; sensitivity: string; is_default: boolean }

export const FEEDBACK: Record<string, string> = { '1': 'Hợp với da tôi', '0': 'Bình thường', '-1': 'Không hợp' }

/** Ô "Hợp với da bạn?": chấm theo hồ sơ da đã chọn và cho người dùng ghi nhận sau khi dùng. */
export default function ProfileFit(props: {
  slug: string
  recipeId: string
  loggedIn: boolean
  canFeedback: boolean
  profiles: ProfileLite[]
  current: ProfileLite | null
  fit: Fit | null
  mine: MyFeedback | null
}) {
  const { slug, recipeId, loggedIn, canFeedback, profiles, current, fit, mine } = props
  return (
    <section id="hop-da" className="card profile-fit">
      <h3>Hợp với da bạn?</h3>
      {!loggedIn ? (
        <p className="small m-0">
          <Link href={`/login?next=/recipes/${slug}%23hop-da`}>Đăng nhập</Link> và lưu hồ sơ da để xem công thức này hợp với da bạn tới đâu.
        </p>
      ) : !current ? (
        <p className="small m-0">
          Lưu <Link href="/my/skin">hồ sơ da</Link> (loại da, độ nhạy cảm, vấn đề da, dị ứng) để xem công thức này hợp với da bạn tới đâu.
        </p>
      ) : (
        <>
          {profiles.length > 1 && (
            <nav className="row small region-tabs" aria-label="Chọn hồ sơ da">
              <span className="muted">Hồ sơ:</span>
              {profiles.map((p) => p.id === current.id ? (
                <strong key={p.id} className="badge" aria-current="true">{p.name}</strong>
              ) : (
                <Link key={p.id} href={`/recipes/${slug}?hs=${p.id}#hop-da`} scroll={false}>{p.name}</Link>
              ))}
            </nav>
          )}
          {!fit ? (
            <p className="muted small">Công thức nhóm tóc, môi hoặc chưa có thành phần nên chưa chấm theo hồ sơ da.</p>
          ) : (
            <>
              <p className="m-xs">
                <span className={`fit-big ${verdictClass(fit.score)}`}>{fit.score}</span>
                <span className={`fit-verdict ${verdictClass(fit.score)}`}> {fit.verdict}</span>
                <span className="muted small"> với hồ sơ “{current.name}” ({label(SKIN_TYPE, current.skin_type).toLowerCase()})</span>
              </p>
              <ul className="small tight-list">
                <li>Điểm theo loại da: {fit.skin_score}/100{current.sensitivity !== 'low' && ', đã pha thêm điểm da nhạy cảm theo mức nhạy cảm của bạn'}.</li>
                {fit.matched.length > 0 && <li className="ok-text">Hỗ trợ vấn đề da của bạn: {fit.matched.map((c) => label(CONCERN, c).toLowerCase()).join(', ')}.</li>}
                {fit.conflicts.map((c) => <li key={c} className="error-text"><strong>{c}.</strong></li>)}
              </ul>
              <p className="small m-xs">
                <Link href={`/lab?recipe=${encodeURIComponent(slug)}&hs=${current.id}`}>Xem biểu đồ phân tích và thử chỉnh tỷ lệ trong phòng pha chế</Link>
              </p>
            </>
          )}

          {canFeedback ? (
            <form action={setSkinFeedback} className="small fit-feedback">
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="recipe_id" value={recipeId} />
              <input type="hidden" name="profile_id" value={current.id} />
              <p className="mb-xs">
                {mine
                  ? <>Bạn đã ghi nhận: <strong>{FEEDBACK[String(mine.verdict)]}</strong>{mine.note && <span className="muted"> · “{mine.note}”</span>}</>
                  : 'Đã dùng thử? Cho biết công thức này có hợp với da bạn không:'}
              </p>
              <input name="note" maxLength={500} defaultValue={mine?.note ?? ''} placeholder="Ghi chú riêng (chỉ bạn xem), ví dụ: dùng 2 tuần, da mềm hơn" className="w-full mb-s" />
              <div className="row wrap-row">
                {(['1', '0', '-1'] as const).map((v) => [v, FEEDBACK[v]] as const).map(([v, t]) => (
                  <button key={v} type="submit" name="verdict" value={v} className={`btn secondary small${mine && String(mine.verdict) === v ? ' on' : ''}`}>{t}</button>
                ))}
                {mine && <button type="submit" name="verdict" value="" className="btn secondary danger small">Xoá ghi nhận</button>}
              </div>
              <p className="muted mt-xs">Ghi nhận được tổng hợp ẩn danh theo loại da để người khác tham khảo.</p>
            </form>
          ) : (
            <p className="muted small m-0">Ghi nhận hợp / không hợp mở khi công thức đã xuất bản.</p>
          )}
        </>
      )}
    </section>
  )
}
