/**
 * Báo cho TikTok biết quảng cáo mang về một lượt đăng ký, gửi từ máy chủ vì trình duyệt trong ứng dụng hay chặn Pixel.
 * Chỉ gọi khi khách đã đồng ý trên trang đích. Chỉ gửi: tên bước, mã sự kiện, trang, mã lượt bấm quảng cáo, địa chỉ IP và tên trình duyệt.
 * Không gửi tên, email, số điện thoại, loại da hay câu trả lời. Trình duyệt gửi cùng mã sự kiện nên TikTok chỉ tính một lần.
 * Tài liệu: https://business-api.tiktok.com/portal/docs, mục Events API 2.0
 */
const URL_TRACK = 'https://business-api.tiktok.com/open_api/v1.3/event/track/'

/** Những gì trình duyệt gửi kèm khi khách đã đồng ý */
export type AdsContext = { ttclid?: string; ttp?: string; url?: string }
export type TikTokEvent = { pixel: string; event: string; id: string; ip?: string; agent?: string; ads: AdsContext; at?: number; test?: string }

const short = (v: unknown, re: RegExp) => (typeof v === 'string' && v.length <= 500 && re.test(v) ? v : undefined)
/** Giữ đúng ba giá trị, đúng dạng; địa chỉ trang bỏ mọi tham số trừ kênh và bài đăng */
export function cleanAds(raw: unknown, origin: string): AdsContext | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  let url: string | undefined
  try {
    const u = new URL(String(r.url ?? ''))
    if (u.origin === origin) {
      for (const k of [...u.searchParams.keys()]) if (!['utm_source', 'utm_campaign', 'ttclid'].includes(k)) u.searchParams.delete(k)
      u.hash = ''
      url = u.href.slice(0, 1000)
    }
  } catch { /* thiếu địa chỉ thì thôi */ }
  return { ttclid: short(r.ttclid, /^[\w.-]+$/), ttp: short(r.ttp, /^[\w.-]+$/), url }
}

export const tiktokBody = (e: TikTokEvent) => ({
  event_source: 'web', event_source_id: e.pixel, ...(e.test && { test_event_code: e.test }),
  data: [{
    event: e.event, event_id: e.id, event_time: Math.floor((e.at ?? Date.now()) / 1000),
    user: { ...(e.ads.ttclid && { ttclid: e.ads.ttclid }), ...(e.ads.ttp && { ttp: e.ads.ttp }), ...(e.ip && e.ip !== 'unknown' && { ip: e.ip }), ...(e.agent && { user_agent: e.agent.slice(0, 500) }) },
    ...(e.ads.url && { page: { url: e.ads.url } }),
  }],
})

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** Gửi, thử lại hai lần khi mạng lỗi hoặc TikTok báo bận. Không bao giờ ném lỗi: đo hỏng thì khách vẫn dùng trang bình thường. */
export async function sendTikTok(e: TikTokEvent, waits = [1000, 4000]): Promise<boolean> {
  const token = process.env.TIKTOK_EVENTS_ACCESS_TOKEN?.trim()
  if (!token) return false
  const body = JSON.stringify(tiktokBody({ test: process.env.TIKTOK_TEST_EVENT_CODE?.trim(), ...e }))
  for (let i = 0; ; i++) {
    let problem: string
    let again = true
    try {
      const res = await fetch(URL_TRACK, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Access-Token': token }, body, signal: AbortSignal.timeout(8000) })
      const out = (await res.json().catch(() => null)) as { code?: number; message?: string } | null
      if (res.ok && out?.code === 0) return true
      problem = `${res.status} ${out?.code ?? ''} ${out?.message ?? ''}`
      // Sai mã hay sai dữ liệu thì gửi lại cũng vậy; 40100 là quá nhiều yêu cầu
      again = res.status >= 500 || res.status === 429 || out?.code === 40100 || (out?.code ?? 0) >= 50000
    } catch (err) {
      problem = err instanceof Error ? err.message : String(err)
    }
    if (!again || i >= waits.length) { console.error(`TikTok Events API: ${e.event} chưa gửi được: ${problem}`); return false }
    await wait(waits[i])
  }
}
