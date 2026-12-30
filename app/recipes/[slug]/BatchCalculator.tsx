'use client'

import Empty from '@/components/Empty'
import { viNumber } from '@/lib/labels'
import Link from '@/components/Link'
import { useState, type ReactNode } from 'react'
import IconTool from '@/components/recipes/IconTool'
import { usePublishBatch } from '@/components/recipes/batch-size'

type Item = {
  id: number
  percentage: number
  is_qs: boolean
  is_optional: boolean
  note: string | null
  name_vi: string
  inci_name: string
  ingredient_id: string
}
type Phase = { code: string; name_vi: string; temp_min: number | null; temp_max: number | null; items: Item[] }

function temp(p: Phase) {
  if (p.temp_min != null && p.temp_max != null) return `${p.temp_min}–${p.temp_max} °C`
  if (p.temp_max != null) return `≤ ${p.temp_max} °C`
  if (p.temp_min != null) return `≥ ${p.temp_min} °C`
  return ''
}

/**
 * startBatch: cỡ mẻ mở sẵn, ví dụ cỡ khách chọn trước khi đăng nhập.
 * prices: giá mỗi gam (đồng) theo bảng giá riêng của người xem; null khi chưa đăng nhập.
 * tools: các nút khác của trang. main, buy: nút có chữ, trước và sau nút Đi chợ; save, more: hai đầu của hàng biểu tượng.
 * editor: nút mở công thức trong trình soạn, tuỳ quyền của người xem.
 * community: giá mỗi gam rẻ nhất do cộng đồng báo (trung vị theo cửa hàng), dùng khi người xem chưa ghi giá riêng.
 */
