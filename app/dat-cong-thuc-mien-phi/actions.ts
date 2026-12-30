'use server'

import { headers } from 'next/headers'
import { after } from 'next/server'
import { clientIp, within } from '@/lib/bot-guard'
import { CAMPAIGN_PATH, TIKTOK_EVENT, adProps, cleanLead, eventId, isEmail, isLeadError, isSegment, pickSlug, type Segment } from '@/lib/campaign'
import { loadCampaignSettings, loadGift } from '@/lib/campaign-load'
import { emailOutboxKey } from '@/lib/email'
import { claimLeads, signInWithCode } from '@/lib/login-code'
import { QUIZ_TYPES } from '@/lib/skin-quiz'
import { SITE_URL } from '@/lib/supabase/env'
import { createClient } from '@/lib/supabase/server'
import { cleanAds, hashWho, sendTikTok } from '@/lib/tiktok-events'

export type LeadResult =
  | { ok: true; id: string; skin: string | null; email: string; name: string; /** đã đăng nhập sẵn bằng email này */ verified: boolean; /** thư mã đã gửi được chưa */ sent: boolean }
  | { ok: false; field: string; error: string }

const skinOf = (v: unknown) => QUIZ_TYPES.find((t) => t.code === v)?.code
const UUID = /^[0-9a-f-]{36}$/

/** Gửi kết quả quảng cáo cho TikTok sau khi đã trả lời khách; chỉ khi khách đồng ý và quản trị viên đã điền mã Pixel */
async function reportAds(step: keyof typeof TIKTOK_EVENT, lead: { id: string; segment: Segment; email: string; phone: string | null }, rawAds: unknown) {
  const ads = cleanAds(rawAds, new URL(SITE_URL).origin)
  if (!ads) return
  const h = await headers()
  const ip = clientIp(h), agent = h.get('user-agent') ?? undefined
  after(async () => {
    const { tiktok_pixel } = await loadCampaignSettings()
    if (tiktok_pixel) await sendTikTok({ pixel: tiktok_pixel, event: TIKTOK_EVENT[step], id: eventId(lead.id, step), ip, agent, ads, who: hashWho(lead.email, lead.phone), props: adProps(lead.segment, step) })
  })
}

/** Xác nhận email xong: chỉ báo cho đăng ký thật sự thuộc tài khoản đang đăng nhập, đọc bằng quyền của chính họ */
async function reportJoin(supabase: Awaited<ReturnType<typeof createClient>>, leadId: unknown, ads: unknown) {
  if (typeof leadId !== 'string' || !UUID.test(leadId) || !ads) return
  const { data } = await supabase.from('campaign_leads').select('id, segment, email, phone').eq('id', leadId).maybeSingle()
  if (data && isSegment(data.segment)) await reportAds('join', { ...data, segment: data.segment }, ads)
}

const sendCode = async (supabase: Awaited<ReturnType<typeof createClient>>, email: string, name?: string): Promise<string | null> => {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    // Tên chỉ dùng khi đây là tài khoản mới (handle_new_user)
    options: { emailRedirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(`${CAMPAIGN_PATH}?xong=1`)}`, ...(name && { data: { display_name: name } }) },
  })
  if (!error) return null
  console.error(`Gửi mã xác nhận: ${error.status} ${error.message}`)
  return error.status === 429 ? 'Chưa gửi được mã vì vừa có nhiều yêu cầu. Hãy đợi một phút rồi bấm Gửi lại mã.' : 'Chưa gửi được mã. Hãy bấm Gửi lại mã sau ít phút.'
}

/**
 * Nhận biểu mẫu: lưu, rồi gửi mã xác nhận tới email. Công thức không nằm trong câu trả lời này: trang chỉ mở nó cho tài khoản đã xác nhận email (?xong=1).
 * trap: ô đánh dấu ẩn, chỉ máy tự động mới đánh dấu.
 */
export async function submitLead(raw: unknown, trap: boolean, ads: unknown): Promise<LeadResult> {
  if (trap) return { ok: false, field: '', error: 'Chưa gửi được. Hãy tải lại trang rồi thử lại.' }
  // Mạng di động cho nhiều người dùng chung một địa chỉ IP, nên mức này để rộng; mỗi email còn giới hạn riêng trong cơ sở dữ liệu
  if (!within(`lead:${clientIp(await headers())}`, 20)) return { ok: false, field: '', error: 'Bạn gửi quá nhanh. Hãy đợi một phút rồi thử lại.' }
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  // Đang đăng nhập thì công thức vào thẳng tài khoản đó
  const lead = cleanLead(auth.user?.email ? { ...(raw as object), email: auth.user.email } : raw)
  if (isLeadError(lead)) return { ok: false, ...lead }
  // Chuyên gia, xưởng không nhận công thức
  const slug = lead.segment === 'maker' ? null : pickSlug(lead.segment, lead.answers)
  const skin = skinOf(lead.answers.da) ?? null
  // Không mở được công thức thì báo ngay, đừng để khách xác nhận email xong mới biết
  if (slug && !(await loadGift(slug, skin ?? undefined))) return { ok: false, field: '', error: 'Chưa mở được công thức. Hãy thử lại sau ít phút.' }
  const { data: id, error } = await supabase.rpc('save_campaign_lead', {
    p_key: emailOutboxKey(),
    p_lead: { segment: lead.segment, answers: lead.answers, formula: slug, name: lead.name, email: lead.email, phone: lead.phone, contact_ok: lead.contactOk, wording: lead.wording, channel: lead.channel },
  })
  if (error || !id) {
    console.error(`save_campaign_lead: ${error?.message}`)
    // Chỉ câu do hàm trong cơ sở dữ liệu tự viết mới đưa cho khách xem
    return { ok: false, field: '', error: error?.code === 'P0001' && /hôm nay/.test(error.message) ? `${error.message}.` : 'Chưa lưu được đăng ký. Hãy thử lại sau ít phút.' }
  }
  const verified = !!auth.user
  const [problem] = await Promise.all([verified ? claimLeads(supabase).then(() => null) : sendCode(supabase, lead.email, lead.name), reportAds('form', { ...lead, id }, ads)])
  return { ok: true, id, skin, email: lead.email, name: lead.name, verified, sent: !problem }
}

export async function confirmLead(email: string, code: string, leadId: string, ads: unknown): Promise<string | null> {
  const supabase = await createClient()
  const error = await signInWithCode(supabase, String(email), String(code))
  if (!error) await reportJoin(supabase, leadId, ads)
  return error
}
/** Khách xác nhận bằng liên kết trong thư ở thẻ khác: cũng là một lượt đăng ký, chỉ khác cách xác nhận */
export async function confirmedByLink(leadId: string, ads: unknown): Promise<void> {
  await reportJoin(await createClient(), leadId, ads)
}

export async function resendCode(email: string, name: string): Promise<string | null> {
  const to = String(email).trim().toLowerCase()
  if (!isEmail(to) || !within(`lead-code:${clientIp(await headers())}`, 10)) return 'Hãy đợi một phút rồi thử lại.'
  return sendCode(await createClient(), to, String(name).trim().slice(0, 80) || undefined)
}
