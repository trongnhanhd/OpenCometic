import { createHmac } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { SITE_URL, SUPABASE_KEY, SUPABASE_URL } from './supabase/env'

// Email giao dịch gửi qua Resend. Cơ sở dữ liệu quyết định gửi gì (bảng email_outbox), file này soạn và gửi.
// Chỉ dùng phía máy chủ. Thiếu RESEND_API_KEY thì không làm gì.
const FROM = 'OpenCosmetic <hello@mail.opencometic.com>'
const REPLY_TO = 'support@mail.opencometic.com'

/** Khoá mở hàng đợi email, suy ra từ RESEND_API_KEY để chỉ phải giữ một bí mật. Null khi chưa cấu hình. */
export function emailOutboxKey(): string | null {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  return apiKey ? createHmac('sha256', apiKey).update('opencosmetic-email-outbox').digest('hex') : null
}

export type OutboxEmail = {
  id: number
  email: string
  template: 'plan_paid' | 'request_quoted' | 'request_paid' | 'request_shipped' | 'request_delivered' | 'proposal_new' | 'proposal_accepted' | 'formula_delivered' | 'order_cancelled'
  data: { plan?: string; until?: string | null; amount?: number | null; /** trả qua PayPal: số đô la đã trả */ usd?: number; id?: string; code?: string; tracking?: string | null; name?: string; reason?: string | null; refund?: boolean; path?: string }
}

const vnd = (n: number | null | undefined) => `${Number(n ?? 0).toLocaleString('vi-VN')} đ`
const date = (s: string) => new Date(s).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' })
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

type Content = { subject: string; title: string; lines: string[]; button: string; path: string }

export function composeEmail({ template, data: d }: Pick<OutboxEmail, 'template' | 'data'>): Content {
  const path = `/exclusive/${d.id ?? ''}`
  const code = d.code ?? ''
  switch (template) {
    case 'plan_paid':
      return {
        subject: `${d.plan ?? 'Gói của bạn'} đã kích hoạt`,
        title: 'Gói của bạn đã kích hoạt',
        lines: [`OpenCosmetic đã nhận thanh toán ${d.usd ? `$${Number(d.usd).toFixed(2)}` : vnd(d.amount)} cho ${d.plan ?? 'gói của bạn'}.`, ...(d.until ? [`Gói còn hạn đến ${date(d.until)}.`] : [])],
        button: 'Xem gói của tôi',
        path: '/nang-cap',
      }
    case 'request_quoted':
      return {
        subject: `Báo giá cho yêu cầu ${code}`,
        title: 'Yêu cầu của bạn đã có báo giá',
        lines: [`Giá cho yêu cầu ${code} là ${vnd(d.amount)}.`, 'Mở trang yêu cầu để xem chi tiết và cách chuyển khoản.'],
        button: 'Xem báo giá',
        path,
      }
    case 'request_paid':
      return {
        subject: `Đã nhận thanh toán yêu cầu ${code}`,
        title: 'Đã nhận thanh toán',
        lines: [`OpenCosmetic đã nhận ${vnd(d.amount)} cho yêu cầu ${code}.`, 'Ban biên tập sẽ bắt đầu thiết kế công thức cho bạn.'],
        button: 'Theo dõi yêu cầu',
        path,
      }
    case 'request_shipped':
      return {
        subject: `Yêu cầu ${code} đã được gửi đi`,
        title: 'Hàng đang trên đường tới bạn',
        lines: [`OpenCosmetic đã gửi hàng cho yêu cầu ${code}.`, ...(d.tracking ? [`Mã vận đơn: ${d.tracking}`] : [])],
        button: 'Theo dõi yêu cầu',
        path,
      }
    case 'request_delivered':
      return {
        subject: `Yêu cầu ${code} đã hoàn tất`,
        title: 'Yêu cầu của bạn đã hoàn tất',
        lines: [`Yêu cầu ${code} đã hoàn tất. Bạn xem công thức và ghi chú thiết kế ở trang yêu cầu.`],
        button: 'Mở yêu cầu',
        path,
      }
    case 'order_cancelled':
      return {
        subject: `${d.name ?? 'Đơn'} ${code} đã huỷ`,
        title: 'Đơn của bạn đã huỷ',
        lines: [`${d.name ?? 'Đơn'} ${code} đã được huỷ.`, ...(d.reason ? [`Lý do: ${d.reason}`] : []),
          ...(d.amount ? [`Bạn đã chuyển ${vnd(d.amount)}. Mở đơn và bấm “Khiếu nại hoàn tiền” để nhận lại.`]
            : d.refund ? ['Đừng chuyển tiền cho mã này nữa. Nếu đã chuyển, mở đơn và bấm “Khiếu nại hoàn tiền” để nhận lại.'] : ['Bạn không phải trả tiền cho đơn này.'])],
        button: d.refund ? 'Mở đơn đã huỷ' : 'Xem đơn',
        path: d.path ?? '/cua-toi/don-hang',
      }
    // Bàn làm việc: tên do người dùng tự đặt nên chỉ nằm trong thân thư, không nằm ở tiêu đề
    case 'proposal_new':
      return {
        subject: 'Yêu cầu công thức của bạn có đề xuất mới',
        title: 'Bạn có đề xuất mới',
        lines: [`${d.name ?? 'Một chuyên gia'} vừa trả lời yêu cầu công thức riêng của bạn.`, 'Mở bàn làm việc để đọc nội dung, giá và thời gian làm.'],
        button: 'Xem đề xuất',
        path: '/workspace',
      }
    case 'proposal_accepted':
      return {
        subject: 'Khách đã chọn đề xuất của bạn',
        title: 'Khách đã chọn bạn',
        lines: ['Mở bàn làm việc để xem cách liên hệ của khách, rồi bàn giao công thức khi làm xong.'],
        button: 'Mở bàn làm việc',
        path: '/workspace?vai=chuyen-gia',
      }
    case 'formula_delivered':
      return {
        subject: 'Công thức riêng của bạn đã được bàn giao',
        title: 'Công thức riêng đã sẵn sàng',
        lines: [`Chuyên gia vừa bàn giao công thức${d.name ? ` “${d.name}”` : ''} cho bạn.`, 'Xem đủ tỷ lệ và các bước ở bàn làm việc.'],
        button: 'Xem công thức',
        path: '/workspace',
      }
  }
}

