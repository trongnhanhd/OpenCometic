'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { confirmLead, confirmedByLink, resendCode, submitLead } from '@/app/dat-cong-thuc-mien-phi/actions'
import CodeForm from '@/components/auth/CodeForm'
import MailLink from '@/components/auth/MailLink'
import { useSignedInElsewhere } from '@/components/auth/useSignedInElsewhere'
import Icon from '@/components/Icon'
import { adsContext, adsIdentify, adsTrack } from '@/lib/ads-client'
import { CAMPAIGN_PATH, MAKER_DESK, SEGMENTS, SEGMENT_KEYS, TIKTOK_EVENT, adProps, cleanPhone, consentOf, eventId, needsPhone, pickSlug, type Answers, type FormulaCard, type Segment } from '@/lib/campaign'
import { emailHint } from '@/lib/email-hint'
import { SKIN_TYPE } from '@/lib/labels'
import { recallQuiz, rememberQuiz } from '@/lib/skin-quiz'
import { visitSource } from '@/lib/ux-record'

/** Đã điền xong, đang chờ mã trong thư */
type Wait = { id: string; segment: Segment; answers: Answers; email: string; name: string; sent: boolean }
type Props = {
  /** nhóm và câu trả lời đã ghi sẵn trên liên kết: không hỏi lại */
  segment: Segment | null; preset: Answers
  cards: Record<string, FormulaCard>
  /** email của tài khoản đang đăng nhập */
  account: { email: string; name: string } | null
}

const KEEP = 'oc-cho-ma'
// Mã trong thư dùng được một giờ
const KEEP_MS = 3_600_000
const readWait = (): Wait | null => { try { const k = JSON.parse(localStorage.getItem(KEEP) ?? 'null') as (Wait & { at: number }) | null; return k && Object.hasOwn(SEGMENTS, k.segment) && Date.now() - k.at < KEEP_MS ? k : null } catch { return null } }
const keepWait = (k: Wait | null) => { try { if (k) localStorage.setItem(KEEP, JSON.stringify({ ...k, at: Date.now() })); else localStorage.removeItem(KEEP) } catch { /* chế độ riêng tư: chỉ mất phần mở lại */ } }

/**
 * Biểu mẫu của trang nhận công thức: nhu cầu, vài câu hỏi (mỗi lúc một câu, chọn là sang câu sau), tên và email, rồi nhập mã trong thư.
 * Xác nhận email xong thì sang ?xong=1, nơi máy chủ mở công thức; chuyên gia, xưởng thì sang bàn làm việc để điền nốt hồ sơ. Người đã đăng nhập thì bỏ qua bước nhập mã.
 */
