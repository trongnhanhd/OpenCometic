'use client'

import Link from '@/components/Link'
import { useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react'
import { saveSkinQuiz } from '@/app/skin-match/actions'
import Icon from '@/components/Icon'
import { SKIN_TYPE } from '@/lib/labels'
import type { MySkin } from '@/lib/my-skin'
import { cleanQuiz, QUICK_NOTES, QUIZ_EVENT, QUIZ_TYPES, quizProfile, recallQuiz, rememberQuiz, SKIN_STORAGE, type Quiz } from '@/lib/skin-quiz'
import { rankArgs } from '@/lib/skin-rank'
import type { ProfileInput } from '@/lib/skin-research'

type SkinContext = {
  /** null khi chưa chọn làn da */
  profile: ProfileInput | null
  skinType: string | null
  concerns: string[]
  /** Mã chất cần tránh và tên chất tự ghi, đúng dạng p_user_avoid_tags của search_recipes */
  avoidTags: string[]
  /** Tên hồ sơ đã lưu của thành viên; null khi là lựa chọn của khách */
  name: string | null
  /** Làn da vừa đổi, máy chủ đang chấm lại các thẻ */
  updating: boolean
  /** Mở hộp chọn loại da nhanh */
  openPicker: () => void
}

const Context = createContext<SkinContext>({ profile: null, skinType: null, concerns: [], avoidTags: [], name: null, updating: false, openPicker: () => {} })

/** Làn da của người đang xem, dùng chung cho mọi trang */
export const useSkinProfile = () => useContext(Context)

/**
 * Giữ làn da của người xem ở khung ngoài cùng của trang, nên chuyển trang không phải đọc lại.
 *   thành viên  hồ sơ da mặc định trong Supabase, máy chủ đọc sẵn (`initial`) và gửi lại khi hồ sơ đổi
 *   khách       lựa chọn trong localStorage; cookie đi kèm để máy chủ chấm sẵn các thẻ
 */
export default function SkinProfileProvider({ initial, loggedIn, children }: { initial: MySkin | null; loggedIn: boolean; children: ReactNode }) {
  const router = useRouter()
  const [local, setLocal] = useState<MySkin | null | undefined>(undefined)
  const [updating, start] = useTransition()
  const [open, setOpen] = useState(false)
  const saved = initial?.name != null
  const skin = saved || local === undefined ? initial : local

  const apply = useCallback((q: Quiz | null) => {
    setLocal(q && { profile: quizProfile(q), name: null })
    start(() => router.refresh())
  }, [router])

  useEffect(() => {
    if (saved) return
    const onChange = (e: Event) => apply((e as CustomEvent<Quiz | null>).detail)
    // Đổi ở thẻ khác của trình duyệt
    const onStorage = (e: StorageEvent) => { if (e.key === SKIN_STORAGE) apply(recallQuiz()) }
    window.addEventListener(QUIZ_EVENT, onChange)
    window.addEventListener('storage', onStorage)
    return () => { window.removeEventListener(QUIZ_EVENT, onChange); window.removeEventListener('storage', onStorage) }
  }, [saved, apply])

  // Khách chọn làn da trước khi có cookie, hoặc cookie đã hết hạn: ghi lại để máy chủ biết
  useEffect(() => {
    if (initial || loggedIn) return
    const old = recallQuiz()
    if (old) rememberQuiz(old)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ xét một lần khi mở trang
  }, [])

  const openPicker = useCallback(() => setOpen(true), [])
  const value = useMemo<SkinContext>(() => {
    const p = skin?.profile ?? null
    return { profile: p, skinType: p?.skin_type ?? null, concerns: p?.concerns ?? [], avoidTags: p ? rankArgs(p).p_avoid_tags : [], name: skin?.name ?? null, updating, openPicker }
  }, [skin, updating, openPicker])

  return (
    <Context.Provider value={value}>
      {children}
      {open && <SkinPicker loggedIn={loggedIn} onClose={() => setOpen(false)} />}
    </Context.Provider>
  )
}

/** Hộp chọn nhanh: một loại da, thêm vài điều cần lưu ý nếu có */
function SkinPicker({ loggedIn, onClose }: { loggedIn: boolean; onClose: () => void }) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  const [pending, start] = useTransition()
  useEffect(() => { dialog.current?.showModal() }, [])

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const q = cleanQuiz({ st: d.get('st'), c: d.getAll('c'), av: d.getAll('av'), pref: d.getAll('pref') })
    if (!q) return
    if (!loggedIn) {
      rememberQuiz(q)
      return dialog.current?.close()
    }
    setError('')
    start(async () => {
      const r = await saveSkinQuiz(q).catch(() => ({ error: 'Chưa lưu được. Hãy kiểm tra mạng rồi thử lại.' }))
      if (r.error) return setError(r.error)
      router.refresh()
      dialog.current?.close()
    })
  }

  return (
    <dialog ref={dialog} className="skin-pick" aria-labelledby="chon-lan-da" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      <form onSubmit={submit} aria-busy={pending}>
        <header>
          <div>
            <h2 id="chon-lan-da">Da bạn thuộc loại nào?</h2>
            <p className="small muted m-0">Mất khoảng 10 giây. Mỗi công thức sẽ hiện mức hợp với da bạn.</p>
          </div>
          <button type="button" className="icon-btn" onClick={() => dialog.current?.close()} aria-label="Đóng"><Icon name="close" /></button>
        </header>
        <div className="skin-pick-types" role="radiogroup" aria-labelledby="chon-lan-da">
          {QUIZ_TYPES.map((t) => (
            <label key={t.code} className="tile-opt">
              <input type="radio" name="st" value={t.code} required />
              <span className="tile-body"><strong>{SKIN_TYPE[t.code]}</strong><span className="tiny muted">{t.hint}</span></span>
            </label>
          ))}
        </div>
        <fieldset className="plain-fieldset">
          <legend className="small">Có điều gì cần lưu ý? <span className="muted">Không bắt buộc</span></legend>
          <div className="check-chips">
            {QUICK_NOTES.map((x) => (
              <label key={x.code} className="check-chip"><input type="checkbox" name={x.field} value={x.code} /><span>{x.label}</span></label>
            ))}
          </div>
        </fieldset>
        {error && <p className="notice err small m-0" role="alert">{error}</p>}
        <div className="row wrap skin-pick-foot">
          <button className="btn pill" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Xem độ hợp da'}</button>
          <span className="tiny muted">{loggedIn ? 'Lưu vào hồ sơ da của bạn.' : 'Nhớ trên trình duyệt này.'} <Link href="/skin-match" prefetch={false} onClick={() => dialog.current?.close()}>Chọn kỹ hơn</Link></span>
        </div>
      </form>
    </dialog>
  )
}
