// Thanh toán chuyển khoản: hiện mã VietQR với số tiền và nội dung là mã yêu cầu; admin xác nhận thủ công.
// Cấu hình bằng biến môi trường (không phải bí mật, vì người chuyển khoản đều thấy):
//   NEXT_PUBLIC_PAYMENT_BANK_ID      mã ngân hàng theo VietQR, ví dụ vcb, tcb, mb, acb, vpb
//   NEXT_PUBLIC_PAYMENT_ACCOUNT_NO   số tài khoản nhận
//   NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME tên chủ tài khoản (in hoa, không dấu)
export const PAYMENT = {
  bankId: process.env.NEXT_PUBLIC_PAYMENT_BANK_ID ?? '',
  accountNo: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NO ?? '',
  accountName: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME ?? '',
}
export const paymentConfigured = () => Boolean(PAYMENT.bankId && PAYMENT.accountNo)

export function vietQrUrl(amount: number, code: string) {
  const q = new URLSearchParams({ amount: String(amount), addInfo: code })
  if (PAYMENT.accountName) q.set('accountName', PAYMENT.accountName)
  return `https://img.vietqr.io/image/${encodeURIComponent(PAYMENT.bankId)}-${encodeURIComponent(PAYMENT.accountNo)}-compact2.png?${q}`
}
