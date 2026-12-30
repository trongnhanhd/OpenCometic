'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { confirmLead, reopenGift, resendCode, submitLead } from '@/app/dat-cong-thuc-mien-phi/actions'
import CodeForm from '@/components/auth/CodeForm'
import MailLink from '@/components/auth/MailLink'
import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { adsContext, adsTrack } from '@/lib/ads-client'
import { CONSENT, SEGMENTS, SEGMENT_KEYS, TIKTOK_EVENT, eventId, pickSlug, type Answers, type FormulaCard, type Segment } from '@/lib/campaign'
import { emailHint } from '@/lib/email-hint'
import { SKIN_TYPE } from '@/lib/labels'
import { recallQuiz, rememberQuiz } from '@/lib/skin-quiz'
import { visitSource } from '@/lib/ux-record'
import NextSteps, { type YearPlan } from './NextSteps'

type Done = { id: string; segment: Segment; slug: string; skin: string | null; email: string; name: string; view: ReactNode; verified: boolean; sent: boolean }
type Props = {
  /** nhóm và câu trả lời đã ghi sẵn trên liên kết: không hỏi lại */
  segment: Segment | null; preset: Answers
  cards: Record<string, FormulaCard>
  plan: YearPlan | null; zalo: string | null; premium: boolean
  /** email của tài khoản đang đăng nhập */
  account: { email: string; name: string } | null
}

const KEEP = 'oc-nhan'
const KEEP_MS = 3_600_000
type Kept = Omit<Done, 'view' | 'verified'> & { at: number }
const readKept = (): Kept | null => { try { const k = JSON.parse(localStorage.getItem(KEEP) ?? 'null') as Kept | null; return k && Date.now() - k.at < KEEP_MS ? k : null } catch { return null } }
const writeKept = (k: Omit<Kept, 'at'> | null) => { try { if (k) localStorage.setItem(KEEP, JSON.stringify({ ...k, at: Date.now() })); else localStorage.removeItem(KEEP) } catch { /* chế độ riêng tư: chỉ mất phần mở lại */ } }

/**
 * Biểu mẫu ba bước của trang nhận công thức: nhu cầu, vài câu hỏi (mỗi lúc một câu, chọn là sang câu sau), rồi tên và email.
 * Gửi xong công thức hiện ngay tại chỗ; mã trong email để giữ công thức trong tài khoản, không chặn việc xem.
 */
