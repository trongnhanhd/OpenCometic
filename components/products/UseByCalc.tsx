'use client'

import Link from 'next/link'
import { useState } from 'react'
import Icon from '@/components/Icon'
import { daysTo, fullDay, isDay, KHO, leftText, bestBy } from '@/lib/my-products'

const COMMON = [3, 6, 12, 24]

/** Ô tính hạn một lọ, ai cũng dùng được. Bấm lưu thì kho mở ra với các ngày vừa nhập. */
export default function UseByCalc({ today, loggedIn }: { today: string; loggedIn: boolean }) {
  const [opened, setOpened] = useState('')
  const [months, setMonths] = useState('12')
  const [printed, setPrinted] = useState('')
  const n = Number(months)
  const pao = Number.isInteger(n) && n >= 1 && n <= 60 ? n : null
  const at = bestBy({ opened_on: isDay(opened) ? opened : null, pao_months: pao, expires_on: isDay(printed) ? printed : null })
  const left = at ? daysTo(at.day, today) : null
  const save = `${KHO}?${new URLSearchParams({ ...(isDay(opened) ? { mo: opened } : {}), ...(pao ? { pao: String(pao) } : {}), ...(isDay(printed) ? { hsd: printed } : {}) })}#them`
  return (
    <div className="card useby">
      <div className="useby-in">
        <label className="field"><span>Ngày mở nắp</span><input type="date" value={opened} min="2000-01-01" max={today} onChange={(e) => setOpened(e.target.value)} /></label>
        <div className="field"><span id="so-thang">Số tháng trên vỏ</span>
          <div className="useby-months" role="group" aria-labelledby="so-thang">
            {COMMON.map((m) => <button key={m} type="button" className={`chip${pao === m ? ' active' : ''}`} aria-pressed={pao === m} onClick={() => setMonths(String(m))}>{m}M</button>)}
            <input type="number" min={1} max={60} step={1} inputMode="numeric" aria-label="Số tháng khác" value={months} onChange={(e) => setMonths(e.target.value)} />
          </div>
        </div>
        <label className="field"><span>Hạn in trên vỏ (nếu có)</span><input type="date" value={printed} min="2000-01-01" max="2100-01-01" onChange={(e) => setPrinted(e.target.value)} /></label>
      </div>
      <div className="useby-out" role="status">
        {at && left !== null ? (
          <>
            <p className="m-0">Nên dùng xong trước</p>
            <strong className={left < 0 ? 'over' : undefined}>{fullDay(at.day)}</strong>
            <p className="m-0">{leftText(left)}, tính theo {at.by === 'opened' ? 'ngày mở nắp' : 'hạn in trên vỏ'}.</p>
            {loggedIn
              ? <Link className="btn" href={save} prefetch={false}><Icon name="inventory_2" /> Lưu vào kho</Link>
              : <a className="btn" href={`/login?next=${encodeURIComponent(save)}`} rel="nofollow" aria-haspopup="dialog" data-login="stock" data-next={save}><Icon name="inventory_2" /> Lưu vào kho</a>}
          </>
        ) : <p className="m-0">Chọn ngày mở nắp để thấy hạn thật của lọ. Không nhớ ngày thì lấy ngày bạn mua.</p>}
      </div>
    </div>
  )
}
