// Khoá máy tự động: quản trị viên đóng mở ở /admin/khoa-may, proxy.ts hỏi ở đây khi gặp máy tự động (lib/bot-guard.ts).
import { SUPABASE_KEY, SUPABASE_URL } from './supabase/env.ts'

type State = { open: boolean; until: number; reading: Promise<boolean> | null }
// proxy.ts và trang quản trị được đóng gói riêng nên biến của module có nhiều bản; globalThis thì chỉ có một
const state: State = ((globalThis as { __botLock?: State }).__botLock ??= { open: false, until: 0, reading: null })
const KEEP_MS = 30_000

async function read(): Promise<boolean> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/bot_lock?select=open`, { headers: { apikey: SUPABASE_KEY }, cache: 'no-store', signal: AbortSignal.timeout(2000) })
  if (!res.ok) throw new Error(`bot_lock: HTTP ${res.status}`)
  return ((await res.json()) as { open: boolean }[])[0]?.open === true
}

/** Khoá đang mở thì máy tự động được vào. Giữ kết quả 30 giây để bot gọi dồn dập không thành từng ấy lượt hỏi CSDL. Không đọc được thì coi như đang đóng. */
export async function botsAllowed(): Promise<boolean> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return false
  if (Date.now() < state.until) return state.open
  state.reading ??= read()
    .catch((error) => { console.error(error); return false })
    .then((open) => { keepBotLock(open); state.reading = null; return open })
  return state.reading
}

/** Vừa đóng hoặc mở xong: áp dụng ngay, không chờ hết 30 giây */
export function keepBotLock(open: boolean) {
  state.open = open
  state.until = Date.now() + KEEP_MS
}
