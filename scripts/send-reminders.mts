/**
 * Gửi thư nhắc hạn cho cửa hàng và người tiếp thị. Chạy mỗi ngày trong .github/workflows/reminders.yml.
 *   node scripts/send-reminders.mts dem   đếm số thư đang chờ, không gửi
 *   node scripts/send-reminders.mts thu   gửi một thư mẫu tới EMAIL_TEST_TO
 *   node scripts/send-reminders.mts gui   gửi thật
 * Biến môi trường: SUPABASE_DB_URL, RESEND_API_KEY, EMAIL_FROM, EMAIL_TEST_TO (chỉ khi thử).
 * Kho mã công khai nên nhật ký ai cũng đọc được: chỉ in số lượng và mã lỗi, không in địa chỉ hay nội dung.
 */
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { renderMail, type ReminderMail } from '../lib/reminder-mail.ts'

const env = (k: string) => (process.env[k] ?? '').trim()
const SITE = env('SITE_URL') || 'https://opencometic.com'
const API = env('RESEND_API_URL') || 'https://api.resend.com'
// Gói miễn phí của Resend: 100 thư một ngày, tính chung. Chừa ít nhất một nửa cho liên kết đăng nhập và email đơn;
// thư chưa tới lượt được gửi vào hôm sau.
const LIMIT = 50
const REPLY_TO = 'support@mail.opencometic.com'

function sql(query: string, vars: Record<string, string> = {}): string {
  try {
    const args = ['-d', env('SUPABASE_DB_URL').replace(/\s/g, ''), '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', ...Object.entries(vars).flatMap(([k, v]) => ['-v', `${k}=${v}`])]
    return execFileSync('psql', args, { input: query, stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024 }).toString().trim()
  } catch {
    // Lỗi của psql có thể chứa chuỗi kết nối hoặc địa chỉ người dùng: không in ra
    throw new Error('Không chạy được lệnh trên cơ sở dữ liệu')
  }
}

type Result = 'ok' | 'bad' | 'stop'
async function send(m: ReminderMail): Promise<Result> {
  const { subject, html, text, stop } = renderMail(m, SITE)
  try {
    const res = await fetch(`${API}/emails`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': `nhac-${m.mail}` },
      body: JSON.stringify({ from: env('EMAIL_FROM'), to: [m.email], reply_to: REPLY_TO, subject, html, text, headers: { 'List-Unsubscribe': `<${stop}>` } }),
      signal: AbortSignal.timeout(20_000),
    })
    if (res.ok) return 'ok'
    console.log(`::warning::Dịch vụ gửi thư trả mã ${res.status}`)
    // Sai khoá, hết hạn mức hoặc dịch vụ hỏng: dừng, để lần sau gửi tiếp. Mã 400, 422 là lỗi của riêng một thư.
    return res.status === 400 || res.status === 422 ? 'bad' : 'stop'
  } catch {
    console.log('::warning::Không nối được tới dịch vụ gửi thư')
    return 'stop'
  }
}

const mode = process.argv[2] ?? 'dem'
if (mode === 'thu') {
  const to = env('EMAIL_TEST_TO')
  if (!to) throw new Error('Chưa đặt EMAIL_TEST_TO')
  const r = await send({ mail: randomUUID(), email: to, name: 'bạn', items: [
    { title: 'Có hoa hồng tới hạn trả', body: 'Đây là thư mẫu: 120.000 đ cho 2 người tiếp thị.', link: '/my/cua-hang#can-tra' },
    { title: 'Bạn đã nhận được hoa hồng chưa?', body: 'Đây là thư mẫu: Cửa hàng A báo đã chuyển 50.000 đ.', link: '/my/tiep-thi' },
  ] })
  console.log(r === 'ok' ? 'Đã gửi thư mẫu' : 'Chưa gửi được thư mẫu')
  if (r !== 'ok') process.exitCode = 1
} else if (mode === 'dem') {
  // Giữ chỗ rồi huỷ giao dịch, nên không ghi gì
  console.log(`Đang chờ gửi: ${sql(`begin; select jsonb_array_length(public.claim_reminder_emails(${LIMIT})); rollback;`)} thư`)
} else if (mode === 'gui') {
  const mails = JSON.parse(sql(`select public.claim_reminder_emails(${LIMIT})`) || '[]') as ReminderMail[]
  const sent: string[] = []
  const failed: string[] = []
  const refused: string[] = []
  let stopped = false
  for (const m of mails) {
    const r = stopped ? 'stop' : await send(m)
    if (r === 'ok') {
      sent.push(m.mail)
      // Ghi ngay từng thư: tác vụ bị ngắt giữa chừng cũng không gửi trùng
      sql(`select public.finish_reminder_emails(array[:'ok']::uuid[], '{}')`, { ok: m.mail })
    } else (r === 'bad' ? refused : failed).push(m.mail)
    if (r === 'stop') stopped = true
    else await new Promise((done) => setTimeout(done, 150)) // Resend cho 10 lượt gọi mỗi giây
  }
  // Địa chỉ bị từ chối thì bỏ qua việc đó, không thử lại mỗi ngày. Nhưng nếu không thư nào đi được thì lỗi nằm ở cài đặt: trả chỗ.
  if (sent.length) for (const mail of refused) sql(`select public.finish_reminder_emails(array[:'ok']::uuid[], '{}')`, { ok: mail })
  else failed.push(...refused)
  if (failed.length) sql(`select public.finish_reminder_emails('{}', string_to_array(:'bad', ',')::uuid[])`, { bad: failed.join(',') })
  console.log(`Đã gửi ${sent.length} thư, chưa gửi được ${failed.length}, bị từ chối ${sent.length ? refused.length : 0}`)
  if (failed.length) process.exitCode = 1
} else throw new Error('Chế độ: dem, thu hoặc gui')
