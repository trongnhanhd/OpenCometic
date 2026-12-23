'use client'

import { useState, type ReactNode } from 'react'
import Icon, { type IconName } from '@/components/Icon'

export type AddTab = { key: string; icon: IconName; label: string; body: ReactNode }

// Thêm bằng form thì trang dựng lại: nhớ thẻ đang mở để không nhảy về thẻ đầu
let lastTab = ''
const remember = (key: string) => { lastTab = key }

/** Ba cách thêm vào giỏ: nguyên liệu lẻ, nguyên bộ, theo gợi ý. */
export default function AddTabs({ tabs }: { tabs: AddTab[] }) {
  const [cur, setCur] = useState(() => (tabs.some((t) => t.key === lastTab) ? lastTab : tabs[0].key))
  const open = (key: string) => {
    remember(key)
    setCur(key)
  }
  return (
    <>
      <div className="seg-bar" role="radiogroup" aria-label="Cách mua">
        {tabs.map((t) => (
          <label key={t.key}><input type="radio" name="shop-tab" checked={cur === t.key} onChange={() => open(t.key)} /><span><Icon name={t.icon} /> {t.label}</span></label>
        ))}
      </div>
      {tabs.map((t) => <div key={t.key} hidden={cur !== t.key} className="add-body">{t.body}</div>)}
    </>
  )
}
