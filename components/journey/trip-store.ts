'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { readTrips, type Trips } from '@/lib/trip'

const KEY = 'oc-duong-di'
const EVENT = 'oc-duong-di'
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

/** Sắp lưu công thức mới: đường đi vừa rồi chuyển sang công thức vừa lưu. Lưu lỗi thì gọi lại với false. */
export const markSaving = (on = true) => updateTrips((t) => ({ ...t, saved: on ? Date.now() : undefined }))
