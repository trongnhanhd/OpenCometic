'use client'

import { useState } from 'react'
import type { CheckoutInfo } from '@/app/kits/shop-actions'
import type { MadeQuote, MadeSource } from '@/lib/made'
import GroupForm from './GroupForm'
import MadeForm from './MadeForm'

/** Hai cách đặt: riêng (trả tiền là làm ngay) hoặc chung với người khác để chia giá. Công thức không gom được thì chỉ có đặt riêng. */
export default function MadeWays({ source, quote: q, info, grams, admin, group }: { source: MadeSource; quote: MadeQuote; info: CheckoutInfo; grams?: number; admin: boolean; /** mở sẵn cách đặt chung: "1", hoặc mã nơi làm */ group?: string }) {
  const [together, setTogether] = useState(!!group || q.groups.some((g) => g.mine))
  const alone = <MadeForm source={source} quote={q} info={info} grams={grams} admin={admin} />
  if (!q.group_hours || !('recipeId' in source)) return alone
  const people = q.groups.reduce((n, g) => n + g.people, 0)
  const way = (on: boolean, title: string, hint: string) => (
    <label className={together === on ? 'on' : ''}>
      <input type="radio" name="way" checked={together === on} onChange={() => setTogether(on)} />
      <span><strong>{title}</strong><span className="small muted">{hint}</span></span>
    </label>
  )
  return (
    <>
      <fieldset className="maker-pick made-ways">
        <legend>Cách đặt</legend>
        {way(false, 'Đặt riêng', 'Trả tiền xong là bắt đầu làm')}
        {way(true, 'Đặt chung', people ? `${people} người đang gom, chia giá theo khối lượng` : `Gom ${q.group_hours} giờ, càng đông giá càng thấp`)}
      </fieldset>
      {together ? <GroupForm recipeId={source.recipeId} quote={q} info={info} grams={grams} at={group} /> : alone}
    </>
  )
}
