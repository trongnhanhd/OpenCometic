'use client'

import { useState } from 'react'
import FormulaInput from '@/components/FormulaInput'
import Icon from '@/components/Icon'
import Term from '@/components/Term'
import { MAX_CLAIM } from '@/lib/claims'
import { SAMPLES, findSample, type LabelSample } from '@/lib/label-sample'

const PLACEHOLDER = `Cách 1, cho người tiêu dùng: dán nguyên đoạn thành phần trên bao bì, cách nhau bằng dấu phẩy.
Aqua, Glycerin, Niacinamide, Phenoxyethanol...

Cách 2, cho R&D và tự pha: mỗi dòng một chất kèm tỷ lệ để kiểm tra pháp lý chính xác.
Niacinamide ; 5%
Panthenol ; 2%`

type Values = { text: string; claim: string; productType: 'leave_on' | 'rinse_off' }
const TYPE_NAME = { leave_on: 'Lưu trên da', rinse_off: 'Rửa trôi' } as const

/** Các ô nhập của trang phân tích nhãn: chọn nhãn mẫu thì điền sẵn cả ba ô */
export default function LabelFields({ initial, maxLength, children }: { initial: Values; maxLength: number; /** các ô khác nằm cùng hàng với loại sản phẩm */ children?: React.ReactNode }) {
  const [v, setV] = useState(initial)
  // Ô thành phần tự giữ chữ đang gõ (để hoàn tác khi làm sạch), nên đổi khoá là nạp lại nội dung mới
  const [fill, setFill] = useState(0)
  const [mine, setMine] = useState<Values | null>(null)
  const sample = findSample(v.text)

  function load(next: Values) {
    setV(next)
    setFill((n) => n + 1)
  }
  function pick(s: LabelSample) {
    // Giữ lại nội dung người dùng tự nhập để lấy về được
    if (!sample && (v.text.trim() || v.claim.trim())) setMine(v)
    load({ text: s.text, claim: s.claim, productType: s.productType })
  }

  return (
    <>
      <div className="sample-pick" role="group" aria-label="Dùng thử mẫu nhãn sản phẩm">
        <span className="small muted"><Icon name="auto_awesome" /> Dùng thử mẫu nhãn:</span>
        {SAMPLES.map((s) => (
          <button key={s.key} type="button" className={`chip${sample === s ? ' active' : ''}`} aria-pressed={sample === s} onClick={() => pick(s)}>
            Mẫu {s.key}: {s.name} <span className="tiny">({TYPE_NAME[s.productType]})</span>
          </button>
        ))}
      </div>
      {(sample || mine) && (
        <p className="sample-note small" role="status">
          {sample && <span><Icon name="lightbulb" /> Bấm Phân tích để xem kết quả mẫu (không trừ lượt miễn phí).</span>}
          {mine && <button type="button" className="link-btn" onClick={() => { load(mine); setMine(null) }}>Lấy lại nhãn bạn đang nhập</button>}
        </p>
      )}
      <FormulaInput
        key={fill}
        defaultValue={v.text}
        onText={(text) => { setV((x) => ({ ...x, text })) }}
        maxLength={maxLength}
        label="Bảng thành phần"
        placeholder={PLACEHOLDER}
        rows={8}
        scan
      />
      <p className="small muted m-0"><Term k="inci">INCI là gì?</Term></p>
      <label className="field"><span>Lời quảng cáo trên bao bì (không bắt buộc)</span>
        <textarea name="c" rows={2} maxLength={MAX_CLAIM} value={v.claim} onChange={(e) => setV({ ...v, claim: e.target.value })} placeholder="ví dụ: Dưỡng ẩm, làm sáng da, chiết xuất rau má, không chất bảo quản" />
      </label>
      <div className="form-row even">
        <label className="field"><span>Loại sản phẩm</span>
          <select name="pt" value={v.productType} onChange={(e) => setV({ ...v, productType: e.target.value === 'rinse_off' ? 'rinse_off' : 'leave_on' })}>
            <option value="leave_on">Lưu trên da (kem, serum, toner…)</option>
            <option value="rinse_off">Rửa trôi (sữa rửa mặt, dầu gội…)</option>
          </select>
        </label>
        {children}
      </div>
    </>
  )
}
