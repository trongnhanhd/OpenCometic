'use client'

import Link from '@/components/Link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { decideReview, moderateRecipes } from '@/app/admin/actions'
import { AuditFindings, ReviewHistory, allergenNames, scannedText, when } from '@/components/admin/AuditReport'
import Icon, { type IconName } from '@/components/Icon'
import { fnLabel } from '@/lib/ingredients'
import { ALLERGEN_NAME } from '@/lib/lab-batch'
import { CATEGORY, DIFFICULTY, PRODUCT_TYPE, SKIN, label } from '@/lib/labels'
import { regionName } from '@/lib/legal'
import type { AuditLevel, RecipeAudit } from '@/lib/recipe-audit'
import type { ReviewDetail, ReviewItem } from '@/lib/review-detail'

export type ReviewCard = {
  id: string; slug: string; title: string; author: string; author_id: string | null; version: number; visibility: string; mine: boolean
  updated_at: string; sent_at: string; since: string; level: AuditLevel | null
  /** còn vướng gì; hard: người duyệt không tự gỡ được ngay tại đây */
  stop: string | null; hard: boolean
  /** khoản phải xác nhận trước khi đăng, và điều cần đọc trước khi xác nhận */
  needs: string[]; notes: string[]
  /** chưa chọn khu vực: các khu vực máy tự kiểm là đạt, ghi được bằng một nút */
  suggest: string[]
  dups: { id: string; slug: string; title: string; reason: string }[]
  warnings: { id: string; text: string }[]
}
type Props = {
  cards: ReviewCard[]
  /** bảng đối chiếu của bài mở sẵn */
  first: ReviewDetail | null
  /** lời xác nhận theo từng khoản trong needs */
  confirms: Record<string, string>
  quickNotes: string[]
}

const MAIN_REGIONS = ['VN', 'ASEAN', 'EU']
const LEVEL: Record<AuditLevel, string> = { red: 'Có lỗi đỏ', yellow: 'Cần xem', green: 'Không có cảnh báo' }
const REGION_STATE = { pass: ['pass', 'check_circle', 'Đạt'], review: ['warn', 'warning', 'Cần đối chiếu'], fail: ['fail', 'error', 'Chưa đạt'] } as const
const NOTE_MAX = 500
const num = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 3 })
const keyOf = (c: ReviewCard) => `${c.id}|${c.updated_at}`

