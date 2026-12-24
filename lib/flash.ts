import { cookies } from 'next/headers'

/**
 * Thông báo một lần sau khi chuyển hướng ("Đã lưu", "Lỗi: …").
 * Lưu trong cookie ngắn hạn thay vì chuỗi trên URL, để không ai gửi được liên kết
 * hiển thị một thông báo giả trên trang của OpenCosmetic.
 */
export { FLASH_COOKIE } from './flash-name'
import { FLASH_COOKIE } from './flash-name'
export type Flash = { kind: 'ok' | 'err'; message: string }

export const flashCookieOptions = {
  path: '/',
  sameSite: 'lax' as const,
  maxAge: 30,
  secure: process.env.NODE_ENV === 'production',
}

// Next giải mã cookie hai lần sau Server Action, nên dấu % trong thông báo ("tối đa 50%") làm hỏng trang: ghi dấu này dạng \u0025
export const encodeFlash = (kind: Flash['kind'], message: string) => JSON.stringify({ kind, message: message.slice(0, 500) }).replaceAll('%', '\\u0025')

/** Gọi trong Server Action trước redirect(). */
export async function setFlash(kind: Flash['kind'], message: string) {
  ;(await cookies()).set(FLASH_COOKIE, encodeFlash(kind, message), flashCookieOptions)
}

export async function readFlash(): Promise<Flash | null> {
  const raw = (await cookies()).get(FLASH_COOKIE)?.value
  if (!raw) return null
  try {
    const f = JSON.parse(raw) as Flash
    return (f.kind === 'ok' || f.kind === 'err') && typeof f.message === 'string' ? f : null
  } catch {
    return null
  }
}
