'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { fileAway, readTrips, type Trips } from '@/lib/trip'

const KEY = 'oc-duong-di'
const EVENT = 'oc-duong-di'
/** Công thức mình soạn gần nhất, để lần làm việc sau bản đồ mời làm tiếp */
export const LAST_KEY = 'oc-cong-thuc'
/** Công thức mới đang soạn, chưa lưu: để bản đồ ở các thẻ trình duyệt khác bám theo */
export const DRAFT_KEY = 'oc-dang-soan'
/** Giá trị của LAST_KEY khi vừa lưu hồ sơ: bản đồ để trống cho tới khi mở một công thức khác */
export const FILED = '-'
const read = () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } }
const listen = (cb: () => void) => {
  window.addEventListener('storage', cb)
  window.addEventListener(EVENT, cb)
  return () => { window.removeEventListener('storage', cb); window.removeEventListener(EVENT, cb) }
}

/** Đường đi đã lưu trên máy này; khi dựng trang ở máy chủ thì chưa có gì */
export function useTrips(): Trips {
  const raw = useSyncExternalStore(listen, read, () => '')
  return useMemo(() => readTrips(raw), [raw])
}

export function updateTrips(change: (t: Trips) => Trips) {
  const old = readTrips(read())
  const next = change(old)
  if (next === old) return
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { return /* chế độ riêng tư: bản đồ chỉ sáng trang đang mở */ }
  window.dispatchEvent(new Event(EVENT))
}

/** Vừa lưu hồ sơ thì bản đồ làm mới, không mời làm tiếp công thức nào */
export const useFiled = () => useSyncExternalStore(listen, () => { try { return localStorage.getItem(LAST_KEY) === FILED } catch { return false } }, () => false)

/** Làm mới bản đồ sau khi lưu hồ sơ của công thức key */
export function renewMap(key: string) {
  try { localStorage.setItem(LAST_KEY, FILED); localStorage.removeItem(DRAFT_KEY) } catch { /* chế độ riêng tư */ }
  updateTrips((t) => fileAway(t, key))
}

/** Sắp lưu công thức mới: đường đi vừa rồi chuyển sang công thức vừa lưu. Lưu lỗi thì gọi lại với false. */
export const markSaving = (on = true) => updateTrips((t) => ({ ...t, saved: on ? Date.now() : undefined }))
