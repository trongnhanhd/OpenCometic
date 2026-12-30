/** Giúp khách qua bước email: sửa đuôi gõ nhầm, mở đúng hộp thư. Hộp đăng nhập có ở mọi trang nên file này phải nhẹ. */

/** Đuôi email hay gõ nhầm trên điện thoại: mã xác nhận gửi tới địa chỉ sai thì mất khách, nên hỏi lại trước khi gửi */
const TYPOS: [RegExp, string][] = [
  [/^(gmai|gmial|gmal|gamil|gnail|gmaill|gmil|gmsil|hmail)\.com(\.vn)?$|^gmail\.(con|cmo|co|cm|vom|om|comm|com\.vn|vn)$|^gmailcom$|^gmail$/, 'gmail.com'],
  [/^(yaho|yahooo|yhaoo|yahho)\.com$|^yahoo\.(con|co|cm)$/, 'yahoo.com'], [/^(iclod|icoud|icloud)\.(con|co|cm)$|^(iclod|icoud)\.com$/, 'icloud.com'], [/^(hotmai|hotmial|hotmal)\.com$|^hotmail\.(con|co|cm)$/, 'hotmail.com'],
]
export function emailHint(v: string): string | null {
  const [name, host, ...rest] = v.trim().toLowerCase().split('@')
  const right = name && host && !rest.length ? TYPOS.find(([re]) => re.test(host))?.[1] : null
  return right ? `${name}@${right}` : null
}

/** Hộp thư trên web của các nhà cung cấp hay gặp, để khách mở ra lấy mã; tên miền khác thì không đoán */
const BOXES: [RegExp, string, string][] = [
  [/^gmail\.com$/, 'Gmail', 'https://mail.google.com/mail/'], [/^(yahoo\.com(\.vn)?|ymail\.com)$/, 'Yahoo Mail', 'https://mail.yahoo.com/'],
  [/^(hotmail|outlook|live)\.com$/, 'Outlook', 'https://outlook.live.com/mail/'], [/^(icloud|me)\.com$/, 'iCloud Mail', 'https://www.icloud.com/mail/'],
]
export function mailbox(email: string): { name: string; href: string } | null {
  const host = email.trim().toLowerCase().split('@')[1] ?? ''
  const hit = BOXES.find(([re]) => re.test(host))
  return hit ? { name: hit[1], href: hit[2] } : null
}
