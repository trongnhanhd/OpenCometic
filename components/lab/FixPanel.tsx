'use client'
import { useEffect, useState } from 'react'
import type { FixLevel, FixPlan, FixProblem } from '@/lib/lab-fix'

const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 })
type Fixer = typeof import('@/lib/lab-fix')

/**
 * Cách sửa tính từ bảng thành phần đang có, theo ba mức. `only`: sửa riêng một cảnh báo, hoặc cả nhóm lỗi kỹ thuật (TECH_FIX).
 * Phần tính chỉ tải khi mở, chạy ngay trong trình duyệt; bảng đổi trong lúc đang mở thì tính lại.
 */
export default function FixPanel({ problem, ready, only, onApply, onClose }: {
  problem: FixProblem
  ready: boolean
  only?: string
  onApply: (plan: FixPlan, note: string) => void
  onClose: () => void
}) {
  const [done, setDone] = useState<{ problem: FixProblem; plans: FixPlan[]; lib: Fixer } | null>(null)
  const [failed, setFailed] = useState(false)
  const [picked, setPicked] = useState<FixLevel | null>(null)
  useEffect(() => {
    if (!ready) return
    let live = true
    // Lần đầu chờ một nhịp cho chữ "Đang tính" hiện ra; đang gõ trong bảng thì chờ gõ xong
    const t = setTimeout(() => {
      import('@/lib/lab-fix').then((lib) => { if (live) setDone({ problem, plans: lib.planFixes(problem, only), lib }) }).catch(() => live && setFailed(true))
    }, done ? 500 : 50)
    return () => { live = false; clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `done` chỉ để chọn thời gian chờ
  }, [problem, ready, only])

  if (failed) return <div className="fix-panel"><p className="small m-0" role="alert">Chưa tính được cách sửa. Tải lại trang rồi thử lại.</p></div>
  if (!done || done.problem !== problem) return <div className="fix-panel"><p className="small m-0" role="status">Đang tính trên bảng thành phần…</p></div>
  const { plans, lib } = done
  const single = !!only && only !== lib.TECH_FIX
  if (!plans.length) {
    return (
      <div className="fix-panel">
        <p className="small m-0" role="status">{single ? 'Lỗi này chưa sửa được chỉ bằng cách đổi bảng thành phần mà không sinh lỗi khác.' : 'Chưa có cách đổi bảng thành phần nào tốt hơn bảng đang có.'} Hãy làm theo phần “Cách sửa” ghi ở cảnh báo.</p>
        <button type="button" className="btn secondary small" onClick={onClose}>Đóng</button>
      </div>
    )
  }
  const plan = plans.find((x) => x.level === picked) ?? plans.find((x) => x.level === 'vua') ?? plans[0]
  const name = lib.FIX_LABEL[plan.level]
  const count = plan.changes.filter((c) => !c.fill).length + (plan.phChange ? 1 : 0)
  const all = plan.cleared.length + plan.left.length
  return (
    <div className="fix-panel">
      {plans.length > 1 && (
        <div className="seg-bar" role="radiogroup" aria-label="Mức sửa">
          {plans.map((x) => (
            <label key={x.level}>
              <input type="radio" name={`muc-sua-${only ?? 'tat-ca'}`} checked={x === plan} onChange={() => setPicked(x.level)} />
              <span>{lib.FIX_LABEL[x.level]}</span>
            </label>
          ))}
        </div>
      )}
      <p className="small m-0">
        {plans.length === 1 && 'Bảng này chỉ cần một mức sửa. '}{lib.fixHint(plan.level, only)}
        {!single && <> Hết <strong>{plan.cleared.length}/{all}</strong> cảnh báo.</>}
        {plan.score && plan.score.from !== plan.score.to && <> Điểm hợp da {plan.score.from} → <strong>{plan.score.to}</strong>.</>}
      </p>
      <table className="fix-table">
        <thead><tr><th scope="col">Thành phần</th><th scope="col">Đang có</th><th scope="col">Sửa thành</th></tr></thead>
        <tbody>
          {plan.changes.filter((c) => !c.fill).map((c) => (
            <tr key={c.id}>
              <th scope="row">{c.name}</th>
              <td>{c.from === null ? <span className="chip mint">Thêm</span> : `${vn(c.from)}%`}</td>
              <td>{c.to === null ? <span className="chip danger">Bỏ</span> : <strong>{vn(c.to)}%</strong>}</td>
            </tr>
          ))}
          {plan.phChange && <tr><th scope="row">pH</th><td>{plan.phChange.from === null ? '' : vn(plan.phChange.from)}</td><td><strong>{vn(plan.phChange.to)}</strong></td></tr>}
          {plan.changes.filter((c) => c.fill).map((c) => (
            <tr key={c.id} className="muted"><th scope="row">{c.name} (bù cho đủ 100%)</th><td>{c.from === null ? '' : `${vn(c.from)}%`}</td><td>{c.to === null ? '0%' : `${vn(c.to)}%`}</td></tr>
          ))}
        </tbody>
      </table>
      {plan.fresh.length > 0 && <p className="small m-0">Phát sinh: {plan.fresh.map((w) => w.title).join('; ')}.</p>}
      {!single && plan.left.length > 0 && (
        <details className="small"><summary>Còn {plan.left.length} cảnh báo mức này chưa sửa</summary><ul className="fix-left">{plan.left.map((w) => <li key={w.key}>{w.title}</li>)}</ul></details>
      )}
      <div className="fix-acts">
        <button type="button" className="btn small" onClick={() => onApply(plan, `Đã sửa theo mức ${name}: ${count} thay đổi.`)}>Áp dụng mức {name}</button>
        <button type="button" className="btn secondary small" onClick={onClose}>Đóng</button>
        <span className="small muted">Kết quả tính trên giấy, hãy pha mẻ nhỏ thử trước.</span>
      </div>
    </div>
  )
}
