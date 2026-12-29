'use client'

import Link from '@/components/Link'
import { useActionState, useState } from 'react'
import { addMissingToPantry, type PantryNamesResult } from '@/app/my/pantry/actions'
import Icon from '@/components/Icon'
import IngredientNamesBox from '@/components/IngredientNamesBox'
import { loadFullList } from '@/components/IngredientPick'
import { toMatchable, type Matchable } from '@/lib/ingredient-names'

const LABEL = 'Gõ tên nguyên liệu bạn đang có mà thư viện chưa có. Nhiều tên thì mỗi dòng một tên.'
const SAMPLE = 'Tinh dầu bưởi tự chưng'

function Result({ result }: { result: PantryNamesResult | null }) {
  return (
    <p className={`small m-0${result && !result.ok ? ' error-text' : ''}`} role="status">
      {result?.text}{result?.ok && <> <Link href="/my/pantry" prefetch={false}>Mở tủ của tôi</Link></>}
    </p>
  )
}

/** Nút đầu trang thư viện: ghi thẳng vào tủ nguyên liệu mà thư viện chưa có, không phải chờ duyệt đề xuất */
export default function AddMissing() {
  const [result, action, busy] = useActionState(addMissingToPantry, null)
  const [text, setText] = useState('')
  const [options, setOptions] = useState<Matchable[] | null>(null)
  // Lưu xong thì xoá ô nhập; lỗi thì giữ chữ đã gõ
  const [seen, setSeen] = useState(result)
  if (result !== seen) {
    setSeen(result)
    if (result?.ok) setText('')
  }
  // Danh sách thư viện chỉ tải khi mở; chưa tải xong (hoặc lỗi) thì máy chủ tự khớp tên
  const load = () => { if (!options) loadFullList().then((list) => setOptions(list.map(toMatchable)), () => {}) }
  return (
    <details className="lib-missing" onToggle={(e) => { if (e.currentTarget.open) load() }}>
      <summary className="btn pill lib-missing-btn"><Icon name="add_circle" /> Thêm nguyên liệu còn thiếu vào tủ</summary>
      <form action={action} className="card panel pantry-names">
        {options
          ? <IngredientNamesBox id="lib-missing-names" name="names" rows={2} options={options} value={text} onChange={setText} label={LABEL} placeholder={SAMPLE} />
          : (
            <div className="names-box">
              <label htmlFor="lib-missing-names" className="small">{LABEL}</label>
              <textarea id="lib-missing-names" name="names" rows={2} maxLength={6000} placeholder={SAMPLE} value={text} onChange={(e) => setText(e.target.value)} />
            </div>
          )}
        <div className="lib-missing-foot">
          <button className="btn pill small-btn" type="submit" disabled={busy}>{busy ? 'Đang thêm…' : 'Thêm vào tủ'}</button>
          <Link className="small" href="/ingredients/propose" prefetch={false}>Đề xuất đưa vào thư viện chung</Link>
        </div>
        <Result result={result} />
      </form>
    </details>
  )
}

/** Tìm không ra: một lần bấm là ghi đúng tên vừa tìm vào tủ */
export function AddThisToPantry({ name }: { name: string }) {
  const [result, action, busy] = useActionState(addMissingToPantry, null)
  return (
    <form action={action}>
      <input type="hidden" name="names" value={name} />
      {!result?.ok && <button className="btn pill small-btn mt-s" type="submit" disabled={busy}><Icon name="inventory_2" /> {busy ? 'Đang thêm…' : `Thêm “${name}” vào tủ`}</button>}
      <Result result={result} />
    </form>
  )
}
