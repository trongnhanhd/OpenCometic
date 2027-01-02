'use client'

import { PayPalButtons, PayPalScriptProvider, usePayPalScriptReducer, type ReactPayPalScriptOptions } from '@paypal/react-paypal-js/sdk-v5'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Icon from '@/components/Icon'
import Link from '@/components/Link'
import type { CaptureReply, CreateReply } from '@/lib/paypal'
import PaySuccess from './PaySuccess'

type Success = { title: string; text: string; href: string; action: string }
type Props = {
  /** mã gói trong premium_plans; máy chủ tự tra giá, ở đây không gửi số tiền */
  servicePackageId: string
  /** mã giảm giá đang áp dụng */
  code?: string | null
  clientId: string
  /** màn hình sau khi trả xong; trang tự chuyển tới href sau vài giây */
  success: Success
}
type View =
  | { at: 'ready'; error?: string }
  | { at: 'confirming' }
  /** tiền có thể đã bị trừ nên không hiện lại nút trả tiền */
  | { at: 'waiting'; message: string; orderId: string | null }
  | { at: 'paid' }

const OFFLINE = 'Mất kết nối. Hãy thử lại'
const REDIRECT_MS = 4000
const RELOADED = 'paypal-tai-lai'

async function post<T>(path: string, body: object): Promise<{ ok: boolean; data: T | { error: string } }> {
  const r = await fetch(`/api/payments/paypal/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  return { ok: r.ok, data: (await r.json()) as T | { error: string } }
}

/** Nút trả tiền bằng ví PayPal hoặc thẻ quốc tế. Trang chứa nút phải cho phép tải script của PayPal (next.config.ts). */
export default function PayPalCheckoutButton({ clientId, ...rest }: Props) {
  const options = useMemo<ReactPayPalScriptOptions>(() => ({ clientId, currency: 'USD', intent: 'capture', components: 'buttons' }), [clientId])
  return <PayPalScriptProvider options={options}><Checkout {...rest} /></PayPalScriptProvider>
}

function Checkout({ servicePackageId, code, success }: Omit<Props, 'clientId'>) {
  const router = useRouter()
  const [{ isPending, isRejected, isResolved }] = usePayPalScriptReducer()
  const [view, setView] = useState<View>({ at: 'ready' })

  useEffect(() => {
    if (view.at !== 'paid') return
    const t = setTimeout(() => router.push(success.href), REDIRECT_MS)
    return () => clearTimeout(t)
  }, [view.at, router, success.href])

  // Tới đây bằng chuyển trang trong ứng dụng (ví dụ sau khi đăng nhập) thì trình duyệt vẫn giữ quy định của trang trước và chặn script PayPal: tải lại trọn trang một lần
  useEffect(() => {
    if (!isRejected && !isResolved) return
    try {
      if (isResolved) sessionStorage.removeItem(RELOADED)
      else if (!sessionStorage.getItem(RELOADED)) {
        sessionStorage.setItem(RELOADED, '1')
        location.reload()
      }
    } catch { /* trình duyệt chặn bộ nhớ tạm: lời báo bên dưới vẫn hiện */ }
  }, [isRejected, isResolved])

  const createOrder = useCallback(async (): Promise<string> => {
    setView({ at: 'ready' })
    const r = await post<CreateReply>('create-order', { service_package_id: servicePackageId, code: code ?? undefined }).catch(() => null)
    if (r?.ok && 'paypal_order_id' in r.data) return r.data.paypal_order_id
    const error = r && 'error' in r.data ? r.data.error : OFFLINE
    setView({ at: 'ready', error })
    // Ném lỗi để PayPal đóng cửa sổ vừa mở
    throw new Error(error)
  }, [servicePackageId, code])

  /** Gọi lại nhiều lần với cùng mã lệnh vẫn chỉ thu tiền một lần */
  const confirm = useCallback(async (orderId: string): Promise<CaptureReply['state'] | 'unknown'> => {
    setView({ at: 'confirming' })
    const r = await post<CaptureReply>('capture-order', { paypal_order_id: orderId }).catch(() => null)
    if (!r || !('state' in r.data)) {
      setView({ at: 'waiting', message: r && 'error' in r.data ? r.data.error : 'Mất kết nối nên chưa biết kết quả. Hãy bấm Kiểm tra lại, đừng trả thêm lần nữa', orderId })
      return 'unknown'
    }
    const { state, message } = r.data
    if (state === 'paid') setView({ at: 'paid' })
    else if (state === 'declined' || state === 'closed') setView({ at: 'ready', error: message })
    else setView({ at: 'waiting', message, orderId: state === 'pending' ? orderId : null })
    return state
  }, [])

  if (view.at === 'paid')
    return <PaySuccess title={success.title} text={success.text}><Link className="btn" href={success.href}>{success.action}</Link></PaySuccess>

  return (
    <div className="stack">
      {view.at === 'ready' && view.error && <p className="error m-0" role="alert">{view.error}.</p>}
      {view.at === 'confirming' && <div className="pay-watch" role="status"><span className="pay-dot" aria-hidden="true" /><span>Đang xác nhận giao dịch, bạn đừng đóng trang này…</span></div>}
      {view.at === 'waiting' && (
        <div className="notice" role="alert">
          <p>{view.message}.</p>
          {view.orderId && <button type="button" className="btn secondary small" onClick={() => void confirm(view.orderId!)}><Icon name="replay" /> Kiểm tra lại</button>}
        </div>
      )}
      {isPending && <div className="pay-watch" role="status"><span className="pay-dot" aria-hidden="true" /><span>Đang tải nút PayPal…</span></div>}
      {isRejected && <p className="error m-0" role="alert">Không tải được PayPal. Hãy tắt tiện ích chặn quảng cáo rồi mở lại trang.</p>}
      {/* Chỉ ẩn chứ không gỡ nút: PayPal cần nút còn đó để mở lại cửa sổ khi thẻ bị từ chối */}
      <div hidden={view.at !== 'ready'}>
        <PayPalButtons
          style={{ layout: 'vertical', shape: 'rect', label: 'pay' }}
          forceReRender={[servicePackageId, code]}
          createOrder={createOrder}
          onApprove={async (data, actions) => {
            const state = await confirm(data.orderID)
            // Mở lại cửa sổ PayPal để khách chọn nguồn tiền khác trên cùng lệnh
            if (state === 'declined') actions.restart()
          }}
          onCancel={() => setView({ at: 'ready', error: 'Bạn đã đóng cửa sổ PayPal và chưa bị trừ tiền' })}
          // createOrder lỗi thì đã có lời báo riêng, giữ nguyên lời đó
          onError={(e) => { console.error('paypal', e); setView((v) => (v.at !== 'ready' || v.error ? v : { at: 'ready', error: 'PayPal gặp lỗi và bạn chưa bị trừ tiền. Hãy thử lại' })) }}
        />
      </div>
    </div>
  )
}
