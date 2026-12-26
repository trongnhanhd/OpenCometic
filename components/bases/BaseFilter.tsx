'use client'

import { useEffect, useState, type ReactNode } from 'react'

export type BaseRow = { id: string; fam: string; node: ReactNode }
export type BaseFam = { id: string; label: string; n: number }

/**
 * Danh sách 14 dạng nền: mặc định không hiện nền nào, chỉ hiện khi người đọc chọn một nhóm.
 * Liên kết từ trang khác trỏ thẳng vào một nền (/nen#kem) thì tự mở hết danh sách rồi cuộn tới nền đó.
 */
export default function BaseFilter({ fams, fit, fitLabel, rows, head }: { fams: BaseFam[]; fit: string[]; fitLabel: string; rows: BaseRow[]; head: ReactNode }) {
  const [sel, setSel] = useState('')

  // Địa chỉ trỏ thẳng vào một nền: mở cả danh sách rồi mở phần gập của nền đó và cuộn tới
  useEffect(() => {
    let open = 0
    const go = (h: string) => {
      const id = decodeURIComponent(h.replace(/^#/, ''))
      if (!id || !rows.some((r) => r.id === id)) return
      setSel('all')
      open = window.setTimeout(() => {
        const el = document.getElementById(id)
        if (el instanceof HTMLDetailsElement) {
          el.open = true
          el.scrollIntoView({ block: 'start' })
        }
      }, 0)
    }
    const first = window.setTimeout(() => go(window.location.hash), 0)
    const onHash = () => go(window.location.hash)
    window.addEventListener('hashchange', onHash)
    return () => {
      window.clearTimeout(first)
      window.clearTimeout(open)
      window.removeEventListener('hashchange', onHash)
    }
  }, [rows])

  const shown =
    sel === '' ? [] : sel === 'all' ? rows : sel === 'fit' ? rows.filter((r) => fit.includes(r.id)) : rows.filter((r) => r.fam === sel)

  const chip = (id: string, label: string, n: number) => (
    <button
      key={id}
      type="button"
      className={`chip big${sel === id ? ' active' : ''}`}
      aria-pressed={sel === id}
      onClick={() => setSel(sel === id ? '' : id)}
    >
      {label} <span className="tiny">{n}</span>
    </button>
  )

  return (
    <>
      <div className="chips base-fams" role="group" aria-label="Lọc dạng nền theo nhóm">
        {fit.length > 0 && chip('fit', fitLabel, fit.length)}
        {fams.map((f) => chip(f.id, f.label, f.n))}
        {chip('all', 'Tất cả', rows.length)}
      </div>
      {sel === '' ? (
        <p className="small muted m-0">Chọn một nhóm ở trên để xem các nền trong nhóm. Nhóm nào cũng mở được nhiều nền cùng lúc.</p>
      ) : shown.length === 0 ? (
        <p className="small muted m-0">Không có nền nào trong nhóm này.</p>
      ) : (
        <div className="base-list">
          {head}
          {shown.map((r) => r.node)}
        </div>
      )}
    </>
  )
}
