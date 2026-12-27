'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { dropLesson, saveLessons } from '@/app/khoa-hoc/actions'
import type { LessonRef } from '@/lib/course'

const KEY = 'oc-khoa-hoc'
const EVENT = 'oc-khoa-hoc'
const read = () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } }
const listen = (cb: () => void) => {
  window.addEventListener('storage', cb)
  window.addEventListener(EVENT, cb)
  return () => { window.removeEventListener('storage', cb); window.removeEventListener(EVENT, cb) }
}
const idsOf = (raw: string): number[] => {
  try {
    const x: unknown = JSON.parse(raw || '[]')
    return Array.isArray(x) ? x.filter((n): n is number => Number.isInteger(n)) : []
  } catch { return [] }
}
/** false: trình duyệt không cho lưu (chế độ riêng tư, hết chỗ) */
function write(ids: number[]): boolean {
  try {
    if (ids.length) localStorage.setItem(KEY, JSON.stringify(ids))
    else localStorage.removeItem(KEY)
  } catch { return false }
  window.dispatchEvent(new Event(EVENT))
  return true
}

type Course = {
  lessons: LessonRef[]
  done: ReadonlySet<number>
  /** bài kế tiếp chưa học; hết bài thì null */
  next: LessonRef | null
  /** tiến độ chỉ nằm trên máy này, nên mời đăng nhập để giữ */
  local: boolean
  /** lần lưu gần nhất chưa được */
  failed: boolean
  mark: (id: number, on: boolean) => void
}
const Ctx = createContext<Course | null>(null)
export function useCourse(): Course {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCourse phải nằm trong CourseProvider')
  return c
}

/**
 * Tiến độ học. Khách: lưu trên trình duyệt. Đã đăng nhập: lưu vào tài khoản, và phần đã học lúc còn là khách được chuyển vào một lần rồi xoá khỏi trình duyệt.
 */
export default function CourseProvider({ lessons, signedIn, saved, children }: { lessons: LessonRef[]; signedIn: boolean; /** null: khách, hoặc chưa đọc được */ saved: number[] | null; children: ReactNode }) {
  const raw = useSyncExternalStore(listen, read, () => '')
  const local = useMemo(() => idsOf(raw), [raw])
  const [mine, setMine] = useState<number[]>(saved ?? [])
  const [failed, setFailed] = useState(false)
  const online = signedIn && saved !== null

  useEffect(() => {
    if (!online || !local.length) return
    let on = true
    saveLessons(local).then((ok) => {
      if (!on || !ok) return
      setMine((m) => [...new Set([...m, ...local])])
      write([])
    }).catch(() => { /* mất mạng: lần mở sau chuyển tiếp */ })
    return () => { on = false }
  }, [online, local])

  const mark = useCallback((id: number, on: boolean) => {
    const put = (list: number[]) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id))
    if (!online) { setFailed(!write(put(idsOf(read())))); return }
    setFailed(false)
    setMine(put)
    ;(on ? saveLessons([id]) : dropLesson(id)).catch(() => false).then((ok) => {
      if (ok) return
      setMine((m) => (on ? m.filter((x) => x !== id) : [...new Set([...m, id])]))
      setFailed(true)
    })
  }, [online])

  const value = useMemo<Course>(() => {
    const done = new Set([...mine, ...local].filter((id) => lessons.some((l) => l.id === id)))
    return { lessons, done, next: lessons.find((l) => !done.has(l.id)) ?? null, local: !online, failed, mark }
  }, [lessons, mine, local, online, failed, mark])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
