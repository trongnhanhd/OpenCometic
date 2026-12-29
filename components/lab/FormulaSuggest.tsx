'use client'

import Link from '@/components/Link'
import { useEffect, useState } from 'react'
import Icon from '@/components/Icon'
import type { FormulaKind, SuggestedFormula } from '@/lib/formula-suggest'
import { CONCERN_SHORT, SKIN_TYPE, label } from '@/lib/labels'
import type { ProductType } from '@/lib/lab'
import type { ProfileInput } from '@/lib/skin-research'

const KIND: Record<FormulaKind, string> = { own: 'Chỉ dành cho hồ sơ này', pro: 'Công thức Pro', gentle: 'Công thức dịu nhẹ', open: 'Mẫu công thức', recipe: 'Thư viện công thức' }
const FIRST = 4

/** Công thức trang gợi ý cho hồ sơ da đang chọn; bấm Dùng là đưa nguyên liệu và tỷ lệ vào bảng. Bảng đã có công thức thì phần này gập lại */
export default function FormulaSuggest({ profile, profileName, pt, category, empty, first, onUse }: {
  profile: ProfileInput
  profileName?: string
  pt: ProductType
  category: string
  /** bảng tỷ lệ còn trống */
  empty: boolean
  /** Gợi ý máy chủ đã tính sẵn cùng trang, cho đúng hồ sơ và nhóm sản phẩm lúc mở */
  first?: SuggestedFormula[] | null
  onUse: (f: SuggestedFormula & { rows: { id: string; pct: number }[] }) => void
}) {
  const [open, setOpen] = useState(empty)
  // Vừa đưa công thức vào thì gập lại, xoá hết bảng thì mở ra
  const [wasEmpty, setWasEmpty] = useState(empty)
  if (wasEmpty !== empty) { setWasEmpty(empty); setOpen(empty) }
  const [all, setAll] = useState(false)
  const ask = JSON.stringify({ profile, pt, category })
  const [got, setGot] = useState<{ ask: string; list: SuggestedFormula[] | null } | null>(first ? { ask, list: first } : null)
  const have = got?.list ? got.ask : null
  useEffect(() => {
    if (!open || have === ask) return
    const ctl = new AbortController()
    // Đợi người dùng chọn xong vài ô rồi mới hỏi máy chủ
    const t = setTimeout(() => {
      fetch('/lab/goi-y', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ask, signal: ctl.signal })
        .then((r) => (r.ok ? (r.json() as Promise<SuggestedFormula[]>) : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((list) => setGot({ ask, list }), () => { if (!ctl.signal.aborted) setGot({ ask, list: null }) })
    }, 300)
    return () => { clearTimeout(t); ctl.abort() }
  }, [ask, open, have])
  const list = got?.list ?? []
  const shown = all ? list : list.slice(0, FIRST)
  return (
    <details className="formula-suggest" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary><Icon name="auto_awesome" /> <strong>OpenCosmetic gợi ý riêng cho bạn</strong></summary>
      <p className="muted small m-0">Công thức hợp {profileName ? `hồ sơ “${profileName}”` : label(SKIN_TYPE, profile.skin_type).toLowerCase()}, xếp theo điểm hợp da và vấn đề da đã chọn.</p>
      <div aria-busy={got?.ask !== ask}>
        {!got && <p className="muted small m-0" role="status">Đang tìm công thức hợp với da bạn…</p>}
        {got && !got.list && <p className="small m-0" role="status">Chưa tải được gợi ý. Tải lại trang để thử lại.</p>}
        {got?.list && !list.length && <p className="small m-0" role="status">Chưa có công thức nào hợp hồ sơ này ở nhóm sản phẩm đang chọn. Thử đổi loại sản phẩm hoặc mục Dùng cho.</p>}
        <ul>
          {shown.map((f) => (
            <li key={f.href ?? 'own'}>
              <div className="formula-suggest-name">
                <strong>{f.name}</strong>
                <span className="small muted">
                  {[KIND[f.kind], f.score !== null && `hợp ${f.score}%`, f.helps.length > 0 && `hỗ trợ ${f.helps.slice(0, 3).map((c) => (CONCERN_SHORT[c] ?? c).toLowerCase()).join(', ')}`].filter(Boolean).join(' · ')}
                </span>
              </div>
              {f.href && f.rows && <Link className="mini-act" href={f.href} target="_blank" rel="noopener" title="Xem công thức" aria-label={`Xem ${f.name} (mở thẻ mới)`}><Icon name="visibility" /></Link>}
              {f.rows
                ? <button type="button" className="btn small" aria-label={`Dùng ${f.name}`} onClick={() => onUse({ ...f, rows: f.rows! })}>Dùng</button>
                : <Link className="btn small secondary" href={f.href!} target="_blank" rel="noopener" aria-label={`Xem ${f.name}, công thức dành cho thành viên Pro`}>Xem Pro</Link>}
            </li>
          ))}
        </ul>
        {list.length > FIRST && <button type="button" className="link-btn small" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem thêm ${list.length - FIRST} công thức`}</button>}
      </div>
      {got?.list && !profile.concerns.some((c) => c !== 'other') && <p className="muted small m-0">Chọn ít nhất một vấn đề da ở phần 1 để có thêm công thức dựng riêng cho bạn.</p>}
    </details>
  )
}
