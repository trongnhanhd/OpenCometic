'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'
import { ING_FUNCTION, doseRange, fnLabel } from '@/lib/ingredients'
import { formatVnd } from '@/lib/labels'
import { functionIcon } from '@/lib/tile-icons'
import type { Candidate, DesignIng, LegalHit, SortBy } from '@/lib/design'

export type Target = { fn: string; /** dòng đang muốn thay */ row?: { pi: number; ii: number; ing: DesignIng; pct: number; skin: number | null; price: number | null } }
const PAGE = 20
const vn = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',')

export function LegalChip({ state, hits, cap }: { state: Candidate['legal']; hits: LegalHit[]; cap: number | null }) {
  if (state === 'none') return null
  const bad = hits.filter((h) => h.status === 'exceeds' || h.status === 'not_listed').map((h) => h.area)
  return state === 'fail'
    ? <span className="verdict fail">{cap === null ? 'Không có trong danh mục' : `Vượt mức ${vn(cap)}%`} ({bad.join(', ')})</span>
    : state === 'check'
      ? <span className="verdict warn">Cần đối chiếu: {hits.filter((h) => h.status === 'unverified').map((h) => h.area).join(', ')}</span>
      : <span className="verdict pass">Pháp lý: tối đa {vn(cap!)}%</span>
}

/** Dữ liệu chưa có: chỉ để biểu tượng, đọc máy và rê chuột vẫn biết là gì */
const Missing = ({ what }: { what: string }) => <span className="cand-none" title={what}><Icon name="help" label={what} /></span>

function Facts({ ing, pct, skin, price }: { ing: DesignIng; pct: number; skin: number | null; price: number | null }) {
  return (
    <dl className="cand-facts">
      <div title="Tỷ lệ gợi ý"><dt>Tỷ lệ</dt><dd className="mono">{vn(pct)}%</dd></div>
      <div title="Khoảng thường dùng"><dt>Thường</dt><dd className="mono">{doseRange(ing.min, ing.max) || <Missing what="Chưa có khoảng thường dùng" />}</dd></div>
      <div title="Độ hợp da trên thang 100"><dt>Hợp da</dt><dd className="mono">{skin === null ? <Missing what="Chưa có điểm hợp da" /> : skin}</dd></div>
      <div title="Giá phần nguyên liệu này trong 100 g thành phẩm"><dt>Giá/100 g</dt><dd className="mono">{price === null ? <Missing what="Chưa có giá" /> : formatVnd(Math.round(price * pct))}</dd></div>
    </dl>
  )
}

/** So sánh các nguyên liệu cùng chức năng theo yêu cầu đã đặt; thêm mới hoặc thay dòng đang có */
export default function ComparePanel({ target, onTarget, find, conflict, ready, failed, onPick, onClose, criteria }: {
  target: Target
  onTarget: (t: Target) => void
  find: (t: Target, sort: SortBy) => Candidate[]
  /** cảnh báo phối hợp nếu đưa nguyên liệu này vào công thức */
  conflict: (c: Candidate, t: Target) => string | null
  ready: boolean
  failed: boolean
  onPick: (c: Candidate, t: Target) => void
  onClose: () => void
  criteria: string
}) {
  const [sort, setSort] = useState<SortBy>('fit')
  const [shown, setShown] = useState(PAGE)
  const row = target.row
  const list = ready ? find(target, sort) : []
  const fns = row ? row.ing.functions : Object.keys(ING_FUNCTION)
  return (
    <section className="compare-panel wide" id="so-sanh" aria-label="So sánh nguyên liệu cùng chức năng">
      <div className="compare-head">
        <strong><Icon name={functionIcon(target.fn)} className="tile-icon" /> {row ? `Thay ${row.ing.name}` : 'So sánh nguyên liệu cùng chức năng'}</strong>
        <button type="button" className="icon-btn" aria-label="Đóng so sánh" onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="compare-tools">
        <label>Chức năng
          <select value={target.fn} onChange={(e) => { setShown(PAGE); onTarget({ ...target, fn: e.target.value }) }}>
            {fns.map((f) => <option key={f} value={f}>{fnLabel(f)}</option>)}
          </select>
        </label>
        <label>Xếp theo
          <select value={sort} onChange={(e) => { setShown(PAGE); setSort(e.target.value as SortBy) }}>
            <option value="fit">Phù hợp nhất</option>
            <option value="cost">Rẻ nhất</option>
          </select>
        </label>
      </div>
      <p className="muted small m-0">{criteria}</p>
      {failed && <p className="error small" role="alert">Chưa tải được dữ liệu so sánh. Tải lại trang để thử lại, phần đang soạn hãy lưu nháp trước.</p>}
      {!ready && !failed && <p className="muted small">Đang tải dữ liệu nguyên liệu…</p>}
      {ready && !list.length && <p className="muted small">Không còn nguyên liệu nào hợp yêu cầu. Thử bỏ bớt điều kiện ở bước Yêu cầu.</p>}
      <ul className="cand-list">
        {row && (
          <li className="cand current">
            <div className="cand-name"><strong>{row.ing.name}</strong><span className="muted tiny mono">{row.ing.inci}</span></div>
            <Facts ing={row.ing} pct={row.pct} skin={row.skin} price={row.price} />
            <div className="chips"><span className="chip">Đang dùng</span></div>
          </li>
        )}
        {list.slice(0, shown).map((c) => {
          const warn = conflict(c, target)
          return (
            <li key={c.ing.id} className="cand">
              <div className="cand-top" title={`${c.ing.name} (${c.ing.inci})`}>
                <div className="cand-name"><strong>{c.ing.name}</strong><span className="muted tiny mono">{c.ing.inci}</span></div>
                <button type="button" className="cand-add" onClick={() => onPick(c, target)} title={row ? 'Thay' : 'Thêm'} aria-label={`${row ? 'Thay bằng' : 'Thêm'} ${c.ing.name}`}><Icon name={row ? 'compare_arrows' : 'add'} /></button>
              </div>
              <Facts ing={c.ing} pct={c.pct} skin={c.skin} price={c.price} />
              <div className="chips">
                <LegalChip state={c.legal} hits={c.hits} cap={c.cap} />
                {c.owned && <span className="chip mint" title="Có trong tủ của bạn"><Icon name="inventory_2" label="Có trong tủ của bạn" /></span>}
                {row && row.ing.phase !== c.ing.phase && <span className="verdict warn">Khác pha, cần chia lại pha</span>}
                {warn && <span className="verdict fail">{warn}</span>}
              </div>
            </li>
          )
        })}
      </ul>
      {list.length > shown && <button type="button" className="add-row" onClick={() => setShown(shown + PAGE)}>Xem thêm ({list.length - shown})</button>}
    </section>
  )
}