export function renderEmail(c: Content): { html: string; text: string } {
  const url = `${SITE_URL}${c.path}`
  const f = 'font-family:Arial,Helvetica,sans-serif;'
  const html = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${esc(c.subject)}</title></head>
<body style="margin:0;background-color:#FDF4F7;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FDF4F7"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="max-width:560px;background-color:#FFFFFF;">
<tr><td style="padding:32px 32px 0;${f}font-size:18px;line-height:26px;font-weight:bold;color:#B31E66;">OpenCosmetic</td></tr>
<tr><td style="padding:20px 32px 0;${f}font-size:22px;line-height:30px;font-weight:bold;color:#2A0F1E;">${esc(c.title)}</td></tr>
${c.lines.map((l) => `<tr><td style="padding:12px 32px 0;${f}font-size:16px;line-height:26px;color:#2A0F1E;">${esc(l)}</td></tr>`).join('\n')}
<tr><td style="padding:24px 32px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#B31E66" style="padding:12px 24px;background-color:#B31E66;border-radius:14px;"><a href="${esc(url)}" style="${f}font-size:16px;line-height:24px;font-weight:bold;color:#FFFFFF;text-decoration:none;">${esc(c.button)}</a></td></tr></table></td></tr>
<tr><td style="padding:24px 32px 32px;${f}font-size:13px;line-height:20px;color:#6B4F5E;">Bạn nhận email này vì có đơn hoặc yêu cầu tại OpenCosmetic. Cần hỗ trợ, hãy trả lời thư này.</td></tr>
</table>
</td></tr></table>
</body></html>`
  return { html, text: [c.title, ...c.lines, `${c.button}: ${url}`].join('\n\n') }
}

/** Gửi các email đang chờ. Gọi trong after() để không làm chậm phản hồi; không bao giờ ném lỗi. */
export async function sendPendingEmails(): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const outboxKey = emailOutboxKey()
  if (!apiKey || !outboxKey || !SUPABASE_URL || !SUPABASE_KEY) return
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await supabase.rpc('claim_emails', { p_key: outboxKey })
    if (error) {
      console.error('email outbox', error.message)
      return
    }
    const resend = new Resend(apiKey)
    for (const mail of (data ?? []) as OutboxEmail[]) {
      const failure = await sendOne(resend, mail)
      const { error: finishError } = await supabase.rpc('finish_email', {
        p_key: outboxKey,
        p_id: mail.id,
        p_error: failure?.message ?? null,
        p_retry: failure?.retry ?? true,
      })
      if (finishError) console.error('email outbox', mail.id, finishError.message)
    }
  } catch (e) {
    console.error('email outbox', e instanceof Error ? e.message : e)
  }
}

async function sendOne(resend: Resend, mail: OutboxEmail): Promise<{ message: string; retry: boolean } | null> {
  const content = composeEmail(mail)
  const { html, text } = renderEmail(content)
  let last = { message: 'unknown', retry: true }
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 1000 * 2 ** (attempt - 1)))
    // Cùng khoá idempotency thì Resend không gửi lần hai khi thử lại
    const { data, error } = await resend.emails.send(
      { from: FROM, to: mail.email, replyTo: REPLY_TO, subject: content.subject, html, text },
      { idempotencyKey: `email-outbox/${mail.id}` },
    )
    if (!error) {
      console.log('email sent', mail.template, data?.id)
      return null
    }
    const status = error.statusCode ?? 500
    last = { message: `${status} ${error.name}: ${error.message}`, retry: status === 429 || status >= 500 || status === 401 || status === 403 }
    console.error('email failed', mail.id, last.message)
    if (status !== 429 && status < 500) break
  }
  return last
}
