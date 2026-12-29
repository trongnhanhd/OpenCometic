'use client'

import { useEffect, useState } from 'react'
import Icon from './Icon'
import { useEn } from './T'

type Theme = 'auto' | 'light' | 'dark'
const LABEL: Record<Theme, string> = { auto: 'Giao diện: theo máy', light: 'Giao diện: sáng', dark: 'Giao diện: tối' }
const LABEL_EN: Record<Theme, string> = { auto: 'Theme: system', light: 'Theme: light', dark: 'Theme: dark' }
const NEXT: Record<Theme, Theme> = { auto: 'dark', dark: 'light', light: 'auto' }

/** Áp chủ đề lên <html>: data-theme cho lựa chọn cố định, lớp auto-dark khi theo máy và máy đang tối */
export function applyTheme(t: Theme) {
  const root = document.documentElement
  if (t === 'auto') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', t)
  root.classList.toggle('auto-dark', t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
}

export default function ThemeToggle({ compact }: { compact?: boolean }) {
  const label = useEn() ? LABEL_EN : LABEL
  const [theme, setTheme] = useState<Theme | null>(null)
  useEffect(() => {
    const saved = localStorage.getItem('theme')
    // Đọc lựa chọn đã lưu sau khi gắn vào trang (localStorage không có ở máy chủ)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(saved === 'light' || saved === 'dark' ? saved : 'auto')
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme((localStorage.getItem('theme') as Theme | null) ?? 'auto')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  if (!theme) return compact ? <span className="theme-round" aria-hidden="true" /> : null
  const icon = theme === 'dark' ? 'dark_mode' : theme === 'light' ? 'light_mode' : 'brightness_auto'
  return (
    <button
      type="button"
      className={compact ? 'theme-round' : 'linkish theme-toggle'}
      aria-label={compact ? label[theme] : undefined}
      title={compact ? label[theme] : undefined}
      onClick={() => {
        const t = NEXT[theme]
        if (t === 'auto') localStorage.removeItem('theme')
        else localStorage.setItem('theme', t)
        applyTheme(t)
        setTheme(t)
      }}
    >
      <Icon name={icon} />{compact ? null : <> {label[theme]}</>}
    </button>
  )
}
