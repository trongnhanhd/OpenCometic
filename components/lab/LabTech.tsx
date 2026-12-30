'use client'

import type { ReactNode } from 'react'
import Icon from '@/components/Icon'
import { PermeationChart } from '@/components/optimize/OptimizeCharts'
import type { LabData, Merged, phBands } from '@/lib/lab'
import type { EmulsionCheck, TechAlert } from '@/lib/lab-tech'
import type { Absorption } from '@/lib/optimize'
import { PhWindowChart } from './charts'
import EmulsionBlock from './EmulsionBlock'

const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })

/** Tên lib/lab-fix.ts dùng cho cả nhóm lỗi kỹ thuật; ghi lại ở đây để không kéo theo phần tính khi mở trang */
const ALL = 'kt'

/** Tab Kỹ thuật & Bảo quản: việc cần xem kèm cách sửa, pha dầu và nước, pH, khả năng thấm */
export default function LabTech({ alerts, emulsion, items, data, ph, phInfo, absorbed, fixing, onFix, fixPanel, advice, review, onPair }: {
  alerts: TechAlert[]
  emulsion: EmulsionCheck | null
  items: Merged[]
  data: LabData
  ph: number | null
  phInfo: ReturnType<typeof phBands>
  absorbed: Absorption[]
  fixing: string | null
  onFix: (key: string) => void
  fixPanel: ReactNode
  /** Gợi ý cụ thể cho một lỗi, kèm nút áp dụng */
  advice: (alert: TechAlert, order: number, more: ReactNode) => ReactNode
  review: ReactNode
  onPair: (list: { id: string; pct: number }[], note: string) => void
}) {
  const tips = new Map(absorbed.flatMap((a) => a.tips.map((t) => [t.text, a.name] as const)))
  return (
    <div className="lab-panel">
      {(alerts.length > 0 || review) && (
        <section className="card lab-alerts" id="can-xem-lai">
          <div className="fix-head">
            <h3>{alerts.length ? `Cần xem lại (${alerts.length})` : 'Kỹ thuật và bảo quản đã đạt'}</h3>
            {alerts.length > 0 && <button type="button" className="btn small" aria-expanded={fixing === ALL} onClick={() => onFix(ALL)}>Chỉnh sửa theo gợi ý</button>}
          </div>
          {review}
          {fixing === ALL && fixPanel}
          <ul className="opt-check-list">
            {alerts.map((a, i) => (
              <li key={a.key + a.text} className={`sev-${a.level}`}>
                <span className="opt-badge"><Icon name={a.level === 'serious' ? 'error' : 'warning'} /> {a.level === 'serious' ? 'Cần sửa' : 'Nên sửa'}</span>
                <div>
                  <p className="small m-0">{a.text}</p>
                  {advice(a, i, alerts.length > 1 && <button type="button" className="btn secondary small" aria-expanded={fixing === a.key} onClick={() => onFix(a.key)}>Xem mức khác</button>)}
                </div>
                {fixing === a.key && fixPanel}
              </li>
            ))}
          </ul>
        </section>
      )}
      {emulsion
        ? <EmulsionBlock check={emulsion} items={items} data={data} onApply={onPair} />
        : <p className="card small muted">Công thức không có đủ cả nước cất và pha dầu nên không cần tính HLB.</p>}
      {phInfo.bands.length > 0 && <PhWindowChart bands={phInfo.bands} window={phInfo.window} ph={ph} />}
      {absorbed.length > 0 ? (
        <>
          <PermeationChart actives={absorbed} />
          <ul className="small opt-tips">
            {absorbed.filter((a) => a.freeAcid != null).map((a) => (
              <li key={a.id}>{a.name}: {vn(a.freeAcid! * 100, a.freeAcid! < 0.1 ? 1 : 0)}% dạng axit tự do ở pH {vn(ph!)}.</li>
            ))}
            {[...tips].map(([text, name]) => <li key={text}><strong>{name}:</strong> {text}</li>)}
          </ul>
        </>
      ) : <p className="card small muted">Chưa có hoạt chất nào có dữ liệu khối lượng phân tử và logP để xét khả năng thấm qua da.</p>}
    </div>
  )
}
