import { redirect } from 'next/navigation'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import PostLink from '@/components/admin/ux/PostLink'
import AdminDesk from '@/components/workspace/AdminDesk'
import Flash from '@/components/Flash'
import Link from '@/components/Link'
import { CAMPAIGN_PATH, SEGMENTS, SEGMENT_KEYS, answerLabels, isSegment, zaloHref, type Answers, type Segment } from '@/lib/campaign'
import { GENTLE_PATH, gentleBySlug } from '@/lib/gentle-list'
import { formatVnd } from '@/lib/labels'
import { SITE_URL } from '@/lib/supabase/env'
import { getViewer } from '@/lib/supabase/server'
import { addDays, vnToday } from '@/lib/reminders'
import { feeders, type UxData } from '@/lib/ux-insight'
import { deleteLead, saveCampaignSettings, saveLeadStatus } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Khách đăng ký' }

type Channel = { channel: string; segment: Segment; leads: number; verified: number; buyers: number; vnd: number }
type Lead = {
  id: string; created_at: string; segment: Segment; answers: Answers; formula: string | null; name: string; email: string; phone: string | null; contact_ok: boolean
  channel: string; verified: boolean; status: string; note: string | null; paid_vnd: number
}
const PERIODS = [7, 30, 90]
const STATUS: Record<string, string> = { new: 'Mới', contacted: 'Đã nhắn', won: 'Đã mua', lost: 'Không mua' }
const nf = (n: number) => n.toLocaleString('vi-VN')
const share = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '')
const at = (s: string) => new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/** Cộng các dòng cùng nhãn, xếp theo tiền thu được rồi tới số người đăng ký */
function group(rows: Channel[], by: (r: Channel) => string) {
  const m = new Map<string, Omit<Channel, 'channel' | 'segment'>>()
  for (const r of rows) {
    const x = m.get(by(r)) ?? { leads: 0, verified: 0, buyers: 0, vnd: 0 }
    m.set(by(r), { leads: x.leads + r.leads, verified: x.verified + r.verified, buyers: x.buyers + r.buyers, vnd: x.vnd + r.vnd })
  }
  return [...m].map(([name, x]) => ({ name, ...x })).sort((a, b) => b.vnd - a.vnd || b.leads - a.leads)
}

