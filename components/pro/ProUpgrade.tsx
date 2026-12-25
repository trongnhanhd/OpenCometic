'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { loadProPlans, proOrderPaid, startProOrder, type ProOrder, type ProPlan, type Result } from '@/app/nang-cap/pro-actions'
import Icon from '@/components/Icon'
import PayQr, { usePaid } from '@/components/PayQr'
import { formatVnd } from '@/lib/labels'
import { autoConfirm, paymentConfigured } from '@/lib/payment'
import { PRO_ASK, proRows, rememberPro, yearSaving, type ProAsk } from '@/lib/pro-upgrade'

const OFFLINE = 'Mất kết nối. Hãy kiểm tra mạng rồi thử lại'
const perMonth = (p: ProPlan) => Math.round(p.price / p.months)

/** Nội dung hộp nâng cấp: quyền lợi, hai gói, rồi mã VietQR. Tiền về thì dựng lại phần máy chủ của trang, phần đang gõ giữ nguyên. */
export default function ProUpgrade({ why, startPlan, loggedIn, onClose }: { why: ProAsk; startPlan?: string; loggedIn: boolean; onClose: () => void }) {
  const router = useRouter()
  const [plans, setPlans] = useState<Result<ProPlan[]> | null>(null)
  const [round, setRound] = useState(0)
  const [chosen, setChosen] = useState<string | null>(startPlan ?? null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [order, setOrder] = useState<ProOrder | null>(null)
  const [paid, setPaid] = useState(false)
  const ask = PRO_ASK[why]

  useEffect(() => {
    let live = true
    loadProPlans().catch((): Result<ProPlan[]> => ({ ok: false, error: OFFLINE })).then((x) => { if (live) setPlans(x) })
    return () => { live = false }
  }, [round])

  const id = order?.id
  const isPaid = useCallback(() => (id ? proOrderPaid(id) : Promise.resolve(false)), [id])
  usePaid(!!order && !paid, isPaid, useCallback(() => { setPaid(true); router.refresh() }, [router]))

  if (paid)
    return (
      <div className="pro-pay">
        <p className="status-card on m-0" role="status"><Icon name="check_circle" /><span><strong>Đã nhận tiền, gói Pro đã kích hoạt.</strong> {ask.done}</span></p>
        {'go' in ask ? <Link className="btn pill" href={ask.go} onClick={onClose}>{ask.goText}</Link> : <button type="button" className="btn pill" onClick={onClose}>Tiếp tục</button>}
      </div>
    )

  if (order)
    return (
      <div className="pro-pay">
        {paymentConfigured()
          ? <PayQr amount={order.price_vnd} code={order.payment_code} />
          : <p className="m-0">Ban quản trị sẽ gửi thông tin chuyển khoản. Khi chuyển {formatVnd(order.price_vnd)}, ghi nội dung <code>{order.payment_code}</code>.</p>}
        <p className="small muted m-0">{autoConfirm() ? 'Quyền Pro tự mở khi tiền về. Đóng hộp này vẫn không mất đơn.' : 'Quyền Pro mở khi ban quản trị xác nhận đã nhận tiền.'} <Link href="/nang-cap#don" onClick={onClose}>Xem đơn của bạn</Link></p>
        <button type="button" className="link-btn small" onClick={() => setOrder(null)}>Chọn gói khác</button>
      </div>
    )

  const list = plans?.ok ? plans.data : []
  const best = list[list.length - 1]
  const plan = list.find((p) => p.id === chosen) ?? best
  const pay = async () => {
    if (sending || !plan) return
    setSending(true)
    setError(null)
    const r = await startProOrder(plan.id).catch((): Result<ProOrder> => ({ ok: false, error: OFFLINE }))
    if (r.ok) setOrder(r.data)
    else setError(r.error)
    setSending(false)
  }
  return (
    <>
      <p className="small muted m-0">{ask.then}</p>
      <table className="pro-table small">
        <thead><tr><th><span className="sr-only">Quyền lợi</span></th><th>Miễn phí</th><th>Pro ✦</th></tr></thead>
        <tbody>{proRows(why).map((r, i) => <tr key={r.label} className={i === 0 ? 'on' : undefined}><th scope="row">{r.label}</th><td>{r.free}</td><td><Icon name="check_circle" /> {r.premium}</td></tr>)}</tbody>
      </table>

      {!plans ? <div className="kit-skeleton" role="status"><span className="sr-only">Đang tải giá</span><span aria-hidden="true" /><span aria-hidden="true" /></div>
        : !plans.ok ? <div className="notice" role="alert"><p className="m-0">{plans.error}.</p><button type="button" className="btn secondary pill small-btn mt-s" onClick={() => { setPlans(null); setRound((n) => n + 1) }}>Thử lại</button></div>
          : !plan ? <p className="notice m-0">Gói Pro chưa mở bán.</p>
            : (
              <>
                <fieldset className="pro-plans">
                  <legend className="sr-only">Chọn gói</legend>
                  {list.map((p) => {
                    const year = p.months >= 12
                    const off = year ? yearSaving(list.find((x) => x.months === 1), p) : 0
                    return (
                      <label key={p.id} className="pro-plan">
                        <input type="radio" name="pro-plan" value={p.id} checked={p.id === plan.id} onChange={() => { setChosen(p.id); setError(null) }} />
                        <span>
                          <strong>{year ? 'Gói Năm' : p.months === 1 ? 'Gói Tháng' : `Gói ${p.months} tháng`}</strong>
                          {p.price < p.list && <s className="small muted"><span className="sr-only">Giá gốc </span>{formatVnd(p.list)}</s>}
                          <span className="pro-price">{formatVnd(p.price)}<span className="small muted">/{year ? 'năm' : p.months === 1 ? 'tháng' : `${p.months} tháng`}</span></span>
                          <span className="small muted">{p.label ?? (p.months > 1 ? `Khoảng ${formatVnd(perMonth(p))} mỗi tháng` : 'Gia hạn khi cần, không tự trừ tiền')}</span>
                        </span>
                        {off > 0 && <span className="price-flag">Tiết kiệm {off}%</span>}
                      </label>
                    )
                  })}
                </fieldset>
                {error && <p className="error m-0" role="alert">{error}.</p>}
                {loggedIn
                  ? <button type="button" className="btn pill pro-go" disabled={sending} onClick={pay}>{sending ? 'Đang tạo mã…' : `Hiện mã VietQR, ${formatVnd(plan.price)}`}</button>
                  // LoginModal nghe data-login và mở hộp đăng nhập chồng lên hộp này; vào xong, ProModal mở lại đúng gói
                  : <a className="btn pill pro-go" href="/login?next=/nang-cap" rel="nofollow" data-login="upgrade" onClickCapture={() => rememberPro({ ask: why, plan: plan.id, path: window.location.pathname })}>Đăng nhập và nâng cấp, {formatVnd(plan.price)}</a>}
              </>
            )}
      <p className="small muted m-0"><Link href="/nang-cap" onClick={onClose}>Xem đủ quyền lợi, nhập mã giảm giá</Link></p>
    </>
  )
}
