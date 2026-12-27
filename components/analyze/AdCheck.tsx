'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { AD_PATH, AD_SAMPLE, adPieces, adSummary, checkAd, MAX_AD, type AdReport, type AdRule } from '@/lib/ad-check'

/** Bài khách đang soát, giữ trong thẻ trình duyệt này để đăng nhập xong là chạy tiếp */
const DRAFT = 'oc-soat-quang-cao'
const store = (v: string | null) => { try { if (v === null) sessionStorage.removeItem(DRAFT); else sessionStorage.setItem(DRAFT, v) } catch { /* chế độ riêng tư */ } }
const same = (a: string, b: string) => a.trim() === b.trim()

/** Ô soát bài quảng cáo. Tính ngay trên máy; khách thấy số chỗ cần sửa, đăng nhập thì thấy từng chỗ. Bài mẫu ai cũng xem được hết. */
export default function AdCheck({ rules, loggedIn }: { rules: AdRule[]; loggedIn: boolean }) {
  const [text, setText] = useState('')
  const [report, setReport] = useState<AdReport | null>(null)
  const link = useRef<HTMLAnchorElement>(null)
  const result = useRef<HTMLElement>(null)
  const open = loggedIn || (report !== null && same(report.text, AD_SAMPLE))

  const run = (t: string, ask: boolean) => {
    if (!t.trim()) return
    const r = checkAd(t, rules)
    setReport(r)
    if (!loggedIn && !same(t, AD_SAMPLE)) {
      store(t)
      if (ask && r.hits.length) link.current?.click()
    } else requestAnimationFrame(() => result.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }

  // Vừa đăng nhập xong: lấy lại bài đang soát rồi chạy luôn
  useEffect(() => {
    if (!loggedIn) return
    let draft: string | null = null
    try { draft = sessionStorage.getItem(DRAFT) } catch { /* chế độ riêng tư */ }
    if (!draft) return
    store(null)
    const t = draft
    const id = requestAnimationFrame(() => { setText(t); setReport(checkAd(t, rules)) })
    return () => cancelAnimationFrame(id)
  }, [loggedIn, rules])

  return (
    <>
      <form className="card stack ad-form" onSubmit={(e) => { e.preventDefault(); run(text, true) }}>
        <label className="field"><span>Bài đăng, mô tả sản phẩm hoặc lời thoại video</span>
          <textarea name="bai" rows={7} required maxLength={MAX_AD} value={text} onChange={(e) => setText(e.target.value)} placeholder="Dán nguyên bài bạn định đăng vào đây" />
        </label>
        <div className="form-foot">
          <button className="btn pill" type="submit"><Icon name="search" /> Soát bài</button>
          <button className="btn secondary pill" type="button" onClick={() => { setText(AD_SAMPLE); run(AD_SAMPLE, false) }}>Thử bài mẫu</button>
        </div>
        <p className="small muted m-0"><Icon name="lock" /> Bài được soát ngay trên máy bạn, không gửi đi và không lưu lại.</p>
        <a ref={link} href={`/login?next=${AD_PATH}`} rel="nofollow" data-login="ad" hidden>Đăng nhập để xem từng chỗ</a>
      </form>

      {report && (
        <section className="ad-result" id="ket-qua" aria-labelledby="h-ket-qua" ref={result}>
          <h2 id="h-ket-qua" role="status">{adSummary(report)}</h2>
          {!open && report.hits.length > 0 && (
            <div className="card paywall">
              <strong>Đăng nhập miễn phí để xem từng chỗ và cách viết lại.</strong>
              <p className="small">Bài của bạn vẫn còn nguyên, đăng nhập xong là kết quả hiện ra ngay.</p>
              <p className="m-0"><a className="btn pill" href={`/login?next=${AD_PATH}`} rel="nofollow" data-login="ad" aria-haspopup="dialog">Đăng nhập để xem</a></p>
            </div>
          )}
          {open && report.hits.length > 0 && (
            <>
              <p className="ad-text">{adPieces(report).map((p, i) => (p.hit ? <mark key={i} className={p.hit.level === 'error' ? 'bad' : undefined}>{p.text}</mark> : p.text))}</p>
              <ul className="ad-notes">
                {report.notes.map((n) => (
                  <li key={n.id} className={n.level === 'error' ? 'bad' : undefined}>
                    <Icon name={n.level === 'error' ? 'error' : 'warning'} />
                    <div>
                      <strong>{n.phrases.map((x) => `“${x}”`).join(', ')}</strong>
                      <p>{n.text}</p>
                      {n.fix && <p className="ad-fix">{n.fix}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          {open && !report.disclosed && (
            <p className="notice small"><Icon name="lightbulb" /> <span>Bài chưa có câu nào báo đây là quảng cáo. Bạn được trả tiền hoặc được tặng sản phẩm thì hãy nói rõ ngay ở đầu bài.</span></p>
          )}
          {open && <p className="small muted">Công cụ dò theo từ ngữ nên có thể sót hoặc báo nhầm. Nó không thay được phiếu công bố sản phẩm và người tư vấn luật.</p>}
        </section>
      )}
    </>
  )
}
