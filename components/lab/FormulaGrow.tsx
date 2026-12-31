'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import type { Grown, GrowRound, Kind } from '@/lib/formula-grow'
import { encodeRows, type LabData, type LabRow } from '@/lib/lab'
import type { FixProblem } from '@/lib/lab-fix'
import type { ProfileInput } from '@/lib/skin-research'

const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 })
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * Nút Gợi ý công thức: suy ra dạng sản phẩm, hoạt chất, mùi hương, cách dùng từ hồ sơ da ở phần 1, dựng cả bảng rồi tự đánh giá
 * và sửa từng vòng (lib/formula-grow.ts). Phần tính chỉ tải khi bấm, chạy ngay trong trình duyệt.
 */
export default function FormulaGrow({ profile, profileName, chosen, data, rules, ready, block, within, rows, onApply, onUndo, onClose }: {
  profile: ProfileInput
  profileName?: string
  /** Người dùng đã chọn hồ sơ hoặc tự khai làn da; chưa thì đang tính theo giá trị mở đầu */
  chosen: boolean
  data: LabData
  rules: FixProblem['rules']
  /** Đã đủ danh sách nguyên liệu và giới hạn pháp lý */
  ready: boolean
  /** Lý do chưa bấm được */
  block?: string
  within: Kind | null
  rows: LabRow[]
  onApply: (g: Grown) => void
  /** null: bảng đã đổi sau gợi ý, không còn hoàn tác được từ đây */
  onUndo: (() => void) | null
  /** Đóng phần kết quả, giữ bảng đã điền */
  onClose: () => void
}) {
  const [run, setRun] = useState<{ rounds: GrowRound[] } | null>(null)
  const [done, setDone] = useState<{ g: Grown; skin: string; about: string; variant: number; form?: string } | null>(null)
  const [failed, setFailed] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  // Bảng vừa điền làm trang dài ra: giữ kết quả trong khung nhìn
  useEffect(() => { if (done) box.current?.scrollIntoView({ block: 'nearest' }) }, [done])

  const skin = JSON.stringify([profile, within])
  /** Vẫn là làn da và loại sản phẩm lúc gợi ý: lần bấm sau là xin công thức khác */
  const same = done?.skin === skin
  const start = async (o: { variant: number; form?: string }) => {
    if (run) return
    setFailed(false)
    setRun({ rounds: [] })
    try {
      const lib = await import('@/lib/formula-grow')
      const it = lib.growFormula({ profile, data, rules, within, ...o, seed: `${Date.now()}` })
      const rounds: GrowRound[] = []
      for (;;) {
        // Nhường một nhịp cho trang vẽ vòng vừa xong
        await new Promise((r) => setTimeout(r, 0))
        if (!alive.current) return
        const r = it.next()
        if (r.done) {
          setDone({ g: r.value, skin, about: lib.skinText(profile), ...o })
          onApply(r.value)
          break
        }
        rounds.push(r.value)
        setRun({ rounds: [...rounds] })
      }
    } catch (e) {
      console.error(e)
      if (alive.current) setFailed(true)
    }
    if (alive.current) setRun(null)
  }

  const empty = !rows.some((r) => r.id)
  const g = done?.g
  const changed = !!g && encodeRows(rows) !== encodeRows(g.rows.map((r) => ({ key: r.id, ...r })))
  const clean = !!g && !g.left.length && g.checks.every((x) => x.ok)
  const [when, amount, ...more] = g?.usage ?? []
  return (
    <div className="grow">
      <button
        type="button" className={`btn hold-xl${empty && !done ? '' : ' secondary'}`} disabled={!ready || !!block || !!run} aria-busy={!!run}
        onClick={() => start(same ? { variant: done!.variant + 1, form: done!.form } : { variant: 0 })}
      >
        <Icon name="auto_awesome" /> {run ? 'Đang dựng…' : same ? 'Gợi ý công thức khác' : 'Gợi ý công thức'}
      </button>
      {!done && !run && !failed && (
        <p className="small muted m-0">{block ?? 'Chọn dạng, hoạt chất, mùi hương và cách dùng theo hồ sơ da ở phần 1, dựng đủ bảng rồi tự đánh giá và sửa.'}</p>
      )}
      {failed && <p className="small m-0" role="alert">Chưa dựng được công thức. Tải lại trang rồi thử lại.</p>}
      {run && <p className="small m-0" role="status">{run.rounds.length ? `Vòng ${run.rounds.length}: ${run.rounds.at(-1)!.did}.` : 'Đang chọn dạng và hoạt chất…'}</p>}
      {g && !run && (
        <div className="fix-panel" ref={box}>
          <p className="m-0" role="status"><Icon name={clean ? 'check_circle' : 'warning'} /> <strong>{g.form.name}{g.score !== null && `, hợp da ${g.score}/100`}</strong></p>
          <p className="small muted m-0">
            Dựa trên {profileName ? `hồ sơ “${profileName}”` : chosen ? 'làn da bạn khai' : 'làn da đang chọn sẵn'}: {done!.about}.{!chosen && ' Chọn đúng làn da ở phần 1 để gợi ý sát hơn.'}
          </p>
          {!same && <p className="small m-0">Hồ sơ da hoặc loại sản phẩm đã đổi sau gợi ý này. Bấm Gợi ý công thức để dựng lại.</p>}
          {same && changed && <p className="small m-0">Bảng đã được sửa sau gợi ý này.</p>}
          <label className="small">Dạng sản phẩm<br />
            <select value={g.form.id} onChange={(e) => start({ variant: 0, form: e.target.value })}>
              {g.forms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
          {g.form.why.length > 0 && <p className="small muted m-0">{cap(g.form.why.slice(0, 3).join('; '))}.</p>}
          <dl className="grow-list">
            <dt>Hoạt chất</dt>
            <dd>{g.actives.length ? <ul>{g.actives.map((a) => <li key={a.id}><strong>{a.name} {vn(a.pct)}%</strong><span className="small muted">{a.why}</span></li>)}</ul> : 'Dạng này không cần hoạt chất riêng.'}</dd>
            <dt>Mùi hương</dt>
            <dd>{g.scent ? <strong>{g.scent.name} {vn(g.scent.pct)}%</strong> : <strong>Không mùi</strong>}<span className="small muted">{g.scentWhy}</span></dd>
            <dt>Cách dùng</dt>
            <dd><strong>{when.text}</strong><span className="small muted">{amount.text}</span></dd>
          </dl>
          <details className="small">
            <summary>Thứ tự, lưu ý và bảo quản</summary>
            <ul className="fix-left">{more.map((u) => <li key={u.label}>{u.label}: {u.text}</li>)}</ul>
          </details>
          <details className="small" open>
            <summary>Đánh giá cấu trúc: {clean ? 'đạt' : `còn ${g.left.length || g.checks.filter((x) => !x.ok).length} điều cần xem`}{g.rounds.length > 0 ? `, sau ${g.rounds.length} vòng phát triển` : clean && ' ngay lần đầu'}</summary>
            {g.rounds.length > 0 && (
              <ol className="fix-left">
                {g.rounds.map((r, i) => (
                  <li key={i}>
                    {r.found.length ? `Thấy: ${r.found.map((t) => t.replace(/\.$/, '')).join('; ')}. Đã ${r.did}` : `Không còn lỗi, ${r.did} để nâng điểm hợp da`}
                    {r.from !== null && r.to !== null && r.from !== r.to && <> ({r.from} → {r.to})</>}.
                  </li>
                ))}
              </ol>
            )}
            <ul className="grow-checks">
              {g.checks.map((x) => <li key={x.text}><Icon name={x.ok ? 'check' : 'warning'} /><span>{x.text}</span></li>)}
              {g.left.map((x) => <li key={x}><Icon name="warning" /><span>{x}</span></li>)}
            </ul>
          </details>
          <div className="fix-acts">
            {onUndo && <button type="button" className="btn secondary small" onClick={() => { setDone(null); onUndo() }}>Hoàn tác</button>}
            <button type="button" className="btn secondary small" onClick={() => { setDone(null); onClose() }}>Đóng</button>
            <span className="small muted">Kết quả tính trên giấy, hãy pha mẻ nhỏ thử trước.</span>
          </div>
        </div>
      )}
    </div>
  )
}