/** Danh sách chờ duyệt bên trái, bảng đối chiếu bên phải. Duyệt hoặc trả về xong thì tự sang bài kế tiếp. */
export default function RecipesModeration({ cards, first, confirms, quickNotes }: Props) {
  const router = useRouter()
  const [curId, setCurId] = useState(first?.id ?? cards[0]?.id ?? '')
  // Bài vừa xử lý ẩn ngay, không đợi máy chủ dựng lại danh sách
  const [gone, setGone] = useState<string[]>([])
  const open = cards.filter((c) => !gone.includes(keyOf(c)))
  const at = Math.max(0, open.findIndex((c) => c.id === curId))
  const cur = open[at] as ReviewCard | undefined
  const next = open[at + 1] ?? open[at - 1]

  const [details, setDetails] = useState<Record<string, ReviewDetail | 'error'>>(() => {
    const c = cards.find((x) => x.id === first?.id)
    return c && first ? { [keyOf(c)]: first } : {}
  })
  const asked = useRef(new Set(Object.keys(details)))
  const load = useCallback((c: ReviewCard | undefined) => {
    if (!c || asked.current.has(keyOf(c))) return
    asked.current.add(keyOf(c))
    fetch(`/admin/recipes/doi-chieu?id=${encodeURIComponent(c.id)}`)
      .then((r) => (r.ok ? (r.json() as Promise<ReviewDetail>) : Promise.reject(new Error(`HTTP ${r.status}`))))
      .catch(() => { asked.current.delete(keyOf(c)); return 'error' as const })
      .then((d) => setDetails((m) => ({ ...m, [keyOf(c)]: d })))
  }, [])
  // Tải trước bài kế tiếp để chuyển bài không phải chờ
  useEffect(() => { load(cur); load(next) }, [cur, next, load])
  const detail = cur && details[keyOf(cur)]

  const [note, setNote] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [approved, setApproved] = useState<string[]>(['preservation'])
  const [msg, setMsg] = useState<{ ok: boolean; text: string; slug?: string } | null>(null)
  const [busy, start] = useTransition()
  const panel = useRef<HTMLElement>(null)
  const approveBtn = useRef<HTMLButtonElement>(null)
  const noteBox = useRef<HTMLTextAreaElement>(null)

  function go(c: ReviewCard | undefined, keepMsg = false) {
    if (!c || busy) return
    setCurId(c.id)
    setNote(''); setRejecting(false); setApproved(['preservation'])
    if (!keepMsg) setMsg(null)
    const u = new URL(window.location.href)
    u.searchParams.set('ct', c.id)
    window.history.replaceState(null, '', u)
    // Màn hình hẹp: bảng đối chiếu nằm dưới danh sách
    if (window.matchMedia('(max-width: 960px)').matches) setTimeout(() => panel.current?.scrollIntoView({ block: 'start' }), 0)
    else panel.current?.scrollTo({ top: 0 })
  }
  function openReject() {
    setRejecting(true)
    setTimeout(() => noteBox.current?.focus(), 0)
  }
  function decide(action: 'published' | 'rejected') {
    if (!cur || typeof detail !== 'object') return
    setMsg(null)
    start(async () => {
      const r = await decideReview(cur.id, detail.updated_at, action, note, action === 'published' ? approved.filter((k) => cur.needs.includes(k)) : [])
        .catch(() => ({ ok: false, message: 'Không gửi được. Kiểm tra mạng rồi thử lại.' }))
      if (!r.ok) {
        setMsg({ ok: false, text: r.message ?? 'Không rõ lý do' })
        router.refresh()
        return
      }
      setGone((g) => [...g, keyOf(cur)])
      setMsg({ ok: true, text: action === 'published' ? `Đã đăng “${cur.title}” lên thư viện.` : `Đã trả “${cur.title}” về cho tác giả.`, slug: cur.slug })
      setNote(''); setRejecting(false); setApproved(['preservation'])
      if (next) setCurId(next.id)
    })
  }

  function fillRegions() {
    if (!cur) return
    setMsg(null)
    start(async () => {
      const r = await moderateRecipes('regions', [cur.id], '', []).catch(() => ({ done: 0, failed: [], error: 'Không gửi được. Kiểm tra mạng rồi thử lại.' }))
      setMsg(r.done ? { ok: true, text: `Đã ghi khu vực cho “${cur.title}”.` } : { ok: false, text: r.error ?? r.failed[0]?.message ?? 'Không rõ lý do' })
    })
  }

  // Phím tắt: J, K chuyển bài; A tới nút Duyệt (Enter mới đăng); R mở ô ghi chú
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || busy || t.closest('input, textarea, select, [contenteditable], dialog')) return
      const act = { j: () => go(open[at + 1]), k: () => go(open[at - 1]), a: () => approveBtn.current?.focus(), r: openReject }[e.key.toLowerCase()]
      if (!act) return
      e.preventDefault()
      act()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const done = msg && (
    <p className={`${msg.ok ? 'ok' : 'error'} small mod-msg`} role="status">{msg.text}{msg.ok && msg.slug && <> <Link href={`/recipes/${msg.slug}`}>Xem công thức</Link></>}</p>
  )
  if (!cur) return <>{done}<p className="empty-state">Đã xử lý hết các bài trên trang này.</p></>

  const missing = cur.needs.filter((k) => !approved.includes(k))
  const audit = typeof detail === 'object' ? detail.audit : null
  // Có lỗi đỏ thì chỉ nêu lỗi đỏ: tác giả cần sửa đúng những chỗ đó
  const worst = audit?.findings.filter((f) => f.level === audit.level) ?? []
  const fromScan = [...new Set(worst.map((f) => `${f.name ? `${f.name}: ` : ''}${f.message}`))].join('\n').slice(0, NOTE_MAX)
  return (
    <div className="mod" aria-busy={busy}>
      <nav className="mod-list" aria-label="Công thức chờ duyệt">
        <ul>
          {open.map((c) => (
            <li key={c.id}>
              <button type="button" aria-current={c.id === cur.id || undefined} onClick={() => go(c)} disabled={busy}>
                <span className={`mod-dot ${c.level ?? ''}`} title={c.level ? LEVEL[c.level] : 'Chưa quét'}><span className="sr-only">{c.level ? LEVEL[c.level] : 'Chưa quét'}</span></span>
                <span>
                  <strong>{c.title}</strong>
                  <span className="small muted">{c.author}</span>
                  <span className="small muted">{when(c.sent_at)}{c.since !== 'vừa xong' && `, chờ ${c.since}`}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="tiny muted mod-keys">Phím tắt: <kbd>J</kbd> <kbd>K</kbd> chuyển bài, <kbd>A</kbd> tới nút duyệt, <kbd>R</kbd> trả về</p>
      </nav>

      <section className="mod-panel" ref={panel} aria-label={`Bảng đối chiếu: ${cur.title}`}>
        {done}
        <header className="mod-head">
          <h2><Link href={`/recipes/${cur.slug}`}>{cur.title}</Link></h2>
          <p className="small muted m-0">
            {cur.author_id ? <Link href={`/u/${cur.author_id}`}>{cur.author}</Link> : cur.author} · gửi {when(cur.sent_at)} · v{cur.version}
            {cur.visibility !== 'public' && <> · <strong>{cur.visibility === 'premium' ? 'Pro' : 'Độc quyền'}</strong></>}{cur.mine && <> · <strong>của bạn</strong></>}
          </p>
        </header>
        {detail === undefined ? <p className="muted small" role="status">Đang tải bảng đối chiếu…</p>
          : detail === 'error' ? <p className="error small">Chưa tải được bảng đối chiếu. <button type="button" className="link-btn" onClick={() => load(cur)}>Thử lại</button></p>
            : <Report d={detail} card={cur} />}

        <div className="mod-act">
          {rejecting ? (
            <form onSubmit={(e) => { e.preventDefault(); decide('rejected') }}>
              <label className="small" htmlFor="mod-note">Ghi chú gửi tác giả</label>
              <div className="chips m-0">
                {fromScan && <button type="button" className="chip mint" onClick={() => setNote((n) => [n, fromScan].filter(Boolean).join('\n').slice(0, NOTE_MAX))}>Chép kết quả quét</button>}
                {quickNotes.map((q) => <button key={q} type="button" className="chip" onClick={() => setNote((n) => (n ? `${n.replace(/\.?\s*$/, '')}. ${q}` : q).slice(0, NOTE_MAX))}>{q}</button>)}
              </div>
              <textarea id="mod-note" ref={noteBox} rows={3} maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Cần sửa gì, vì sao"
                onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && note.trim()) { e.preventDefault(); decide('rejected') } else if (e.key === 'Escape') setRejecting(false) }} />
              <div className="mod-btns">
                <button type="button" className="btn secondary pill" onClick={() => setRejecting(false)}>Thôi</button>
                <button type="submit" className="btn pill danger" disabled={busy || !note.trim() || typeof detail !== 'object'}>{busy ? 'Đang gửi…' : 'Trả về cho tác giả'}</button>
              </div>
            </form>
          ) : (
            <>
              {cur.hard && cur.stop && (
                <p className="small error-text m-0"><Icon name="lock" /> Chưa đăng được: {cur.stop}.{' '}
                  {cur.suggest.length > 0 && <button type="button" className="link-btn" disabled={busy} onClick={fillRegions}>Ghi khu vực máy đã kiểm đạt: {cur.suggest.map(regionName).join(', ')}</button>}
                </p>
              )}
              {cur.needs.includes('legal') && cur.notes.length > 0 && <ul className="small bulk-notes">{cur.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
              {cur.needs.map((k) => (
                <label key={k} className="bulk-approve small">
                  <input type="checkbox" checked={approved.includes(k)} onChange={(e) => setApproved((a) => (e.target.checked ? [...a, k] : a.filter((x) => x !== k)))} /> <span>{confirms[k]}</span>
                </label>
              ))}
              <div className="mod-btns">
                <button type="button" className="btn secondary pill" disabled={busy} onClick={openReject}>Yêu cầu chỉnh sửa / Từ chối</button>
                <button type="button" ref={approveBtn} className="btn pill" disabled={busy || cur.hard || missing.length > 0 || typeof detail !== 'object'} onClick={() => decide('published')}>{busy ? 'Đang đăng…' : 'Duyệt xuất bản'}</button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------- Bảng đối chiếu

function Report({ d, card }: { d: ReviewDetail; card: ReviewCard }) {
  const { audit } = d
  const extra = d.target_regions.filter((r) => !MAIN_REGIONS.includes(r))
  const regions = [...MAIN_REGIONS, ...extra]
  const total = Math.round(d.phases.flatMap((p) => p.items).reduce((s, i) => s + i.pct, 0) * 1000) / 1000
  const ph = [d.ph_min, d.ph_max].filter((x) => x != null).map((x) => num(Number(x)))
  return (
    <>
      <p className="small m-s">
        {label(CATEGORY, d.category)}, {label(PRODUCT_TYPE, d.product_type).toLowerCase()} · {label(DIFFICULTY, d.difficulty)} · {d.skin_types.length ? d.skin_types.map((x) => label(SKIN, x)).join(', ') : 'chưa ghi loại da'}
        {' · '}{ph.length ? `pH ${[...new Set(ph)].join('–')}` : 'không ghi pH'}
      </p>
      {audit ? <Checks audit={audit} /> : <p className="notice small">Máy chưa quét công thức này.</p>}
      <ul className="mod-regions" aria-label="Khu vực pháp lý đạt chuẩn">
        {regions.map((code) => {
          const state = audit?.regions.find((r) => r.code === code)?.state
          const [cls, icon, text] = state ? REGION_STATE[state] : ['warn', 'help', 'Chưa quét'] as const
          return <li key={code} className={cls}><Icon name={icon} /> <strong>{regionName(code)}</strong> {text}{d.target_regions.includes(code) && <span className="tiny">tác giả chọn</span>}</li>
        })}
      </ul>
      {audit && <AuditFindings audit={audit} />}
      {(card.dups.length > 0 || card.warnings.length > 0) && (
        <span className="chips m-0">
          {card.warnings.map((w) => <Link key={w.id} className="chip danger" href={`/admin/warnings#${w.id}`} title={w.text}><Icon name="warning" /> Cảnh báo chưa duyệt</Link>)}
          {card.dups.map((x) => <Link key={x.id} className="chip warn" href={`/recipes/${card.slug}/compare?with=${x.slug}`}><Icon name="content_copy" /> {x.title}: {x.reason}</Link>)}
        </span>
      )}

      <table className="mod-table">
        <thead><tr><th>Thành phần</th><th className="num">Tỷ lệ</th><th className="num">Thường dùng</th>{regions.map((r) => <th key={r}>{regionName(r)}</th>)}</tr></thead>
        {d.phases.map((p) => (
          <tbody key={p.code}>
            <tr className="mod-phase"><th colSpan={3 + regions.length} scope="rowgroup"><span className={`phase-badge p-${p.code.toLowerCase()}`}>{p.code}</span> {p.name_vi}{p.temp_max != null && <span className="muted"> · {p.temp_min != null && p.temp_min !== p.temp_max ? `${num(Number(p.temp_min))}–` : ''}{num(Number(p.temp_max))} °C</span>}</th></tr>
            {p.items.map((i) => <Item key={i.key} i={i} regions={regions} />)}
          </tbody>
        ))}
        <tfoot><tr><th>Tổng</th><td className={`num${Math.abs(total - 100) > 0.001 ? ' error-text' : ''}`}><strong>{num(total)}%</strong></td><td colSpan={1 + regions.length} /></tr></tfoot>
      </table>

      {d.description_vi && <p className="small prewrap">{d.description_vi}</p>}
      <details className="mod-more" open>
        <summary>Các bước ({d.steps.length})</summary>
        <ol className="small">{d.steps.map((x, i) => <li key={i}>{x}</li>)}</ol>
      </details>
      {d.history.length > 0 && <details className="mod-more"><summary>Lịch sử duyệt</summary><ReviewHistory rows={d.history} /></details>}
      <p className="tiny muted">
        {d.consent ? `Tác giả đã xác nhận làm thử và đồng ý giấy phép ${d.consent.license} lúc ${when(d.consent.created_at)}. ` : 'Bài này chưa có xác nhận làm thử của tác giả. '}
        {audit && scannedText(audit)}
      </p>
    </>
  )
}

const over = (i: ReviewItem) => i.banned || Object.values(i.limits).some((l) => l.status === 'exceeds')

function Item({ i, regions }: { i: ReviewItem; regions: string[] }) {
  const high = i.usual && i.pct > i.usual[1]
  return (
    <tr className={over(i) ? 'bad' : undefined}>
      <th scope="row">
        <Link href={`/ingredients/${i.id}`} target="_blank">{i.name}</Link>
        <span className="tiny muted">{i.inci}{i.functions[0] && ` · ${fnLabel(i.functions[0]).toLowerCase()}`}</span>
        {i.banned && <span className="tiny error-text">Bị cấm hoặc không được tự pha</span>}
        {i.custom && <span className="tiny warn-text">Tự nhập, chưa có trong thư viện</span>}
        {i.allergens.length > 0 && <span className="tiny warn-text">Dị ứng: {i.allergens.map((a) => ALLERGEN_NAME[a] ?? a).join(', ')}</span>}
      </th>
      <td className="num"><strong>{num(i.pct)}%</strong></td>
      <td className={`num small${high ? ' warn-text' : ' muted'}`} data-label="Thường dùng">{i.usual ? `${num(i.usual[0])}–${num(i.usual[1])}%` : ''}</td>
      {regions.map((r) => {
        const l = i.limits[r]
        const cap = l?.max_pct != null ? `${num(Number(l.max_pct))}%${l.basis === 'as_acid' ? ' axit' : ''}` : null
        const [cls, text] = !l ? ['none', '–'] : l.status === 'exceeds' ? ['fail', Number(l.max_pct) === 0 ? 'Cấm' : `Quá ${cap}`] : l.status === 'ok' ? ['pass', `≤ ${cap}`] : ['warn', 'Đối chiếu']
        return <td key={r} data-label={regionName(r)} className={`mod-lim ${cls}`} title={l?.message_vi ?? 'Không có giới hạn riêng'}>{text}</td>
      })}
    </tr>
  )
}

/** Ba câu hỏi luôn phải trả lời trước khi đăng: quá liều, bảo quản, dị ứng */
function Checks({ audit }: { audit: RecipeAudit }) {
  const dose = audit.findings.filter((f) => ['over_limit', 'banned'].includes(f.code))
  const noPreserve = audit.findings.some((f) => f.code === 'no_preservative')
  const { has_water, preservatives, allergens } = audit.checks
  const rows: { cls: string; icon: IconName; title: string; text: string }[] = [
    dose.length ? { cls: 'fail', icon: 'error', title: 'Liều dùng', text: `Vượt mức hoặc bị cấm: ${[...new Set(dose.map((f) => f.name))].join(', ')}` }
      : { cls: 'pass', icon: 'check_circle', title: 'Liều dùng', text: 'Không chất nào vượt giới hạn' },
    noPreserve ? { cls: 'fail', icon: 'error', title: 'Bảo quản', text: 'Có nước nhưng thiếu chất bảo quản' }
      : { cls: 'pass', icon: 'check_circle', title: 'Bảo quản', text: preservatives.length ? preservatives.join(', ') : has_water ? 'Đã có' : 'Không có nước nên không bắt buộc' },
    allergens.length ? { cls: 'warn', icon: 'warning', title: 'Dị ứng', text: allergenNames(audit) }
      : { cls: 'pass', icon: 'check_circle', title: 'Dị ứng', text: 'Không có chất gây dị ứng đã biết' },
  ]
  return (
    <ul className="mod-checks">
      {rows.map((r) => <li key={r.title} className={r.cls}><Icon name={r.icon} /><span><strong>{r.title}</strong><span className="small">{r.text}</span></span></li>)}
    </ul>
  )
}