export default function LeadForm({ segment: first, preset, cards, plan, zalo, premium, account }: Props) {
  const router = useRouter()
  const [segment, setSegment] = useState<Segment | null>(first)
  const [answers, setAnswers] = useState<Answers>(preset)
  const [skip, setSkip] = useState(true)
  const [at, setAt] = useState(first ? 1 : 0)
  const [form, setForm] = useState({ name: account?.name ?? '', email: account?.email ?? '', phone: '', save: false, contact: false })
  const [bad, setBad] = useState<{ field: string; error: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  const [askCode, setAskCode] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const trap = useRef<HTMLInputElement>(null)
  const moved = useRef(false)

  const questions = useMemo(() => (segment ? SEGMENTS[segment].questions.filter((q) => !(skip && Object.hasOwn(preset, q.key))) : []), [segment, skip, preset])
  const last = questions.length + 1
  // Chưa chọn nhu cầu thì chưa biết có mấy câu: lấy số nhiều nhất để vạch tiến độ không lùi lại
  const total = segment ? last + 1 : 5
  const question = segment && at >= 1 && at < last ? questions[at - 1] : null
  const contact = !!segment && at === last

  // Khách quay về từ hộp thư mà trang đã tải lại: mở lại đúng chỗ
  useEffect(() => {
    const k = readKept()
    if (!k || account) { if (account) writeKept(null); return }
    let live = true
    reopenGift(k.slug, k.skin).then((view) => { if (live && view) setDone((d) => d ?? { ...k, view, verified: false }) }).catch(() => {})
    return () => { live = false }
  }, [account])

  // Đổi bước hoặc vừa nhận công thức: đưa phần mới vào tầm mắt và cho trình đọc màn hình đọc tiêu đề
  const received = !!done
  useEffect(() => {
    if (!moved.current) return
    const el = box.current
    if (!el) return
    if (received || el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
    el.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true })
  }, [at, received])

  const go = (n: number) => { moved.current = true; setBad(null); setAt(n) }
  const choose = (s: Segment) => { if (s !== segment) { setAnswers({}); setSkip(false) } setSegment(s); go(1) }
  const answer = (key: string, code: string) => { setAnswers((a) => ({ ...a, [key]: code })); go(at + 1) }
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [k]: v }))
    if (bad?.field === k) setBad(null)
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || !segment) return
    setBusy(true)
    setBad(null)
    const r = await submitLead({ segment, answers, ...form, phone: segment === 'spa_brand' ? form.phone : '', contact: segment === 'spa_brand' && form.contact, channel: visitSource() }, trap.current?.value ?? '', adsContext())
      .catch(() => ({ ok: false as const, field: '', error: 'Mất kết nối. Hãy kiểm tra mạng rồi thử lại.' }))
    setBusy(false)
    if (!r.ok) {
      setBad(r)
      const i = questions.findIndex((q) => q.key === r.field)
      if (i >= 0) return go(i + 1)
      box.current?.querySelector<HTMLElement>(`[name="${r.field}"]`)?.focus()
      return
    }
    adsTrack(TIKTOK_EVENT.form, eventId(r.id, 'form'))
    if (r.skin && !recallQuiz()) rememberQuiz({ st: r.skin, c: [], av: [], pref: [] })
    const kept = { id: r.id, segment, slug: r.slug, skin: r.skin, email: r.email, name: r.name, sent: r.sent }
    if (!r.verified) writeKept(kept)
    moved.current = true
    setDone({ ...kept, view: r.view, verified: r.verified })
    if (r.verified) router.refresh()
  }
  const onVerified = useCallback(() => {
    writeKept(null)
    setDone((d) => d && { ...d, verified: true })
    // Dựng lại phần máy chủ: trên cùng thành đã đăng nhập, nút Pro mở được mã thanh toán
    router.refresh()
  }, [router])
  const again = () => { writeKept(null); setDone(null); setSegment(null); setAnswers({}); setSkip(false); go(0) }

  if (done) {
    const next = <NextSteps segment={done.segment} plan={plan} zalo={zalo} premium={premium} verified={done.verified} onAsk={() => { setAskCode((n) => n + 1); document.getElementById('ma')?.scrollIntoView({ block: 'center' }) }} />
    return (
      <div ref={box} className="cp-result" id="cong-thuc">
        <h2 tabIndex={-1} data-focus>Công thức của {done.name} đây</h2>
        {done.verified
          ? <p className="ok cp-done m-0" role="status"><Icon name="check_circle" /> <span>Đã giữ công thức trong tài khoản {done.email}. Công thức vẫn ở ngay bên dưới, và ở trang <Link href="/my">Của tôi</Link>.</span></p>
          : (
            <div className="card cp-code" id="ma">
              <div>
                <strong>Giữ công thức này trong tài khoản</strong>
                <p className="small m-0">{done.sent ? <>Mã vừa gửi tới <strong>{done.email}</strong>. Nhập mã ở đây, công thức vẫn mở.</> : <>Chưa gửi được mã tới <strong>{done.email}</strong>. Công thức vẫn mở bên dưới, hãy bấm Gửi lại mã sau một phút.</>}</p>
                {done.sent && <MailLink email={done.email} />}
              </div>
              <CodeForm key={askCode} focus={askCode > 0} verify={async (code) => {
                const problem = await confirmLead(done.email, code, done.id, adsContext())
                if (!problem) adsTrack(TIKTOK_EVENT.join, eventId(done.id, 'join'))
                return problem
              }} resend={() => resendCode(done.email, done.name)} onDone={onVerified} />
            </div>
          )}
        {/* Vừa xác nhận xong thì người xem đang đứng ở đầu trang và đã đọc công thức: lời mời lên ngay chỗ đó */}
        {done.verified && next}
        {done.view}
        {!done.verified && next}
        <p className="small"><button type="button" className="link-btn" onClick={again}><Icon name="replay" /> Nhận công thức khác</button></p>
      </div>
    )
  }

  const spa = segment === 'spa_brand'
  const card = segment ? cards[pickSlug(segment, answers)] : undefined
  const score = answers.da ? card?.scores[answers.da] : undefined
  const hint = emailHint(form.email)
  const err = (field: string) => bad?.field === field && <span className="error-text small" role="alert">{bad.error}</span>
  return (
    <div ref={box} className="card cp-form" id="nhan" data-step={at === 0 ? 'chon' : contact ? 'dien' : 'hoi'}>
      <div className="cp-bar">
        {at > 0 && <button type="button" className="icon-btn" onClick={() => go(at - 1)} aria-label="Quay lại câu trước"><Icon name="arrow_back" /></button>}
        <div className="cp-track" role="progressbar" aria-label="Tiến độ" aria-valuemin={1} aria-valuemax={total} aria-valuenow={at + 1}><span style={{ width: `${((at + 1) / total) * 100}%` }} /></div>
        <span className="small muted">{at + 1}/{total}</span>
      </div>

      {!segment || at === 0 ? (
        <div className="cp-step">
          <h2 tabIndex={-1} data-focus>Bạn thuộc nhóm nào?</h2>
          <div className="cp-tiles">
            {SEGMENT_KEYS.map((k) => (
              <button key={k} type="button" className="cp-tile" aria-pressed={segment === k} onClick={() => choose(k)}>
                <Icon name={SEGMENTS[k].icon} /><span><strong>{SEGMENTS[k].label}</strong><span className="small muted">{SEGMENTS[k].hint}</span></span>
              </button>
            ))}
          </div>
        </div>
      ) : question ? (
        <div className="cp-step">
          <h2 tabIndex={-1} data-focus>{question.label}</h2>
          {bad?.field === question.key && <p className="error-text small m-0" role="alert">{bad.error}</p>}
          <div className={`cp-tiles${question.options.some((o) => o.hint) ? '' : ' plain'}`}>
            {question.options.map((o) => (
              <button key={o.code} type="button" className="cp-tile" aria-pressed={answers[question.key] === o.code} onClick={() => answer(question.key, o.code)}>
                <span><strong>{o.label}</strong>{o.hint && <span className="small muted">{o.hint}</span>}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <form className="cp-step cp-contact" onSubmit={send} noValidate>
          <h2 tabIndex={-1} data-focus>Công thức đã sẵn sàng</h2>
          {card && (
            <div className="cp-peek">
              <strong>{card.name}</strong>
              <span className="small muted">{card.count} chất, mẻ {card.batch} g, {card.heat ? 'có đun' : 'không đun'}{score != null && <>. Hợp {SKIN_TYPE[answers.da]?.toLowerCase()} {score}/100</>}</span>
            </div>
          )}
          <label className="field"><span>Tên của bạn</span><input name="name" autoComplete="name" maxLength={80} value={form.name} onChange={set('name')} aria-invalid={bad?.field === 'name'} />{err('name')}</label>
          <label className="field"><span>Email để gửi mã giữ công thức</span>
            <input name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} value={form.email} onChange={set('email')} readOnly={!!account} aria-invalid={bad?.field === 'email'} />{err('email')}
          </label>
          {hint && <button type="button" className="link-btn small" onClick={() => setForm((f) => ({ ...f, email: hint }))}>Có phải là {hint}? Bấm để sửa</button>}
          {spa && <label className="field"><span>Số Zalo để chúng tôi nhắn lại</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={set('phone')} aria-invalid={bad?.field === 'phone'} />{err('phone')}</label>}
          <input ref={trap} name="website" className="cp-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <label className="check-line cp-agree"><input type="checkbox" name="save" checked={form.save} onChange={set('save')} /> <span>{CONSENT.save}</span></label>
          {err('save')}
          {spa && <label className="check-line cp-agree"><input type="checkbox" name="contact" checked={form.contact} onChange={set('contact')} /> <span>{CONSENT.contact}</span></label>}
          {err('contact')}
          {bad && !bad.field && <p className="error small m-0" role="alert">{bad.error}</p>}
          <button className="btn pill cp-send" type="submit" disabled={busy}>{busy ? 'Đang mở công thức…' : 'Xem công thức ngay'}</button>
          <p className="tiny muted m-0">Miễn phí, không cần thẻ. Bạn xoá thông tin bất cứ lúc nào. <a href="/privacy" target="_blank">Chính sách quyền riêng tư</a></p>
        </form>
      )}
    </div>
  )
}
