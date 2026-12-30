'use client'

import { ShowMore } from '@/components/NavIcon'
import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { CORE_FUNCTION, doseRange, fnLabel } from '@/lib/ingredients'
import { formatVnd } from '@/lib/labels'
import { functionIcon } from '@/lib/tile-icons'
import type { Candidate, DesignIng, LegalHit, SortBy } from '@/lib/design'

export type Target = { fn: string; /** dòng đang muốn thay */ row?: { pi: number; ii: number; ing: DesignIng; pct: number; skin: number | null; price: number | null } }
/** số nguyên liệu mỗi lần hiện, làm tròn lên cho đủ hàng */
const PAGE = 20
const vn = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',')

/** Mở trang nguyên liệu ở thẻ mới để không mất phần đang soạn */
export function ViewIngredient({ id, name }: { id: string; name: string }) {
  return <a className="mini-act" href={`/ingredients/${id}`} target="_blank" rel="noopener" title="Xem nguyên liệu" aria-label={`Xem ${name} (mở thẻ mới)`}><Icon name="visibility" /></a>
}

/** compact: khi đạt chỉ hiện biểu tượng và mức tối đa; chỗ cần chú ý vẫn ghi rõ bằng chữ */
export function LegalChip({ state, hits, cap, compact }: { state: Candidate['legal']; hits: LegalHit[]; cap: number | null; compact?: boolean }) {
  if (state === 'none') return null
  const bad = hits.filter((h) => h.status === 'exceeds').map((h) => h.area)
  return state === 'fail'
    ? <span className="verdict fail">{cap ? `Vượt mức ${vn(cap)}%` : 'Không được dùng'} ({bad.join(', ')})</span>
    : state === 'check'
      ? <span className="verdict warn">Cần đối chiếu: {hits.filter((h) => ['unverified', 'not_listed', 'condition'].includes(h.status)).map((h) => h.area).join(', ')}</span>
      : compact
        ? <span className="mini-fact" title={`Pháp lý: tối đa ${vn(cap!)}%`}><Icon name="gavel" label="Pháp lý: tối đa" /> {vn(cap!)}%</span>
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
export default function ComparePanel({ target, onTarget, find, conflict, ready, failed, onPick, onAdd, onClose, criteria }: {
  target: Target
  onTarget: (t: Target) => void
  find: (t: Target, sort: SortBy) => Candidate[]
  /** cảnh báo phối hợp nếu đưa nguyên liệu này vào công thức */
  conflict: (c: Candidate, t: Target) => string | null
  ready: boolean
  failed: boolean
  /** thay dòng đang có; khi không có dòng nào để thay thì là thêm mới */
  onPick: (c: Candidate, t: Target) => void
  /** thêm thành dòng mới, giữ nguyên dòng đang có */
  onAdd: (c: Candidate, t: Target) => void
  onClose: () => void
  criteria: string
}) {
  const [sort, setSort] = useState<SortBy>('fit')
  const [shown, setShown] = useState(PAGE)
  const [added, setAdded] = useState('')
  const row = target.row
  // Đếm số ô một hàng để hàng cuối luôn đủ ô khi còn nguyên liệu để hiện
  const listRef = useRef<HTMLUListElement>(null)
  const [cols, setCols] = useState(1)
  useEffect(() => {
    const el = listRef.current
    if (!el) return
    const measure = () => {
      const items = [...el.children] as HTMLElement[]
      setCols(Math.max(1, items.filter((x) => x.offsetTop === items[0].offsetTop).length))
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const list = ready ? find(target, sort) : []
  const used = row ? 1 : 0
  const fit = Math.ceil((shown + used) / cols) * cols - used
  const visible = list.slice(0, fit)
  const fns = row ? row.ing.functions : Object.keys(CORE_FUNCTION)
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
      <p className="small m-0 cand-added" role="status">{added && <><Icon name="check_circle" /> Đã thêm {added}</>}</p>
      {failed && <p className="error small" role="alert">Chưa tải được dữ liệu so sánh. Tải lại trang để thử lại, phần đang soạn hãy lưu nháp trước.</p>}
      {!ready && !failed && <p className="muted small">Đang tải dữ liệu nguyên liệu…</p>}
      {ready && !list.length && <p className="muted small">Không còn nguyên liệu nào hợp yêu cầu. Thử bỏ bớt điều kiện ở bước Yêu cầu.</p>}
      <ul className="cand-list" ref={listRef}>
        {row && (
          <li className="cand current">
            <div className="cand-top">
              <div className="cand-name"><strong>{row.ing.name}</strong><span className="muted tiny mono">{row.ing.inci}</span></div>
              <span className="chip mint" title="Đang dùng"><Icon name="check_circle" label="Đang dùng" /></span>
            </div>
            <Facts ing={row.ing} pct={row.pct} skin={row.skin} price={row.price} />
            <div className="cand-acts"><ViewIngredient id={row.ing.id} name={row.ing.name} /></div>
          </li>
        )}
        {visible.map((c) => {
          const warn = conflict(c, target)
          return (
            <li key={c.ing.id} className="cand">
              <div className="cand-top" title={`${c.ing.name} (${c.ing.inci})`}>
                <div className="cand-name"><strong>{c.ing.name}</strong><span className="muted tiny mono">{c.ing.inci}</span></div>
              </div>
              <Facts ing={c.ing} pct={c.pct} skin={c.skin} price={c.price} />
              <div className="chips">
                <LegalChip state={c.legal} hits={c.hits} cap={c.cap} compact />
                {c.owned && <span className="chip mint" title="Có trong tủ của bạn"><Icon name="inventory_2" label="Có trong tủ của bạn" /></span>}
                {row && row.ing.phase !== c.ing.phase && <span className="verdict warn">Khác pha, cần chia lại pha</span>}
                {warn && <span className="verdict fail">{warn}</span>}
              </div>
              <div className="cand-acts">
                <ViewIngredient id={c.ing.id} name={c.ing.name} />
                <button type="button" className={row ? 'mini-act' : 'cand-add'} onClick={() => { onAdd(c, target); setAdded(c.ing.name) }} title={row ? 'Thêm vào công thức, giữ dòng cũ' : 'Thêm vào công thức'} aria-label={`Thêm ${c.ing.name}`}><Icon name="add" /></button>
                {row && <button type="button" className="cand-add" onClick={() => onPick(c, target)} title={`Thay ${row.ing.name}`} aria-label={`Thay bằng ${c.ing.name}`}><Icon name="compare_arrows" /></button>}
              </div>
            </li>
          )
        })}
      </ul>
      {list.length > fit && <ShowMore small noun="chất" left={list.length - fit} onClick={() => setShown(fit + PAGE)} />}
    </section>
  )
}
