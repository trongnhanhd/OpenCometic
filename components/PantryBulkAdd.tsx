'use client'

import { useState } from 'react'
import IngredientNamesBox from '@/components/IngredientNamesBox'
import { loadFullList } from '@/components/IngredientPick'
import { ingLabel, type Matchable } from '@/lib/ingredient-names'

const LABEL = 'Mỗi dòng một tên, hoặc cách nhau bằng dấu phẩy. Tên chưa có trong thư viện vẫn được lưu là nguyên liệu tự nhập.'
const SAMPLE = 'Glycerin, Dầu dừa, Niacinamide\nTinh dầu bưởi tự chưng'

/**
 * Nhập nhiều tên một lúc vào tủ. Danh sách thư viện chỉ tải khi mở mục này; chưa tải xong (hoặc lỗi)
 * thì ô vẫn gửi được, máy chủ tự khớp tên.
 */
export default function PantryBulkAdd({ custom, action }: { custom: Matchable[]; action: (form: FormData) => Promise<void> }) {
  const [options, setOptions] = useState<Matchable[] | null>(null)
  const load = () => {
    if (options) return
    loadFullList().then(
      (list) => setOptions([...list.map((i) => ({ id: i.id, label: ingLabel(i.name_vi, i.inci), inci: i.inci, names: [i.name_vi, i.name_en ?? ''].filter(Boolean) })), ...custom]),
      () => {}, // lỗi mạng: giữ ô thường
    )
  }
  return (
    <details className="pantry-bulk" onToggle={(e) => { if (e.currentTarget.open) load() }}>
      <summary>Nhập nhiều tên một lúc</summary>
      <form action={action} className="pantry-names">
        {options
          ? <IngredientNamesBox id="pantry-names" name="names" rows={3} options={options} label={LABEL} placeholder={SAMPLE} />
          : (
            <div className="names-box">
              <label htmlFor="pantry-names" className="small">{LABEL}</label>
              <textarea id="pantry-names" name="names" rows={3} maxLength={6000} placeholder={SAMPLE} />
            </div>
          )}
        <div><button className="btn secondary pill small-btn" type="submit">Thêm tất cả</button></div>
      </form>
    </details>
  )
}