export default function BatchCalculator({ slug, phases, defaultBatch, startBatch = defaultBatch, prices = null, community = {}, editor, tools }: { slug: string; phases: Phase[]; defaultBatch: number; startBatch?: number; prices?: Record<string, number> | null; community?: Record<string, number>; editor?: ReactNode; tools: { main: ReactNode; buy: ReactNode; save: ReactNode; more: ReactNode } }) {
  const [batch, setBatch] = useState<number>(startBatch)
  const valid = Number.isFinite(batch) && batch > 0 && batch <= 100000
  const size = valid ? batch : defaultBatch
  usePublishBatch(slug, size === defaultBatch ? null : size)
  const g = (pct: number) => (valid ? (Math.round(pct * batch) / 100).toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '–')
  const total = phases.flatMap((p) => p.items).reduce((s, i) => s + i.percentage, 0)
  // Lượng dưới 1 g (thường là chất bảo quản, tinh dầu): cân bếp sai số 1 g không đủ chính xác
  const items = phases.flatMap((p) => p.items)
  const own = (id: string) => prices?.[id]
  const priceOf = (id: string) => own(id) ?? community[id]
  const showCost = !!prices || Object.keys(community).length > 0
  const priced = items.filter((i) => priceOf(i.ingredient_id) != null && i.percentage > 0)
  const missing = [...new Map(items.filter((i) => priceOf(i.ingredient_id) == null && i.percentage > 0).map((i) => [i.ingredient_id, i])).values()]
  const fromCommunity = new Set(priced.filter((i) => own(i.ingredient_id) == null).map((i) => i.ingredient_id))
  const costOf = (i: Item) => {
    const p = priceOf(i.ingredient_id)
    return valid && p != null ? (i.percentage * batch / 100) * p : null
  }
  const totalCost = priced.reduce((s, i) => s + (costOf(i) ?? 0), 0)
  const vnd = (n: number | null) => (n == null ? '' : `${Math.round(n).toLocaleString('vi-VN')} đ`)
  const tiny = valid ? phases.flatMap((p) => p.items).filter((i) => i.percentage > 0 && (i.percentage * batch) / 100 < 1) : []

  const presets = [...new Set([30, 50, 100, 200, 500, 1000, defaultBatch])].sort((x, y) => x - y)
  const totalOk = Math.abs(total - 100) < 0.05
  const fmt = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

  return (
    <section id="bang-thanh-phan" className="formula-card">
      <div className="formula-head">
        <h3>Bảng thành phần theo pha</h3>
        <span className="mono small muted">Mẻ chuẩn: {defaultBatch} g</span>
      </div>
      <div className="formula-toolbar no-print">
        <div className="segmented" role="group" aria-label="Chọn nhanh khối lượng mẻ">
          {presets.map((b) => (
            <button key={b} type="button" className={batch === b ? 'on' : undefined} aria-pressed={batch === b} onClick={() => setBatch(b)}>
              {b.toLocaleString('vi-VN')}g
            </button>
          ))}
        </div>
        <label className="batch-input">
          <span className="small muted">Khác</span>
          <input
            id="batch"
            type="number"
            min={1}
            max={100000}
            step={1}
            value={Number.isFinite(batch) ? batch : ''}
            onChange={(e) => setBatch(parseFloat(e.target.value))}
            aria-label="Khối lượng mẻ (gam)"
          />
          <span className="small">g</span>
        </label>
        <span className={`total-pill${totalOk ? '' : ' off'}`}>Tổng tỷ lệ: <span className="mono">{fmt(total)}%</span></span>
      </div>
      <div className="table-wrap formula-table">
        <table>
          <thead>
            <tr>
              <th className="phase-col">Pha</th>
              <th>Tên INCI và vai trò</th>
              <th className="num">Tỷ lệ (%)</th>
              <th className="num">Khối lượng (g)</th>
              {showCost && <th className="num">Chi phí</th>}
            </tr>
          </thead>
          <tbody>
            {phases.map((p) => (
              <PhaseRows key={p.code} phase={p} g={g} cost={showCost ? (i) => vnd(costOf(i)) : null} shared={prices ? fromCommunity : new Set()} />
            ))}
            <tr className="total-row">
              <td />
              <td><strong>Tổng</strong></td>
              <td className="num"><strong>{fmt(total)}</strong></td>
              <td className="num"><strong>{g(total)}</strong></td>
              {showCost && <td className="num"><strong>{priced.length ? vnd(totalCost) : <Empty />}</strong></td>}
            </tr>
          </tbody>
        </table>
      </div>
      {tiny.length > 0 && (
        <p className="notice small">
          <strong>Cần cân 0,01 g:</strong> ở mẻ {batch} g, {tiny.map((i) => `${i.name_vi} (${g(i.percentage)} g)`).join(', ')} nhỏ hơn 1 g.
          Cân bếp loại 1 g sai số quá lớn, nhất là với chất bảo quản. Không có cân chính xác thì hãy tăng khối lượng mẻ.
        </p>
      )}
      {showCost && (
        <p className="small no-print">
          {priced.length > 0 && valid && <>Ước tính chi phí nguyên liệu mẻ {batch} g: <strong>{vnd(totalCost)}</strong> ({vnd(totalCost / batch * 100)}/100 g). </>}
          {fromCommunity.size > 0 && (
            <span className="muted">
              {prices ? 'Giá có dấu * là' : 'Chi phí tính theo'} giá rẻ nhất cộng đồng báo ở các cửa hàng{prices ? ', vì bạn chưa ghi giá riêng' : ''}.{' '}
            </span>
          )}
          {missing.length > 0 && <span className="muted">Chưa có giá: {missing.map((i) => i.name_vi).join(', ')}. </span>}
          {prices ? (
            <Link className="link-btn" href={missing[0] ? `/my/prices?ing=${missing[0].ingredient_id}` : '/my/prices'}>Cập nhật bảng giá của bạn</Link>
          ) : (
            <Link className="link-btn" href={`/login?next=/recipes/${slug}`}>Đăng nhập để ghi giá riêng</Link>
          )}
        </p>
      )}
      <p className="muted small">Luôn cân theo khối lượng (gam), không đong theo thể tích.</p>
      <div className="row no-print formula-actions">
        {editor}
        {tools.main}
        <a className={editor ? 'btn secondary' : 'btn'} href={`/recipes/${slug}/mua?g=${size}`}>Đi chợ nguyên liệu</a>
        {tools.buy}
        <div className="icon-tools">
          {tools.save}
          <IconTool icon="print" text="Phiếu pha chế (in)" href={`/recipes/${slug}/print?batch=${size}`} />
          <IconTool icon="sell" text="In nhãn chai" href={`/recipes/${slug}/label?batch=${size}`} />
          <IconTool icon="download" text="Tải CSV (Excel)" href={`/api/recipes/${slug}/csv?batch=${size}`} />
          {tools.more}
        </div>
      </div>
    </section>
  )
}

function PhaseRows({ phase, g, cost, shared }: { phase: Phase; g: (n: number) => string; cost: ((i: Item) => string) | null; shared: Set<string> }) {
  return (
    <>
      <tr className="phase-title">
        <td colSpan={cost ? 5 : 4}>
          Pha {phase.code} · {phase.name_vi} {temp(phase) && <span className="mono small muted">{temp(phase)}</span>}
        </td>
      </tr>
      {phase.items.map((i) => (
        <tr key={i.id}>
          <td className="phase-col"><span className={`phase-badge p-${phase.code.toLowerCase()}`}>{phase.code}</span></td>
          <td>
            <Link className="row-title" href={`/ingredients/${i.ingredient_id}`}>{i.name_vi}</Link>
            {i.is_qs && <span className="muted small"> (vừa đủ)</span>}
            {i.is_optional && <span className="muted small"> (tuỳ chọn)</span>}
            <div className="row-sub">{i.inci_name}{i.note ? ` · ${i.note}` : ''}</div>
          </td>
          <td className="num"><span className="pct-box">{i.is_qs && !i.percentage ? 'vừa đủ' : viNumber(i.percentage)}</span></td>
          <td className="num">{g(i.percentage)} g</td>
          {cost && (
            <td className="num">
              {cost(i)}
              {cost(i) && shared.has(i.ingredient_id) && <span className="muted" title="Giá cộng đồng"> *</span>}
            </td>
          )}
        </tr>
      ))}
    </>
  )
}
