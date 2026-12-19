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

/** Nội dung chuyển khoản cho một mã đơn */
export const transferMemo = (code: string) => (PAYMENT.memoPrefix ? `${PAYMENT.memoPrefix} ${code}` : code)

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