function Totals({ title, first, rows }: { title: string; first: string; rows: ReturnType<typeof group> }) {
  return (
    <section>
      <h2>{title}</h2>
      <div className="table-wrap data-table">
        <table className="small">
          <thead><tr><th>{first}</th><th className="num">Đăng ký</th><th className="num">Xác nhận email</th><th className="num">Mua gói</th><th className="num">Thu được</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <td>{r.name}</td>
                <td className="num" data-label="Đăng ký">{nf(r.leads)}</td>
                <td className="num" data-label="Xác nhận email">{nf(r.verified)} <span className="muted">{share(r.verified, r.leads)}</span></td>
                <td className="num" data-label="Mua gói">{nf(r.buyers)} <span className="muted">{share(r.buyers, r.leads)}</span></td>
                <td className="num" data-label="Thu được">{formatVnd(r.vnd)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default async function CampaignAdmin({ searchParams }: { searchParams: Promise<{ ngay?: string; nhom?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/chien-dich')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const days = PERIODS.includes(Number(sp.ngay)) ? Number(sp.ngay) : 30
  const only = isSegment(sp.nhom) ? sp.nhom : undefined
  const today = vnToday()
  const [{ data, error }, { data: settings }, { data: ux }] = await Promise.all([
    supabase.rpc('campaign_report', { p_days: days }), supabase.from('campaign_settings').select('zalo, tiktok_pixel').maybeSingle(),
    supabase.rpc('ux_stats', { p_from: addDays(today, 1 - days), p_to: today }),
  ])
  const report = data as { channels: Channel[]; leads: Lead[] } | null
  const link = (o: { ngay?: number; nhom?: string }) => `/admin/chien-dich?${new URLSearchParams({ ngay: String(o.ngay ?? days), ...((o.nhom ?? only) && { nhom: (o.nhom ?? only)! }) })}`
  const leads = (report?.leads ?? []).filter((l) => !only || l.segment === only)
  const inside = ux ? feeders(ux as UxData, CAMPAIGN_PATH) : []
  const serverKey = !!process.env.TIKTOK_EVENTS_ACCESS_TOKEN?.trim()
  return (
    <>
      <header className="page-head">
        <h1>Khách đăng ký</h1>
        <p className="lead">Kênh nào mang khách về <Link href={CAMPAIGN_PATH}>trang nhận công thức</Link>, bao nhiêu người mua gói. Một người điền nhiều lần chỉ tính một, theo kênh của lần đầu; đơn mua trước lần đăng ký đầu không tính.</p>
      </header>
      <Flash />
      <nav className="ux-filter" aria-label="Khoảng thời gian"><span className="segmented">{PERIODS.map((d) => <Link key={d} href={link({ ngay: d })} aria-current={d === days ? 'true' : undefined}>{d} ngày</Link>)}</span></nav>
      {error || !report ? <p className="error">Chưa đọc được số liệu. Tải lại trang để thử lại.</p> : !report.channels.length ? (
        <div className="empty-state"><p>Chưa có ai đăng ký trong {days} ngày qua.</p><p className="small">Tạo liên kết ở ô ngay dưới rồi dán vào bài đăng hoặc quảng cáo.</p></div>
      ) : (
        <>
          <Totals title="Theo kênh" first="Kênh" rows={group(report.channels, (r) => r.channel.split(' · ')[0])} />
          {report.channels.some((r) => r.channel.includes(' · ')) && <Totals title="Theo bài đăng, quảng cáo" first="Bài đăng" rows={group(report.channels.filter((r) => r.channel.includes(' · ')), (r) => r.channel)} />}
          <Totals title="Theo nhóm khách" first="Nhóm" rows={group(report.channels, (r) => SEGMENTS[r.segment].label)} />
        </>
      )}
      {inside.length > 0 && (
        <section className="mt-l">
          <h2>Từ trang nào trong web</h2>
          <p className="small muted">Số lượt đi từ trang đó sang trang nhận công thức, để biết lời mời đặt ở đâu thì có người bấm.</p>
          <div className="table-wrap data-table">
            <table className="small">
              <thead><tr><th>Trang</th><th className="num">Lượt xem</th><th className="num">Sang nhận công thức</th></tr></thead>
              <tbody>{inside.slice(0, 12).map((r) => <tr key={r.page}><td>{r.name}</td><td className="num" data-label="Lượt xem">{nf(r.views)}</td><td className="num" data-label="Sang nhận công thức">{nf(r.n)} <span className="muted">{share(r.n, r.views)}</span></td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
      <section className="mt-l">
        <PostLink origin={SITE_URL} start={CAMPAIGN_PATH} paths={[[CAMPAIGN_PATH, 'Nhận công thức, khách tự chọn nhóm'], ...SEGMENT_KEYS.map((k): [string, string] => [`${CAMPAIGN_PATH}?nhom=${SEGMENTS[k].link}`, `Nhận công thức: ${SEGMENTS[k].label}`])]} />
      </section>

      {report && (
        <section id="khach" className="mt-l">
          <h2>Từng người đăng ký</h2>
          <nav className="ux-filter" aria-label="Nhóm khách"><span className="segmented"><Link href={`/admin/chien-dich?ngay=${days}#khach`} aria-current={!only ? 'true' : undefined}>Tất cả</Link>{SEGMENT_KEYS.map((k) => <Link key={k} href={`${link({ nhom: k })}#khach`} aria-current={only === k ? 'true' : undefined}>{SEGMENTS[k].label.replace(/^Tôi /, '').replace(/^./, (c) => c.toUpperCase())}</Link>)}</span></nav>
          {!leads.length ? <p className="small muted">Chưa có ai.</p> : (
            <ul className="lead-list">
              {leads.map((l) => (
                <li key={l.id} className="card">
                  <div className="row wrap-row"><strong>{l.name}</strong><span className={`chip${l.verified ? ' mint' : ''}`}>{l.verified ? 'Đã xác nhận email' : 'Chưa xác nhận'}</span>{l.paid_vnd > 0 && <span className="chip mint">Đã mua {formatVnd(l.paid_vnd)}</span>}<span className="small muted">{at(l.created_at)} · {l.channel}</span></div>
                  <p className="small m-0">{SEGMENTS[l.segment].label}. {answerLabels(l.segment, l.answers).join('. ')}.</p>
                  <p className="small m-0">{l.formula && <>Công thức: <Link href={`${GENTLE_PATH}/${l.formula}`}>{gentleBySlug(l.formula)?.name ?? l.formula}</Link> · </>}<a href={`mailto:${l.email}`}>{l.email}</a>{l.phone && <> · <a href={zaloHref(l.phone)} target="_blank" rel="noopener">Nhắn Zalo {l.phone}</a></>}{!l.contact_ok && <span className="muted"> · chưa đồng ý nhận tư vấn, không nhắn tin chào hàng</span>}</p>
                  <form action={saveLeadStatus} className="lead-note">
                    <input type="hidden" name="id" value={l.id} />
                    <select name="status" defaultValue={l.status} aria-label={`Tình trạng của ${l.name}`}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                    <input name="note" defaultValue={l.note ?? ''} maxLength={500} placeholder="Ghi chú" aria-label={`Ghi chú về ${l.name}`} />
                    <button className="btn secondary pill small-btn" type="submit">Lưu</button>
                  </form>
                  <ConfirmForm action={deleteLead} ask={{ title: `Xoá đăng ký của ${l.name}?`, text: 'Tên, email, số Zalo và câu trả lời của lần đăng ký này bị xoá hẳn. Dùng khi khách yêu cầu xoá.', yes: 'Xoá', danger: true }}><input type="hidden" name="id" value={l.id} /><button className="link-btn small" type="submit">Xoá theo yêu cầu</button></ConfirmForm>
                </li>
              ))}
            </ul>
          )}
          {report.leads.length === 200 && <p className="small muted">Chỉ hiện 200 lần gần nhất. Chọn khoảng ngày ngắn hơn để xem đủ.</p>}
        </section>
      )}

      <AdminDesk db={supabase} />

      <section className="mt-l" id="cai-dat">
        <h2>Zalo và TikTok</h2>
        <form action={saveCampaignSettings} className="card panel stack">
          <div className="field-grid two">
            <label className="field"><span>Số Zalo hoặc liên kết Zalo OA nhận tư vấn</span><input name="zalo" maxLength={80} defaultValue={settings?.zalo ?? ''} placeholder="Để trống thì không hiện nút Zalo" /></label>
            <label className="field"><span>Mã Pixel TikTok</span><input name="pixel" maxLength={40} defaultValue={settings?.tiktok_pixel ?? ''} placeholder="Để trống thì không hỏi, không gửi gì" /></label>
          </div>
          <p className="small muted m-0">
            Khoá Events API nằm ở biến <code>TIKTOK_EVENTS_ACCESS_TOKEN</code> trên máy chủ: {serverKey ? 'đã có' : 'chưa có, nên mới chỉ gửi được từ trình duyệt của khách'}.
            Trong TikTok Events Manager hãy tắt Automatic Advanced Matching: trang đã tự mã hoá và gửi email, số Zalo của khách đã đồng ý, nên không cần Pixel tự đọc ô khách gõ.
          </p>
          <div><button className="btn pill" type="submit">Lưu</button></div>
        </form>
      </section>
    </>
  )
}
