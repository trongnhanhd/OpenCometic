'use client'

import { useEffect, useMemo, useRef } from 'react'
import Icon from '@/components/Icon'
import { reviewFix, type Checkup } from '@/lib/lab-review'

/** Đánh giá lại ngay sau khi sửa: kiểm tra cả công thức thêm một lần, đặt cạnh kết quả trước khi sửa */
export default function FixReview({ before, after, note, at, onUndo, onMore }: {
  before: Checkup
  after: Checkup
  note: string
  /** Đang hiện ở mục nào: để nút sửa tiếp mở tại chỗ hay dẫn sang mục kia */
  at: 'warnings' | 'tech'
  onUndo: () => void
  onMore: (part: 'warnings' | 'tech') => void
}) {
  const box = useRef<HTMLDivElement>(null)
  // Bảng cách sửa vừa đóng lại làm trang ngắn đi: kéo kết quả vào khung nhìn
  useEffect(() => { box.current?.scrollIntoView({ block: 'nearest' }) }, [before])
  const r = useMemo(() => reviewFix(before, after), [before, after])
  const rest = [...r.left, ...r.tech]
  const clean = !rest.length && !r.fresh.length
  const more = (part: 'warnings' | 'tech', text: string) => (part === at
    ? <button type="button" className="btn small" onClick={() => onMore(part)}>{text}</button>
    : <a className="btn small" href={part === 'tech' ? '#can-xem-lai' : '#canh-bao'} onClick={() => onMore(part)}>{text}</a>)
  return (
    <div className="fix-review" ref={box} role="status">
      <p className="m-0"><Icon name={clean ? 'check_circle' : 'warning'} /> <strong>Đánh giá lại sau khi sửa: {clean ? 'đạt, không còn lỗi cần sửa' : `còn ${rest.length + r.fresh.length} lỗi`}</strong></p>
      <p className="small m-0">{note}{r.hints > 0 && ` Còn ${r.hints} gợi ý và lời dặn, không bắt buộc sửa.`}</p>
      <table className="fix-table">
        <thead><tr><th scope="col">Kiểm tra lại</th><th scope="col">Trước</th><th scope="col">Sau</th></tr></thead>
        <tbody>
          {r.rows.map((x) => (
            <tr key={x.label}><th scope="row">{x.label}</th><td>{x.from}</td><td className={x.tone === 'good' ? 'ok-text' : x.tone === 'bad' ? 'warn-text' : undefined}>{x.tone === 'good' ? <><Icon name="check" label="tốt hơn" /> </> : x.tone === 'bad' ? <><Icon name="arrow_downward" label="kém hơn" /> </> : null}<strong>{x.to}</strong></td></tr>
          ))}
        </tbody>
      </table>
      {r.fresh.length > 0 && <div className="small"><strong>Mới phát sinh</strong><ul className="fix-left">{r.fresh.map((x) => <li key={x.key}>{x.title}</li>)}</ul></div>}
      {rest.length > 0 && <div className="small"><strong>Chưa hết</strong><ul className="fix-left">{rest.map((x) => <li key={x.key}>{x.title}</li>)}</ul></div>}
      {r.cleared.length > 0 && <details className="small"><summary>Đã hết {r.cleared.length} lỗi</summary><ul className="fix-left">{r.cleared.map((x) => <li key={x.key}>{x.title}</li>)}</ul></details>}
      <div className="fix-acts">
        {(r.left.length > 0 || r.fresh.some((x) => !x.key.startsWith('kt:'))) && more('warnings', at === 'warnings' ? 'Sửa tiếp' : 'Sửa ở Cảnh báo và gợi ý')}
        {(r.tech.length > 0 || r.fresh.some((x) => x.key.startsWith('kt:'))) && more('tech', at === 'tech' ? 'Sửa tiếp' : 'Sửa ở Kỹ thuật & Bảo quản')}
        <button type="button" className="btn secondary small" onClick={onUndo}>Hoàn tác</button>
      </div>
    </div>
  )
}
