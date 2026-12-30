'use client'

import { ShowMore } from '@/components/NavIcon'
import Link from '@/components/Link'
import { useState } from 'react'
import Icon from '@/components/Icon'
import { formatVnd } from '@/lib/labels'
import { MAKER_KIND, madePrice, type MadeMaker, type MadeQuote } from '@/lib/made'

/** Hiện chừng này nơi làm, còn lại nằm sau nút xem thêm */
const SHOWN = 4

/** Ô chọn nơi làm: OpenCosmetic, cửa hàng hoặc chuyên gia đã được xác nhận. Chỉ có OpenCosmetic thì không cần chọn. */
export default function MakerPick({ quote: q, grams, maker, onPick, admin }: { quote: MadeQuote; grams: number; maker: MadeMaker | null; onPick: (id: string | null) => void; admin: boolean }) {
  const [all, setAll] = useState(false)
  const days = (n: number | null) => `${n ?? q.lead_days} ngày`
  if (q.makers.length === 0)
    return (
      <p className="small muted m-0">
        OpenCosmetic làm trong khoảng {days(null)} sau khi nhận {q.allow_cod ? 'đơn' : 'tiền'}.{q.producer && ` Nơi làm: ${q.producer}.`}
        {admin && <> Chưa có cửa hàng, chuyên gia nào được xác nhận nên khách chưa thấy ô chọn. <Link href="/admin/dat-lam?muc=noi-lam">Thêm nơi làm</Link></>}
      </p>
    )
  const list = all ? q.makers : q.makers.filter((m, i) => i < SHOWN || m.id === maker?.id)
  return (
    <fieldset className="maker-pick">
      <legend>Nơi làm</legend>
      {q.self && (
        <label className={maker ? '' : 'on'}>
          <input type="radio" name="maker" checked={!maker} onChange={() => onPick(null)} />
          <span><strong>OpenCosmetic</strong><span className="small muted">Làm {days(null)}</span></span>
          <span className="maker-price">{formatVnd(madePrice(q, grams))}</span>
        </label>
      )}
      {list.map((m) => (
        <label key={m.id} className={m.id === maker?.id ? 'on' : ''}>
          <input type="radio" name="maker" checked={m.id === maker?.id} onChange={() => onPick(m.id)} />
          <span>
            <strong>{m.name} <Icon name="verified" label="Đã được xác nhận" /></strong>
            <span className="small muted">{[m.title ? `${MAKER_KIND[m.kind]}, ${m.title}` : MAKER_KIND[m.kind], `làm ${days(m.lead_days)}`, m.rating != null && `${Number(m.rating).toLocaleString('vi-VN')}/5 sao`, m.done > 0 && `${m.done} đơn đã xong`].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="maker-price">{formatVnd(madePrice(q, grams, m.price_pct))}</span>
        </label>
      ))}
      {list.length < q.makers.length && <ShowMore small noun="nơi làm" left={q.makers.length - list.length} onClick={() => setAll(true)} />}
      {maker ? (
        <p className="small m-0">
          {maker.intro && <>{maker.intro}. </>}Nơi sản xuất: {maker.producer}.{maker.user_id && <> <Link href={`/u/${maker.user_id}`} target="_blank">Xem hồ sơ</Link></>}
          <span className="block muted">Bạn trả tiền cho OpenCosmetic. Sau đó {maker.name} nhận công thức, tên, số điện thoại và địa chỉ của bạn để làm và gửi hàng.</span>
        </p>
      ) : q.producer && <p className="small m-0">Nơi sản xuất: {q.producer}.</p>}
    </fieldset>
  )
}
