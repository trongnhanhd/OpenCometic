'use client'

import { useEffect } from 'react'

/** Yên bao lâu thì coi là đã vuốt xong */
const REST_MS = 180

/** Trên màn cảm ứng: đánh dấu <html data-vuot> trong lúc trang đang cuộn, để hình động đứng lại và việc vuốt được mượt (app/globals.css). */
export default function ScrollCalm() {
  useEffect(() => {
    if (!matchMedia('(pointer: coarse)').matches) return
    const root = document.documentElement
    let last = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const rest = () => {
      const left = REST_MS - (performance.now() - last)
      if (left > 0) { timer = setTimeout(rest, left); return }
      timer = undefined
      delete root.dataset.vuot
    }
    const move = () => {
      last = performance.now()
      if (timer !== undefined) return
      root.dataset.vuot = ''
      timer = setTimeout(rest, REST_MS)
    }
    window.addEventListener('scroll', move, { passive: true })
    return () => { window.removeEventListener('scroll', move); clearTimeout(timer); delete root.dataset.vuot }
  }, [])
  return null
}