export default function LeadForm({ segment: first, preset, cards, account }: Props) {
  const router = useRouter()
  const [segment, setSegment] = useState<Segment | null>(first)
  const [answers, setAnswers] = useState<Answers>(preset)
  const [skip, setSkip] = useState(true)
  const [at, setAt] = useState(first ? 1 : 0)
  const [form, setForm] = useState({ name: account?.name ?? '', email: account?.email ?? '', phone: '', save: false, contact: false })
  const [bad, setBad] = useState<{ field: string; error: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState<Wait | null>(null)
  const [opening, startOpening] = useTransition()
  const [leaving, setLeaving] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const trap = useRef<HTMLInputElement>(null)
  const moved = useRef(false)

  const questions = useMemo(() => (segment ? SEGMENTS[segment].questions.filter((q) => !(skip && Object.hasOwn(preset, q.key))) : []), [segment, skip, preset])
  const last = questions.length + 1
  const asks = !!segment && needsPhone(segment)
  const say = segment && consentOf(segment)
  const question = segment && at >= 1 && at < last ? questions[at - 1] : null
  const contact = !!segment && at === last
  const confirming = !!wait && at > last
  // Chưa chọn nhu cầu thì chưa biết có mấy câu: lấy số nhiều nhất để vạch tiến độ không lùi lại. Đã đăng nhập thì không có bước nhập mã
  const total = (segment ? last + 1 : 5) + (account && !confirming ? 0 : 1)

  // Khách quay về từ hộp thư mà trang đã tải lại: mở lại đúng ô nhập mã
  useEffect(() => {
    if (account) return keepWait(null)
    const k = readWait()
    if (!k) return
    /* eslint-disable react-hooks/set-state-in-effect -- chỉ trình duyệt mới biết khách đang chờ mã */
    setWait(k)
    setSegment(k.segment)
    setAnswers(k.answers)
    setSkip(false)
    setForm((f) => ({ ...f, name: k.name, email: k.email }))
    setAt(SEGMENTS[k.segment].questions.length + 2)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [account])

  // Đổi bước: đưa phần mới vào tầm mắt và cho trình đọc màn hình đọc tiêu đề
  useEffect(() => {
    if (!moved.current) return
    const el = box.current
    if (!el) return
    if (confirming || el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
    el.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true })
  }, [at, confirming])

  const maker = segment === 'maker'
  const open = useCallback(() => {
    keepWait(null)
    // Tải mới hẳn để Pixel TikTok, nếu có, không đi theo sang trang khác
    if (maker) { setLeaving(true); return window.location.assign(MAKER_DESK) }
    startOpening(() => {
      router.replace(`${CAMPAIGN_PATH}?xong=1`)
      // Trên cùng của trang cũng phải thành đã đăng nhập
      router.refresh()
    })
  }, [router, maker])
  const joined = useCallback((w: Wait) => adsTrack(TIKTOK_EVENT.join, eventId(w.id, 'join'), adProps(w.segment, 'join')), [])
  // Khách bấm liên kết trong thư ở thẻ khác: vẫn là một lượt xác nhận
  const byLink = useCallback(() => {
    if (wait) { joined(wait); confirmedByLink(wait.id, adsContext()).catch(() => {}) }
    open()
  }, [wait, joined, open])
  useSignedInElsewhere(confirming, byLink)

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
    const r = await submitLead({ segment, answers, ...form, phone: asks ? form.phone : '', contact: asks && form.contact, channel: visitSource() }, trap.current?.checked ?? false, adsContext())
      .catch(() => ({ ok: false as const, field: '', error: 'Mất kết nối. Hãy kiểm tra mạng rồi thử lại.' }))
    if (!r.ok) {
      setBusy(false)
      setBad(r)
      const i = questions.findIndex((q) => q.key === r.field)
      if (i >= 0) return go(i + 1)
      box.current?.querySelector<HTMLElement>(`[name="${r.field}"]`)?.focus()
      return
    }
    // Không chờ: đo quảng cáo không được làm chậm khách
    adsIdentify(r.email, asks ? cleanPhone(form.phone) : null).then(() => adsTrack(TIKTOK_EVENT.form, eventId(r.id, 'form'), adProps(segment, 'form')))
    if (r.skin && !recallQuiz()) rememberQuiz({ st: r.skin, c: [], av: [], pref: [] })
    if (r.verified) return open()
    setBusy(false)
    const next = { id: r.id, segment, answers, email: r.email, name: r.name, sent: r.sent }
    keepWait(next)
    setWait(next)
    go(last + 1)
  }

  const card = segment && segment !== 'maker' ? cards[pickSlug(segment, answers)] : undefined
  const score = answers.da ? card?.scores[answers.da] : undefined
  const hint = emailHint(form.email)
  const peek = card && (
    <div className="cp-peek">
      <strong>{card.name}</strong>
      <span className="small muted">{card.count} chất, mẻ {card.batch} g, {card.heat ? 'có đun' : 'không đun'}{score != null && <>. Hợp {SKIN_TYPE[answers.da]?.toLowerCase()} {score}/100</>}</span>
    </div>
  )
  const err = (field: string) => bad?.field === field && <span className="error-text small" role="alert">{bad.error}</span>
  return (
    <div ref={box} className="card cp-form" id="nhan" data-step={at === 0 ? 'chon' : confirming ? 'ma' : contact ? 'dien' : 'hoi'}>
      <div className="cp-bar">
        {at > 0 && <button type="button" className="icon-btn" onClick={() => go(at - 1)} aria-label="Quay lại bước trước"><Icon name="arrow_back" /></button>}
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
      ) : confirming ? (
        <div className="cp-step cp-code">
          <h2 tabIndex={-1} data-focus>{maker ? 'Đăng nhập bằng email để điền nốt hồ sơ' : 'Đăng nhập bằng email để xem công thức'}</h2>
          {peek}
          {opening || leaving ? (
            <p className="ok cp-done m-0" role="status"><Icon name="check_circle" /> <span>Đã xác nhận email. Đang mở {maker ? 'bàn làm việc' : 'công thức'}…</span></p>
          ) : (
            <>
              <p className="m-0" role="status">{wait.sent
                ? <>Mã số vừa gửi tới <strong>{wait.email}</strong>. Nhập mã vào ô dưới đây là {maker ? 'bàn làm việc' : 'công thức'} mở ra.</>
                : <>Chưa gửi được mã mới tới <strong>{wait.email}</strong>. Đã có thư trước đó thì nhập mã trong thư ấy, chưa có thì bấm Gửi lại mã sau một phút.</>}</p>
              <MailLink email={wait.email} />
              <CodeForm key={wait.id} label={maker ? 'Mở bàn làm việc' : 'Mở công thức'} verify={async (code) => {
                const problem = await confirmLead(wait.email, code, wait.id, adsContext())
                if (!problem) joined(wait)
                return problem
              }} resend={() => resendCode(wait.email, wait.name)} onDone={open} />
              <button type="button" className="link-btn small" onClick={() => go(last)}>Sai email? Sửa lại</button>
            </>
          )}
        </div>
      ) : (
        <form className="cp-step cp-contact" onSubmit={send} noValidate>
          <h2 tabIndex={-1} data-focus>{maker ? 'Để lại cách liên hệ' : 'Công thức đã sẵn sàng'}</h2>
          {peek}
          <label className="field"><span>Tên của bạn</span><input name="name" autoComplete="name" maxLength={80} value={form.name} onChange={set('name')} aria-invalid={bad?.field === 'name'} />{err('name')}</label>
          <label className="field"><span>{account ? 'Email' : maker ? 'Email để nhận mã đăng nhập' : 'Email để nhận mã xem công thức'}</span>
            <input name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} value={form.email} onChange={set('email')} readOnly={!!account} aria-invalid={bad?.field === 'email'} />{err('email')}
          </label>
          {hint && <button type="button" className="link-btn small" onClick={() => setForm((f) => ({ ...f, email: hint }))}>Có phải là {hint}? Bấm để sửa</button>}
          {asks && <label className="field"><span>Số Zalo để chúng tôi nhắn lại</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={set('phone')} aria-invalid={bad?.field === 'phone'} />{err('phone')}</label>}
          {/* Ô đánh dấu chứ không phải ô chữ: trình duyệt hay tự điền chữ vào ô ẩn, làm khách thật bị chặn nhầm */}
          <input ref={trap} type="checkbox" name="them" className="cp-trap" tabIndex={-1} aria-hidden="true" />
          <label className="check-line cp-agree"><input type="checkbox" name="save" checked={form.save} onChange={set('save')} /> <span>{say?.save}</span></label>
          {err('save')}
          {asks && <label className="check-line cp-agree"><input type="checkbox" name="contact" checked={form.contact} onChange={set('contact')} /> <span>{say?.contact}</span></label>}
          {err('contact')}
          {bad && !bad.field && <p className="error small m-0" role="alert">{bad.error}</p>}
          <button className="btn pill cp-send" type="submit" disabled={busy}>{busy ? (account ? 'Đang mở…' : 'Đang gửi mã…') : maker ? 'Gửi đăng ký' : 'Xem công thức'}</button>
          <p className="tiny muted m-0">{!account && 'Bước sau: nhập mã số gửi tới email này. '}Miễn phí, không cần thẻ. Bạn xoá thông tin bất cứ lúc nào. <a href="/privacy" target="_blank">Chính sách quyền riêng tư</a></p>
        </form>
      )}
    </div>
  )
}
