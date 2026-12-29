'use client'

import Link from '@/components/Link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition, type FormEvent } from 'react'
import Icon from '@/components/Icon'
import { saveSkinQuiz } from '@/app/skin-match/actions'
import { AVOID, CLIMATE_ZONE, SENSITIVITY, SKIN_TYPE } from '@/lib/labels'
import { EXCLUDES, GOALS, MAX_GOALS, QUIZ_TYPES, cleanQuiz, quizQuery, recallQuiz, rememberQuiz, type Quiz } from '@/lib/skin-quiz'

const readForm = (f: HTMLFormElement) => {
  const d = new FormData(f)
  return cleanQuiz({ st: d.get('st'), c: d.getAll('c'), av: d.getAll('av'), pref: d.getAll('pref'), sens: d.get('sens'), cz: d.get('cz'), avt: d.get('avt') })
}

/**
 * Bộ chọn 3 bước. Là form GET thật nên vẫn chạy khi chưa có JavaScript; có JavaScript thì:
 *   - khách: lưu lựa chọn trên trình duyệt, lần sau mở trang là có kết quả ngay
 *   - thành viên: ghi vào hồ sơ da rồi xếp hạng theo hồ sơ
 */
export default function SkinQuiz({ value, loggedIn, profileId, ready }: {
  value: Quiz | null; loggedIn: boolean; profileId?: string; /** Trang đã có kết quả cho một làn da */ ready: boolean
}) {
  const router = useRouter()
  const [goals, setGoals] = useState(value?.c ?? [])
  const [error, setError] = useState('')
  const [pending, start] = useTransition()

  // Mở trang trống: khách lấy lại lựa chọn cũ; người vừa đăng nhập mà chưa có hồ sơ thì chuyển lựa chọn cũ thành hồ sơ
  useEffect(() => {
    if (ready) return
    const old = recallQuiz()
    if (!old) return
    if (!loggedIn) router.replace(`/skin-match?${quizQuery(old)}`)
    else start(async () => {
      const r = await saveSkinQuiz(old)
      if (r.error) return setError(r.error)
      rememberQuiz(null)
      router.refresh()
    })
  }, [ready, loggedIn, router])

  const submit = (e: FormEvent<HTMLFormElement>) => {
    const tryOnly = (e.nativeEvent as SubmitEvent).submitter?.dataset.try === '1'
    const q = readForm(e.currentTarget)
    if (!q) return
    e.preventDefault()
    // Hồ sơ cũ có thể đang có nhiều mục tiêu hơn: để người dùng tự bỏ, không tự cắt
    if (goals.length > MAX_GOALS) return setError(`Chỉ chọn tối đa ${MAX_GOALS} mục tiêu. Hãy bỏ bớt ${goals.length - MAX_GOALS} mục tiêu ở bước 2.`)
    setError('')
    if (!loggedIn) rememberQuiz(q)
    start(async () => {
      if (!loggedIn || tryOnly) return router.push(`/skin-match?${quizQuery(q)}#ket-qua`)
      const r = await saveSkinQuiz(q, profileId)
      if (r.error) return setError(r.error)
      router.push(`/skin-match?hs=${r.id}#ket-qua`)
      router.refresh()
    })
  }
  const other = Object.entries(AVOID).filter(([k]) => !EXCLUDES.some((x) => x.code === k))

  return (
    <form method="get" action="/skin-match" className="skin-quiz" onSubmit={submit} aria-busy={pending}>
      <fieldset>
        <legend><span className="quiz-no">1</span> Loại da nền</legend>
        <p className="small muted">Rửa mặt, để khoảng một giờ không thoa gì, rồi chọn mô tả giống da bạn nhất.</p>
        <div className="quiz-types">
          {QUIZ_TYPES.map((t) => (
            <label key={t.code} className="tile-opt">
              <input type="radio" name="st" value={t.code} required defaultChecked={value?.st === t.code} />
              <span className="tile-body"><strong>{SKIN_TYPE[t.code]}</strong><span className="tiny muted">{t.hint}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend><span className="quiz-no">2</span> Mục tiêu cải thiện <span className="small muted" aria-live="polite">chọn tối đa {MAX_GOALS} ({goals.length}/{MAX_GOALS})</span></legend>
        <div className="check-chips roomy">
          {GOALS.map((g) => {
            const on = goals.includes(g.code)
            return (
              <label key={g.code} className="check-chip">
                <input type="checkbox" name="c" value={g.code} checked={on} disabled={!on && goals.length >= MAX_GOALS}
                  onChange={() => setGoals(on ? goals.filter((x) => x !== g.code) : [...goals, g.code])} />
                <span>{g.label}</span>
              </label>
            )
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend><span className="quiz-no">3</span> Loại trừ <span className="small muted">không bắt buộc</span></legend>
        <div className="check-chips roomy">
          {EXCLUDES.map((x) => (
            <label key={x.code} className="check-chip warn">
              <input type="checkbox" name={x.field} value={x.code} defaultChecked={value?.[x.field].includes(x.code)} /><span>{x.label}</span>
            </label>
          ))}
        </div>
        {loggedIn && profileId ? (
          <>
          {/* Phần không hỏi ở đây vẫn đi theo, để “Chỉ thử” không bỏ sót chất dị ứng */}
          {value?.av.filter((c) => other.some(([k]) => k === c)).map((c) => <input key={c} type="hidden" name="av" value={c} />)}
          {(['avt', 'sens', 'cz'] as const).map((k) => value?.[k] && <input key={k} type="hidden" name={k} value={value[k]} />)}
          <p className="small muted mb-0">Dị ứng khác, độ nhạy cảm, khí hậu, mang thai: sửa trong <Link href={`/my/skin#hs-${profileId}`}>hồ sơ da đầy đủ</Link>.</p>
          </>
        ) : (
          <details className="quiz-more">
            <summary className="small">Thêm chi tiết: chất khác cần tránh, độ nhạy cảm, khí hậu</summary>
            <div className="check-chips">
              {other.map(([k, v]) => <label key={k} className="check-chip warn"><input type="checkbox" name="av" value={k} defaultChecked={value?.av.includes(k)} /><span>{v.label}</span></label>)}
            </div>
            <div className="field-grid">
              <label>Chất khác, cách nhau bằng dấu phẩy<br /><input name="avt" maxLength={300} defaultValue={value?.avt ?? ''} placeholder="hoa cúc, dầu mè" /></label>
              <label>Độ nhạy cảm<br /><select name="sens" defaultValue={value?.sens ?? 'low'}>{Object.entries(SENSITIVITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label>Khí hậu<br /><select name="cz" defaultValue={value?.cz ?? ''}><option value="">Không rõ</option>{Object.entries(CLIMATE_ZONE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            </div>
          </details>
        )}
      </fieldset>
      {error && <p className="notice err small" role="alert">{error}</p>}
      <div className="row quiz-foot">
        <button className="btn pill" type="submit" disabled={pending}><Icon name="monitoring" /> {pending ? 'Đang xếp hạng…' : loggedIn ? 'Lưu và xếp hạng' : 'Xếp hạng cho da tôi'}</button>
        {loggedIn && <button className="btn secondary pill" type="submit" data-try="1" disabled={pending}>Chỉ thử, không lưu</button>}
        <span className="tiny muted">{loggedIn ? 'Lựa chọn được lưu vào hồ sơ da của bạn.' : <>Lưu trên trình duyệt này. <Link href="/login?next=/skin-match">Đăng nhập</Link> để lưu vào hồ sơ da.</>}</span>
      </div>
    </form>
  )
}
