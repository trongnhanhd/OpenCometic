// Thanh toán chuyển khoản: hiện mã VietQR với số tiền và nội dung là mã đơn.
// Cấu hình bằng biến môi trường (không phải bí mật, vì người chuyển khoản đều thấy):
//   NEXT_PUBLIC_PAYMENT_BANK_ID      mã ngân hàng theo VietQR, ví dụ vcb, tcb, mb, acb, vpb, hoặc mã BIN (VietinBank: 970415)
//   NEXT_PUBLIC_PAYMENT_ACCOUNT_NO   số tài khoản nhận (hoặc số tài khoản ảo VA nếu ngân hàng bắt buộc khi dùng SePay)
//   NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME tên chủ tài khoản (in hoa, không dấu)
//   NEXT_PUBLIC_SEPAY_ENABLED        đặt 1 khi đã nối webhook SePay: đơn tự xác nhận khi tiền về, trang tự cập nhật
//   NEXT_PUBLIC_PAYMENT_MEMO_PREFIX  chữ đặt trước mã đơn trong nội dung, chỉ khi ngân hàng bắt buộc (VietinBank cá nhân qua SePay: SEVQR)
// Không có SePay thì ban quản trị xác nhận tay ở /admin/premium và /admin/requests.
export const PAYMENT = {
  bankId: process.env.NEXT_PUBLIC_PAYMENT_BANK_ID ?? '',
  accountNo: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NO ?? '',
  accountName: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME ?? '',
  memoPrefix: (process.env.NEXT_PUBLIC_PAYMENT_MEMO_PREFIX ?? '').trim(),
}
export const paymentConfigured = () => Boolean(PAYMENT.bankId && PAYMENT.accountNo)
/** Đã nối SePay: tiền về là đơn tự xác nhận */
export const autoConfirm = () => paymentConfigured() && process.env.NEXT_PUBLIC_SEPAY_ENABLED === '1'

/** Mã đơn viết cho dễ đọc: OCKIT482917 thành "OC KIT 482917". Mã kiểu cũ giữ nguyên. */
export const showCode = (code: string) => code.replace(/^OC(PRO|KIT|LAM)(\d{6})$/, 'OC $1 $2')

/** Nội dung chuyển khoản cho một mã đơn. CSDL nhận mã dù ngân hàng bỏ dấu cách (sepay_apply). */
export const transferMemo = (code: string) => (PAYMENT.memoPrefix ? `${PAYMENT.memoPrefix} ${showCode(code)}` : showCode(code))

const BANKS: Record<string, string> = {
  970415: 'VietinBank', 970436: 'Vietcombank', 970407: 'Techcombank', 970422: 'MB Bank', 970416: 'ACB', 970432: 'VPBank', 970418: 'BIDV', 970405: 'Agribank', 970423: 'TPBank',
  970403: 'Sacombank', 970441: 'VIB', 970443: 'SHB', 970437: 'HDBank', 970426: 'MSB', 970448: 'OCB',
  icb: 'VietinBank', vcb: 'Vietcombank', tcb: 'Techcombank', mb: 'MB Bank', acb: 'ACB', vpb: 'VPBank', bidv: 'BIDV', vba: 'Agribank', tpb: 'TPBank',
}
/** Tên ngân hàng nhận tiền; mã lạ thì để trống, phần hiển thị bỏ qua dòng này */
export const bankName = () => BANKS[PAYMENT.bankId.toLowerCase()] ?? ''

/** Kết quả hàm my_payment() trong CSDL */
export type PayState = { state: 'waiting' | 'paid' | 'closed'; due: number; received: number; receipt: 'pending' | 'approved' | 'rejected' | 'closed' | null; reply: string | null }
/** Mã đơn trên địa chỉ: chỉ chữ in hoa và số */
export const isPayCode = (v: string | null | undefined): v is string => !!v && /^[A-Z0-9]{8,14}$/.test(v)
/** Còn phải chuyển bao nhiêu khi đã nhận một phần */
export const payLeft = (p: Pick<PayState, 'due' | 'received'>) => Math.max(0, Number(p.due) - Number(p.received))

/** Ảnh mã QR chuyển khoản có sẵn số tiền và nội dung. Đã bật SePay thì dùng trình tạo QR của SePay (vietqr.app). */
export function vietQrUrl(amount: number, code: string) {
  if (autoConfirm()) {
    const s = new URLSearchParams({ acc: PAYMENT.accountNo, bank: PAYMENT.bankId, amount: String(amount), des: transferMemo(code), template: 'compact' })
    return `https://vietqr.app/img?${s}`
  }
  const q = new URLSearchParams({ amount: String(amount), addInfo: transferMemo(code) })
  if (PAYMENT.accountName) q.set('accountName', PAYMENT.accountName)
  return `https://img.vietqr.io/image/${encodeURIComponent(PAYMENT.bankId)}-${encodeURIComponent(PAYMENT.accountNo)}-compact2.png?${q}`
}
