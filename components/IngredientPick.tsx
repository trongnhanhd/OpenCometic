'use client'

import { useId, useMemo, useState } from 'react'
import { foldName } from '@/lib/ingredient-names'
import type { LabIngredient } from '@/lib/lab'

export type PickOption = { ing: LabIngredient; keys: string[] }
const MAX_SHOWN = 30

/** Chuẩn bị một lần cho mọi ô: xếp theo tên, tạo khoá tìm không dấu */
export const pickOptions = (list: LabIngredient[]): PickOption[] =>
  [...list]
    .sort((a, b) => a.name_vi.localeCompare(b.name_vi, 'vi'))
    .map((ing) => ({ ing, keys: [ing.name_vi, ing.inci, ing.name_en ?? ''].filter(Boolean).map(foldName) }))

/** Danh sách đầy đủ, tải một lần cho cả phiên; lỗi thì lần gọi sau thử lại */
let fullList: Promise<LabIngredient[]> | null = null
export const loadFullList = () =>
  (fullList ??= fetch('/lab/ingredients')
    .then((r) => (r.ok ? (r.json() as Promise<LabIngredient[]>) : Promise.reject(new Error(`HTTP ${r.status}`))))
    .catch((e) => {
      fullList = null
      throw e
    }))
let fullOptions: Promise<PickOption[]> | null = null
const loadFullOptions = () =>
  (fullOptions ??= loadFullList().then(pickOptions).catch((e) => {
    fullOptions = null
    throw e
  }))

/** Ô chọn nguyên liệu bằng cách gõ tên (tiếng Việt có hoặc không dấu, tiếng Anh, INCI): thư viện có hàng nghìn chất, quá dài cho một danh sách thả xuống */
export default function IngredientPick({
  options, value, name, onPick, onOpen, exclude, required, status, placeholder = 'Gõ tên nguyên liệu', label = 'Nguyên liệu',
}: {
  options: PickOption[]
  value: string
  /** tên hiển thị của nguyên liệu đang chọn */
  name: string
  /** id rỗng: người dùng xoá trắng ô */
  onPick: (id: string, name: string) => void
  onOpen?: () => void
  exclude?: string[]
  required?: boolean
  /** thay cho "không tìm thấy" khi danh sách chưa có */
  status?: string
  placeholder?: string
  label?: string
}) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  // null: chưa gõ, ô hiện tên nguyên liệu đang chọn
  const [text, setText] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const found = useMemo(() => {
    if (!open) return []
    const q = foldName(text ?? '')
    const starts: PickOption[] = []
    const has: PickOption[] = []
    for (const o of options) {
      if (exclude?.includes(o.ing.id)) continue
      if (o.keys.some((k) => k.startsWith(q))) starts.push(o)
      else if (o.keys.some((k) => k.includes(q))) has.push(o)
      if (starts.length >= MAX_SHOWN) break
    }
    return [...starts, ...has].slice(0, MAX_SHOWN)
  }, [options, text, open, exclude])
  const show = () => { if (!open) { setOpen(true); setActive(0); onOpen?.() } }
  const close = () => { setOpen(false); setText(null) }
  const pick = (o: PickOption | undefined) => {
    if (o && o.ing.id !== value) onPick(o.ing.id, o.ing.name_vi)
    close()
  }
  return (
    <div className="ing-pick">
      <input
        type="text" role="combobox" aria-label={label} aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={open && found[active] ? `${listId}-${active}` : undefined}
        autoComplete="off" placeholder={placeholder} required={required} value={text ?? name}
        onFocus={(e) => e.target.select()}
        onClick={show}
        onChange={(e) => { show(); setText(e.target.value); setActive(0) }}
        onBlur={() => { if (text != null && !text.trim() && value) onPick('', ''); close() }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); if (open) setActive((a) => Math.max(0, Math.min(a + 1, found.length - 1))); else show() }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
          else if (e.key === 'Enter' && open) {
            e.preventDefault()
            if (text != null && !text.trim()) { if (value) onPick('', ''); close() } else pick(found[active])
          } else if (e.key === 'Escape') close()
        }}
      />
      {open && (
        <ul id={listId} role="listbox" aria-label="Kết quả tìm nguyên liệu">
          {found.map((o, i) => (
            // onMouseDown chạy trước onBlur của ô nhập nên không mất lượt bấm
            <li key={o.ing.id} id={`${listId}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); pick(o) }} onMouseEnter={() => setActive(i)}>
              {o.ing.name_vi} <span className="muted tiny">{o.ing.inci}</span>
            </li>
          ))}
          {!found.length && <li className="muted small">{status ?? 'Không tìm thấy nguyên liệu này'}</li>}
        </ul>
      )}
    </div>
  )
}

/** IngredientPick cho form gửi lên máy chủ: gửi id trong trường `name`, tải danh sách khi người dùng bấm vào ô */
export function IngredientField({ name, defaultId = '', defaultName = '', ...rest }: {
  name: string
  defaultId?: string
  defaultName?: string
  exclude?: string[]
  required?: boolean
  placeholder?: string
  label?: string
}) {
  const [sel, setSel] = useState({ id: defaultId, name: defaultName })
  const [options, setOptions] = useState<PickOption[] | null>(null)
  const [failed, setFailed] = useState(false)
  const load = () => {
    if (options) return
    setFailed(false)
    loadFullOptions().then(setOptions, () => setFailed(true))
  }
  return (
    <>
      <input type="hidden" name={name} value={sel.id} />
      <IngredientPick
        {...rest} options={options ?? []} value={sel.id} name={sel.name} onOpen={load} onPick={(id, n) => setSel({ id, name: n })}
        status={options ? undefined : failed ? 'Chưa tải được danh sách. Bấm ra ngoài rồi bấm lại để thử lại.' : 'Đang tải danh sách…'}
      />
    </>
  )
}
