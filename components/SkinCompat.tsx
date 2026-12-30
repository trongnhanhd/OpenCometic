import { SKIN_TYPE, label } from '@/lib/labels'
import { SKIN_METHOD_VI, verdictClass, type SkinReason, type SkinScore } from '@/lib/skin'
import Icon from '@/components/Icon'

function Reasons({ items, sign }: { items: SkinReason[]; sign: '+' | '−' }) {
  if (!items.length) return null
  return (
    <ul className={`fit-reasons ${sign === '+' ? 'pro' : 'con'}`}>
      {items.slice(0, 3).map((x) => (
        <li key={x.label}>
          {sign} {x.label}{x.names ? <span className="muted"> ({x.names})</span> : null}
        </li>
      ))}
    </ul>
  )
}

/** Bảng độ tương thích của công thức với từng loại da (tính tự động trong cơ sở dữ liệu). */
export type FeedbackSummary = { skin_type: string; good: number; neutral: number; bad: number }

export default function SkinCompat({ scores, declared, feedback = [] }: { scores: SkinScore[]; declared: string[]; feedback?: FeedbackSummary[] }) {
  const fb = new Map(feedback.map((f) => [f.skin_type, f]))
  if (!scores.length) return null
  const best = [...scores].sort((a, b) => b.score - a.score)[0]
  return (
    <section id="loai-da" className="skin-compat">
      <h2>Độ tương thích với loại da</h2>
      <p className="small">
        Hợp nhất với <strong>{label(SKIN_TYPE, best.skin_type).toLowerCase()}</strong> ({best.score}/100).
        {declared.length > 0 && <> Tác giả đề xuất cho: {declared.map((s) => label(SKIN_TYPE, s) || s).join(', ').toLowerCase()}.</>}
      </p>
      <div className="fit-list">
        {scores.map((s) => (
          <details key={s.skin_type} className="fit-row">
            <summary>
              <span className="fit-name">{label(SKIN_TYPE, s.skin_type)}</span>
              <span className="fit-bar" aria-hidden="true"><span className={verdictClass(s.score)} style={{ width: `${s.score}%` }} /></span>
              <span className="fit-score">{s.score}</span>
              <span className={`fit-verdict ${verdictClass(s.score)}`}>
                {s.verdict}
                {fb.get(s.skin_type) && <span className="muted"> · <Icon name="person" /> {fb.get(s.skin_type)!.good}/{fb.get(s.skin_type)!.good + fb.get(s.skin_type)!.neutral + fb.get(s.skin_type)!.bad} hợp</span>}
              </span>
            </summary>
            {fb.get(s.skin_type) && (
              <p className="small fit-users">
                Người dùng {label(SKIN_TYPE, s.skin_type).toLowerCase()} ghi nhận: {fb.get(s.skin_type)!.good} hợp · {fb.get(s.skin_type)!.neutral} bình thường · {fb.get(s.skin_type)!.bad} không hợp
              </p>
            )}
            <Reasons items={s.pros} sign="+" />
            <Reasons items={s.cons} sign="−" />
            {!s.pros.length && !s.cons.length && <p className="muted small">Không có thành phần tác động đáng kể với loại da này.</p>}
          </details>
        ))}
      </div>
      <p className="muted small">{SKIN_METHOD_VI}</p>
    </section>
  )
}
