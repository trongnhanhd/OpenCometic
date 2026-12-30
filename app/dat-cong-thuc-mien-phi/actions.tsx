'use server'

import { headers } from 'next/headers'
import { after } from 'next/server'
import type { ReactNode } from 'react'
import Gift from '@/components/campaign/Gift'
import { clientIp, within } from '@/lib/bot-guard'
import { CAMPAIGN_PATH, TIKTOK_EVENT, cleanLead, eventId, isEmail, isLeadError, pickSlug } from '@/lib/campaign'
import { loadCampaignSettings, loadGift } from '@/lib/campaign-load'
import { emailOutboxKey } from '@/lib/email'
import { claimLeads, signInWithCode } from '@/lib/login-code'
import { QUIZ_TYPES } from '@/lib/skin-quiz'
import { SITE_URL } from '@/lib/supabase/env'
import { createClient } from '@/lib/supabase/server'
import { cleanAds, sendTikTok } from '@/lib/tiktok-events'

export type LeadResult =
  | { ok: true; id: string; slug: string; skin: string | null; email: string; name: string; view: ReactNode; /** đã đăng nhập sẵn bằng email này */ verified: boolean; /** thư mã đã gửi được chưa */ sent: boolean }
  | { ok: false; field: string; error: string }

const skinOf = (v: unknown) => QUIZ_TYPES.find((t) => t.code === v)?.code
const UUID = /^[0-9a-f-]{36}$/

/** Gửi kết quả quảng cáo cho TikTok sau khi đã trả lời khách; chỉ khi khách đồng ý và quản trị viên đã điền mã Pixel */
async function reportAds(step: keyof typeof TIKTOK_EVENT, leadId: string, rawAds: unknown) {
  const ads = cleanAds(rawAds, new URL(SITE_URL).origin)
  if (!ads) return
  const h = await headers()
  const ip = clientIp(h), agent = h.get('user-agent') ?? undefined
  after(async () => {
    const { tiktok_pixel } = await loadCampaignSettings()
    if (tiktok_pixel) await sendTikTok({ pixel: tiktok_pixel, event: TIKTOK_EVENT[step], id: eventId(leadId, step), ip, agent, ads })
  })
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

/** Nhận biểu mẫu: lưu, trả về ngay cả công thức, và gửi mã xác nhận tới email. trap: ô ẩn, chỉ máy tự động mới điền. */
export async function submitLead(raw: unknown, trap: string, ads: unknown): Promise<LeadResult> {
  const h = await headers()
  // Mạng di động cho nhiều người dùng chung một địa chỉ IP, nên mức này để rộng; mỗi email còn giới hạn riêng trong cơ sở dữ liệu
  if (trap || !within(`lead:${clientIp(h)}`, 20)) return { ok: false, field: '', error: 'Bạn gửi quá nhanh. Hãy đợi một phút rồi thử lại.' }
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  // Đang đăng nhập thì công thức vào thẳng tài khoản đó
  const lead = cleanLead(auth.user?.email ? { ...(raw as object), email: auth.user.email } : raw)
  if (isLeadError(lead)) return { ok: false, ...lead }
  const slug = pickSlug(lead.segment, lead.answers)
  const skin = skinOf(lead.answers.da) ?? null
  const gift = await loadGift(slug, skin ?? undefined)
  if (!gift) return { ok: false, field: '', error: 'Chưa mở được công thức. Hãy thử lại sau ít phút.' }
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
  const [problem] = await Promise.all([verified ? claimLeads(supabase).then(() => null) : sendCode(supabase, lead.email, lead.name), reportAds('form', id, ads)])
  return { ok: true, id, slug, skin, email: lead.email, name: lead.name, verified, sent: !problem, view: <Gift gift={gift} skin={skin ?? undefined} /> }
}

/** Trình duyệt trong ứng dụng hay tải lại trang khi khách quay về từ hộp thư: mở lại đúng công thức vừa nhận */
export async function reopenGift(slug: string, skin: string | null): Promise<ReactNode> {
  const st = skinOf(skin)
  const gift = await loadGift(String(slug), st)
  return gift ? <Gift gift={gift} skin={st} /> : null
}

export async function confirmLead(email: string, code: string, leadId: string, ads: unknown): Promise<string | null> {
  const error = await signInWithCode(await createClient(), String(email), String(code))
  if (!error && UUID.test(leadId)) await reportAds('join', leadId, ads)
  return error
}

export async function resendCode(email: string, name: string): Promise<string | null> {
  const to = String(email).trim().toLowerCase()
  if (!isEmail(to) || !within(`lead-code:${clientIp(await headers())}`, 10)) return 'Hãy đợi một phút rồi thử lại.'
  return sendCode(await createClient(), to, String(name).trim().slice(0, 80) || undefined)
}
