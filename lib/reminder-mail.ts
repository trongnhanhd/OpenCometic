/** Nội dung thư nhắc hạn. Dùng trong scripts/send-reminders.mts. */
export type ReminderMail = { mail: string; email: string; name: string | null; items: { title: string; body: string; link: string }[] }

// Tên cửa hàng, tên bộ kit do người dùng đặt: luôn thoát ký tự trước khi đưa vào HTML
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()

export function renderMail(m: ReminderMail, site: string) {
  const stop = `${site}/huy-thu?t=${m.mail}`
  const hello = m.name ? `Chào ${oneLine(m.name)},` : 'Chào bạn,'
  const first = m.items[0].title
  const subject = m.items.length === 1 ? first : `${first} và ${m.items.length - 1} việc khác`
  const footer = 'Bạn nhận thư này vì có cửa hàng, đang tiếp thị hoặc đã bật nhắc hạn mỹ phẩm trên OpenCosmetic. OpenCosmetic không bao giờ hỏi mật khẩu hay mã OTP qua thư.'
  const text = [hello, '', ...m.items.flatMap((i) => [i.title, oneLine(i.body), site + i.link, '']), footer, `Tắt thư nhắc: ${stop}`].join('\n')
  const html = `<!doctype html><html lang="vi"><body style="margin:0;background:#f6faf6;font-family:Arial,Helvetica,sans-serif;color:#1c2420">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<p style="font-size:18px;font-weight:bold;margin:0 0 16px">OpenCosmetic</p>
<p style="margin:0 0 16px">${esc(hello)}</p>
${m.items.map((i) => `<div style="background:#ffffff;border:1px solid #cfdbd3;border-radius:12px;padding:16px;margin:0 0 12px">
<p style="font-weight:bold;margin:0 0 6px">${esc(i.title)}</p>
<p style="margin:0 0 12px;line-height:1.5">${esc(oneLine(i.body))}</p>
<a href="${esc(site + i.link)}" style="display:inline-block;background:#006c4c;color:#ffffff;text-decoration:none;border-radius:999px;padding:9px 18px">Mở để xử lý</a>
</div>`).join('\n')}
<p style="font-size:13px;color:#5a665f;line-height:1.5;margin:20px 0 0">${footer} <a href="${stop}" style="color:#5a665f">Tắt thư nhắc</a></p>
</div></body></html>`
  return { subject, text, html, stop }
}
