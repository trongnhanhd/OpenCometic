'use client'

import { useState, useTransition } from 'react'
import { saveQuoteAction } from '@/app/recipes/editor-actions'
import { IconFace } from '@/components/recipes/IconTool'
import type { Offer } from '@/lib/costing'
import { parseGrams, parseVnd } from '@/lib/price-import'

/** Ghi giá một nguyên liệu ở một nơi mua, lưu vào sổ giá riêng của người dùng */
export function QuoteForm({ item, shops, onSaved, icon = false }: { item: { id: string }; shops: string[]; onSaved: (o: Offer) => void; /** nút lưu chỉ có biểu tượng, rê chuột mới hiện chữ */ icon?: boolean }) {
  const [price, setPrice] = useState('')
  const [pack, setPack] = useState('')
  const [shop, setShop] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  function save() {
    const price_vnd = parseVnd(price)
    const pack_g = parseGrams(pack)
    if (price_vnd === null) return setError('Giá chưa đúng, ví dụ 120000 hoặc 120k.')
    if (pack_g === null) return setError('Khối lượng chưa đúng, ví dụ 500 hoặc 1kg.')
    if (!shop.trim()) return setError('Ghi tên nơi mua để so sánh.')
    setError(null)
    start(async () => {
      const offer = { ingredient_id: item.id, supplier: shop.replace(/\s+/g, ' ').trim(), price_vnd, pack_g }
      const res = await saveQuoteAction(offer)
      if (res.error) return setError(res.error)
      onSaved({ ...offer, kind: 'mine' })
      setPrice(''); setPack(''); setShop('')
    })
  }
  // Nằm trong form của trình soạn nên không dùng <form> lồng nhau
  return (
    <div className="quote-form">
      <label>Giá một gói<input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="120k" autoComplete="off" /></label>
      <label>Gói nặng<input value={pack} onChange={(e) => setPack(e.target.value)} placeholder="500 g hoặc 1kg" autoComplete="off" /></label>
      <label>Nơi mua<input list="quote-shops" value={shop} onChange={(e) => setShop(e.target.value)} maxLength={120} placeholder="Tên cửa hàng" autoComplete="off" /></label>
      <datalist id="quote-shops">{shops.map((s) => <option key={s} value={s} />)}</datalist>
      {icon
        ? <button type="button" className="ico-tool main" aria-label="Lưu giá" aria-busy={pending} disabled={pending} onClick={save}><IconFace icon="save" text={pending ? 'Đang lưu…' : 'Lưu giá'} /></button>
        : <button type="button" className="btn small pill" disabled={pending} onClick={save}>{pending ? 'Đang lưu…' : 'Lưu giá'}</button>}
      {error && <p className="error small wide m-0" role="alert">{error}</p>}
    </div>
  )
}

/** Ô số: cho phép xoá trắng khi đang gõ, chỉ nhận giá trị trong khoảng, rời ô thì hiện lại giá trị đang dùng */
export function NumField({ label, value, min, max, onValue }: { label: string; value: number; min: number; max: number; onValue: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null)
  return (
    <label>{label}
      <input type="number" min={min} max={max} step="any" value={text ?? value} onBlur={() => setText(null)}
        onChange={(e) => {
          setText(e.target.value)
          const v = Number(e.target.value)
          if (e.target.value !== '' && v >= min && v <= max) onValue(v)
        }} />
    </label>
  )
}
