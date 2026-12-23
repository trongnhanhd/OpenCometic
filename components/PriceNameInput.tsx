'use client'

import { useState } from 'react'
import { loadFullList } from '@/components/IngredientPick'
import { ingLabel } from '@/lib/ingredient-names'

/** Ô tên của khung thêm một giá. Danh sách gợi ý chỉ tải khi bấm vào ô; chưa tải xong thì vẫn gửi được, máy chủ tự khớp tên. */
export default function PriceNameInput({ custom, preset }: { custom: string[]; preset: string }) {
  const [names, setNames] = useState<string[] | null>(null)
  const load = () => {
    if (!names) loadFullList().then((list) => setNames([...list.map((i) => ingLabel(i.name_vi, i.inci)), ...custom]), () => {})
  }
  return (
    <>
      <datalist id="price-ing-options">{(names ?? custom).map((n, i) => <option key={i} value={n} />)}</datalist>
      <input name="name" list="price-ing-options" required autoComplete="off" maxLength={120} defaultValue={preset} onFocus={load}
        placeholder="Gõ tên tiếng Việt, tiếng Anh hoặc INCI" />
    </>
  )
}
