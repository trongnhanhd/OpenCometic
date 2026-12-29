'use client'

import Link from '@/components/Link'
import { useState } from 'react'
import { savePrices } from '@/app/my/prices/actions'

type Item = { id: string; name_vi: string; inci_name: string | null }

/** Điền giá cho các nguyên liệu còn thiếu của một công thức. Dòng để trống thì bỏ qua; đã điền một ô thì trình duyệt nhắc điền nốt ô kia. */
export default function NeedPrices({ slug, items }: { slug: string; items: Item[] }) {
  const [started, setStarted] = useState<Record<string, boolean>>({})
  const watch = (id: string) => (e: React.FormEvent<HTMLFieldSetElement>) => {
    const some = [...e.currentTarget.querySelectorAll<HTMLInputElement>('input:not([type=hidden])')].some((x) => x.value.trim())
    setStarted((s) => (!!s[id] === some ? s : { ...s, [id]: some }))
  }
  return (
    <form action={savePrices} className="need-prices">
      <input type="hidden" name="cong-thuc" value={slug} />
      {items.map((i) => (
        <fieldset key={i.id} onInput={watch(i.id)}>
          <legend className="sr-only">{i.name_vi}</legend>
          <input type="hidden" name="ing" value={i.id} />
          <input type="hidden" name={`name-${i.id}`} value={i.name_vi} />
          <div className="need-name"><Link className="row-title" href={`/ingredients/${i.id}`}>{i.name_vi}</Link>{i.inci_name && <span className="row-sub">{i.inci_name}</span>}</div>
          <label className="field"><span>Giá gói (đồng)</span><input name={`price-${i.id}`} inputMode="numeric" placeholder="120000" required={!!started[i.id]} /></label>
          <label className="field"><span>Khối lượng gói (g)</span><input name={`pack-${i.id}`} inputMode="decimal" placeholder="500" required={!!started[i.id]} /></label>
        </fieldset>
      ))}
      <div className="row">
        <button className="btn pill" type="submit" disabled={!Object.values(started).some(Boolean)}>Lưu giá</button>
        <Link className="btn secondary pill" href={`/recipes/${slug}/mua`}>Xem danh sách đi chợ</Link>
      </div>
    </form>
  )
}
