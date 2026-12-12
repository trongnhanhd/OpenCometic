'use client'

import { useState } from 'react'

type Step = { ph: number; added: string }

/**
 * Hướng dẫn chỉnh pH từng bước nhỏ. Không tính được chính xác lượng axit / kiềm cần thêm (phụ thuộc hệ đệm của công thức),
 * nên công cụ gợi ý bước nhỏ, đo lại sau mỗi bước và ghi nhật ký để thấy xu hướng.
 */
export default function PhHelper({ min, max, defaultBatch }: { min: number; max: number; defaultBatch: number }) {
  const [batch, setBatch] = useState(defaultBatch)
  const [reading, setReading] = useState('')
  const [log, setLog] = useState<Step[]>([])
  const ph = Number(reading.replace(',', '.'))
  const valid = reading !== '' && Number.isFinite(ph) && ph >= 0 && ph <= 14
  const okBatch = Number.isFinite(batch) && batch > 0 && batch <= 100000
  // Bước: 0,05% khối lượng mẻ dung dịch 10% (tức 0,005% chất tinh khiết), tối thiểu 0,01 g
  const step = okBatch ? Math.max(0.01, Math.round(batch * 0.0005 * 100) / 100) : 0
  const fmt = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

  let advice: { kind: 'ok' | 'down' | 'up'; text: string } | null = null
  if (valid) {
    if (ph > max) {
      advice = {
        kind: 'down',
        text: `pH ${fmt(ph)} cao hơn mục tiêu ${fmt(min)}–${fmt(max)}. Thêm ${fmt(step)} g dung dịch axit citric 10% (hoặc axit lactic 10%), khuấy đều 1–2 phút rồi đo lại.`,
      }
    } else if (ph < min) {
      advice = {
        kind: 'up',
        text: `pH ${fmt(ph)} thấp hơn mục tiêu ${fmt(min)}–${fmt(max)}. Thêm ${fmt(step)} g dung dịch L-arginine 10% (hoặc natri bicarbonat 10%), khuấy đều 1–2 phút rồi đo lại.`,
      }
    } else {
      advice = { kind: 'ok', text: `pH ${fmt(ph)} đã nằm trong khoảng mục tiêu ${fmt(min)}–${fmt(max)}. Không cần chỉnh thêm.` }
    }
  }

  function record() {
    if (!valid) return
    setLog((l) => [...l, { ph, added: advice?.kind === 'ok' ? '–' : `${fmt(step)} g ${advice?.kind === 'down' ? 'axit 10%' : 'kiềm 10%'}` }])
    setReading('')
  }

  return (
    <details className="card small no-print" style={{ margin: '0.8rem 0' }}>
      <summary><strong>Công cụ chỉnh pH</strong> (mục tiêu {fmt(min)}–{fmt(max)})</summary>
      <p className="muted">
        Đo bằng máy đo pH đã hiệu chuẩn (giấy quỳ sai số lớn). Pha loãng mẫu 1:10 với nước cất nếu sản phẩm đặc. Chỉnh từng bước nhỏ: thêm quá
        tay rất khó sửa và làm tăng muối trong công thức. Chất bảo quản nhiều loại chỉ hoạt động trong một khoảng pH nhất định.
      </p>
      <div className="row">
        <label>Khối lượng mẻ <input type="number" min={1} max={100000} value={Number.isFinite(batch) ? batch : ''} onChange={(e) => setBatch(parseFloat(e.target.value))} style={{ width: 90 }} /> g</label>
        <label>pH vừa đo <input inputMode="decimal" value={reading} onChange={(e) => setReading(e.target.value)} placeholder="ví dụ 6,2" style={{ width: 80 }} /></label>
        <button type="button" className="btn secondary small" onClick={record} disabled={!valid}>Ghi lần đo</button>
      </div>
      {advice && <p className={advice.kind === 'ok' ? 'ok' : 'notice'}>{advice.text}</p>}
      {log.length > 0 && (
        <table>
          <thead><tr><th>Lần</th><th className="num">pH</th><th>Đã thêm sau lần đo</th></tr></thead>
          <tbody>
            {log.map((s, i) => <tr key={i}><td>{i + 1}</td><td className="num">{fmt(s.ph)}</td><td>{s.added}</td></tr>)}
          </tbody>
        </table>
      )}
      {log.length >= 6 && <p className="notice">Đã chỉnh nhiều lần mà chưa đạt: kiểm tra lại máy đo, hoặc công thức có hệ đệm mạnh. Ghi chú vào nhật ký mẻ để người khác tham khảo.</p>}
      <p className="muted">Ghi pH cuối cùng vào &quot;Đã làm thử&quot; để cộng đồng biết công thức thực tế ra pH bao nhiêu.</p>
    </details>
  )
}
