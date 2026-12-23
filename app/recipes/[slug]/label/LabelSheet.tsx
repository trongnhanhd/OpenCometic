'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import PrintButton from '../print/PrintButton'
import { addMonths, layout, nextCheck, vnDay, SHEET, SIZES, type LabelMake, type SizeKey } from '@/lib/bottle-label'

type Content = { title: string; claim: string | null; inci: string[]; allergens: string[]; storage: string | null; version: number }
type Props = {
  content: Content
  makes: LabelMake[]
  months: number | null
  today: string
  start: { make: number | null; net: number; made: string; count: number | null }
  blocked: boolean
}

const MM = 96 / 25.4
const MAX = 200

/** Nhãn dán chai: xếp kín tờ A4, chữ tự phóng vừa ô, ngày kiểm tra và hạn dùng tự tính nhưng sửa được. */
export default function LabelSheet({ content, makes, months, today, start, blocked }: Props) {
  const [makeId, setMakeId] = useState(start.make)
  const [net, setNet] = useState(String(start.net))
  const [made, setMade] = useState(start.made)
  const [checkText, setCheck] = useState<string | null>(null) // null: theo lịch của mẻ
  const [expText, setExp] = useState<string | null>(null) // null: theo hạn dùng của công thức
  const [size, setSize] = useState<SizeKey>('m')
  const [countText, setCount] = useState<string | null>(start.count ? String(start.count) : null) // null: kín một tờ
  const [fit, setFit] = useState({ rows: 5, scale: 1 })
  const [zoom, setZoom] = useState(1)
  const probe = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)

  const make = makes.find((m) => m.id === makeId) ?? null
  const check = checkText ?? (make?.checked_on || nextCheck(made, today))
  const exp = expText ?? (months ? addMonths(made, months) : '')
  const cols = SIZES[size].cols
  const perSheet = cols * fit.rows
  const count = Math.min(MAX, Math.max(1, Math.round(Number(countText)) || perSheet))
  const sheets = Math.ceil(count / perSheet)

  const facts = useMemo(() => [
    ['Khối lượng', Number(net.replace(',', '.')) > 0 ? `${net.replace('.', ',')} g` : ''],
    ['Ngày làm', vnDay(made)],
    [check > today ? 'Kiểm tra lại' : 'Ngày kiểm tra', vnDay(check)],
    ['Hạn dùng', vnDay(exp)],
  ] as const, [net, made, check, exp, today])

  // Đo nhãn thật để biết một tờ xếp được mấy hàng, rồi phóng chữ cho đầy ô
  useEffect(() => {
    const el = probe.current
    if (!el) return
    let live = true
    const run = () => {
      if (!live) return
      setFit(layout((scale) => {
        el.style.fontSize = `${scale * SIZES[size].pt}pt`
        return el.getBoundingClientRect().height / MM
      }))
    }
    document.fonts.ready.then(run)
    return () => { live = false }
  }, [size, facts, content])

  useEffect(() => {
    const el = frame.current
    if (!el) return
    const o = new ResizeObserver(() => setZoom(Math.min(1, el.clientWidth / (SHEET.w * MM + 2))))
    o.observe(el)
    return () => o.disconnect()
  }, [])

  const pickMake = (id: number | null) => {
    setMakeId(id)
    const m = makes.find((x) => x.id === id)
    if (!m) return
    setMade(m.made_on)
    if (m.batch_g) setNet(String(m.batch_g))
    setCheck(null)
    setExp(null)
  }

  const face = (
    <>
      <div className="bl-title">{content.title}</div>
      {content.claim && <div className="bl-claim">{content.claim}</div>}
      <dl className="bl-facts">
        {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || <span className="bl-blank" />}</dd></div>)}
      </dl>
      <div className="bl-inci"><strong>Thành phần (INCI):</strong> {content.inci.join(', ')}.</div>
      <div className="bl-warn">
        {content.allergens.length > 0 && <><strong>Chứa chất gây dị ứng:</strong> {content.allergens.join(', ')}. </>}
        Thử trên da trước khi dùng. Ngưng dùng nếu kích ứng. Để xa tầm tay trẻ em.{content.storage ? ` ${content.storage}` : ''}
      </div>
      <div className="bl-foot">Tự làm, dùng cá nhân · OpenCosmetic v{content.version}</div>
    </>
  )
  const font = { fontSize: `${fit.scale * SIZES[size].pt}pt` }

  return (
    <div className="label-page">
      <div className="no-print card label-form">
        {makes.length > 0 && (
          <label className="field"><span>Mẻ</span>
            <select value={makeId ?? ''} onChange={(e) => pickMake(e.target.value ? Number(e.target.value) : null)}>
              {makes.map((m) => <option key={m.id} value={m.id}>{vnDay(m.made_on)}{m.batch_g ? ` · ${String(m.batch_g).replace('.', ',')} g` : ''}</option>)}
              <option value="">Tự nhập</option>
            </select>
          </label>
        )}
        <label className="field"><span>Mỗi chai (g)</span><input inputMode="decimal" value={net} onChange={(e) => setNet(e.target.value)} /></label>
        <label className="field"><span>Ngày làm</span><input type="date" value={made} onChange={(e) => e.target.value && setMade(e.target.value)} /></label>
        <label className="field"><span>Ngày kiểm tra</span><input type="date" value={check} onChange={(e) => setCheck(e.target.value)} /></label>
        <label className="field"><span>Hạn dùng</span><input type="date" value={exp} onChange={(e) => setExp(e.target.value)} /></label>
        <label className="field"><span>Cỡ nhãn</span>
          <select value={size} onChange={(e) => setSize(e.target.value as SizeKey)}>
            {(Object.keys(SIZES) as SizeKey[]).map((k) => <option key={k} value={k}>{SIZES[k].name}</option>)}
          </select>
        </label>
        <label className="field"><span>Số nhãn</span><input type="number" min={1} max={MAX} value={countText ?? perSheet} onChange={(e) => setCount(e.target.value)} /></label>
        {!exp && <p className="small muted label-note">Công thức chưa ghi hạn dùng. Chọn ngày ở trên, hoặc để trống để viết tay lên nhãn.</p>}
        <div className="label-go">
          <span className="small muted">{perSheet} nhãn kín một tờ A4 · đang in {sheets} tờ</span>
          {count % perSheet !== 0 && sheets * perSheet <= MAX && (
            <button type="button" className="btn secondary small" onClick={() => setCount(String(sheets * perSheet))}><Icon name="add" /> In kín {sheets > 1 ? `${sheets} tờ` : 'tờ'}</button>
          )}
          <span className="push-end">{blocked ? <span className="verdict fail">Sửa lời quảng cáo trước khi in</span> : <PrintButton />}</span>
        </div>
      </div>

      <div className="label-probe no-print" aria-hidden="true"><div ref={probe} className="bottle-label" style={{ width: `${SHEET.w / cols}mm` }}>{face}</div></div>
      <div ref={frame} className="label-frame">
        {Array.from({ length: sheets }, (_, s) => (
          <div key={s} className="label-sheet" style={{ zoom, gridTemplateColumns: `repeat(${cols}, ${SHEET.w / cols}mm)`, gridAutoRows: `${SHEET.h / fit.rows}mm` }}>
            {Array.from({ length: Math.min(perSheet, count - s * perSheet) }, (_, k) => <div key={k} className="bottle-label" style={font}>{face}</div>)}
          </div>
        ))}
      </div>
    </div>
  )
}
