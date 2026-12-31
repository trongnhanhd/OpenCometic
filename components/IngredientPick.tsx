'use client'

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import Icon from '@/components/Icon'
import { findOptions, pickOptions, type PickOption } from '@/lib/ingredient-pick'
import type { LabIngredient } from '@/lib/lab'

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

type ListProps = { id: string; box: RefObject<HTMLInputElement | null>; found: PickOption[]; active: number; onActive: (i: number) => void; onPick: (o: PickOption) => void; popular: boolean; status?: string; head?: string; tag?: (o: PickOption) => string | undefined }

/** Danh sách gợi ý nổi trên cùng của trang, để bảng cuộn ngang và thanh dưới không che mất; mở lên trên khi bên dưới hết chỗ */
export function PickList({ id, box, found, active, onActive, onPick, popular, status, head = 'Hay dùng trong công thức', tag }: ListProps) {
  const list = useRef<HTMLUListElement>(null)
  useLayoutEffect(() => {
    const el = list.current
    const input = box.current
    if (!el || !input) return
    const place = () => {
      const r = input.getBoundingClientRect()
      const view = window.visualViewport
      const top = view?.offsetTop ?? 0
      const below = top + (view?.height ?? window.innerHeight) - r.bottom - 8
      const above = r.top - top - 8
      const up = below < 200 && above > below
      const width = Math.min(Math.max(r.width, 300), document.documentElement.clientWidth - 16)
      Object.assign(el.style, {
        width: `${width}px`,
        left: `${Math.max(8, Math.min(r.left, document.documentElement.clientWidth - width - 8))}px`,
        maxHeight: `${Math.max(120, Math.min(320, up ? above : below))}px`,
        top: up ? 'auto' : `${r.bottom + 2}px`,
        bottom: up ? `${document.documentElement.clientHeight - r.top + 2}px` : 'auto',
      })
    }
    el.showPopover?.()
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    window.visualViewport?.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
      window.visualViewport?.removeEventListener('resize', place)
    }
  }, [box])
  // Đi bằng phím mũi tên thì dòng đang chọn luôn nằm trong khung
  useLayoutEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [active])
  return (
    <ul ref={list} id={id} popover="manual" className="ing-list" role="listbox" aria-label="Kết quả tìm nguyên liệu" onMouseDown={(e) => e.preventDefault()}>
      {popular && found.length > 0 && <li role="presentation" className="ing-list-head">{head}</li>}
      {found.map((o, i) => (
        // onMouseDown chạy trước onBlur của ô nhập nên không mất lượt bấm
        <li key={o.ing.id} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); onPick(o) }} onMouseMove={() => { if (i !== active) onActive(i) }}>
          {o.ing.name_vi} {o.ing.inci !== o.ing.name_vi && <span className="muted tiny">{o.ing.inci}</span>}
          {o.banned && <span className="ing-ban">Chất cấm</span>}
          {tag?.(o) && <span className="ing-tag">{tag(o)}</span>}
        </li>
      ))}
      {!found.length && <li role="presentation" className="muted small">{status ?? 'Không tìm thấy nguyên liệu này'}</li>}
    </ul>
  )
}

/** Trạng thái chung của ô gõ tên có danh sách gợi ý. `text` null: chưa gõ gì từ lúc mở */
export function usePick(options: PickOption[], limits: { exclude?: string[]; skip?: Set<string> }, start = false) {
  const listId = useId()
  const box = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(start)
  const [text, setText] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const { exclude, skip } = limits
  const found = useMemo(() => (open ? findOptions(options, text ?? '', { exclude, skip }) : []), [options, text, open, exclude, skip])
  const show = () => { setOpen(true); setActive(0) }
  const close = () => { setOpen(false); setText(null) }
  const type = (t: string) => { show(); setText(t) }
  /** Mũi tên đi trong danh sách, Esc đóng; trả về true khi đã dùng phím */
  const move = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { if (open) setActive((a) => Math.max(0, Math.min(a + 1, found.length - 1))); else show() }
    else if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0))
    else if (e.key === 'Escape' && open) close()
    else return false
    e.preventDefault()
    return true
  }
  const inputProps = {
    ref: box, type: 'text', role: 'combobox', autoComplete: 'off', 'aria-expanded': open, 'aria-controls': listId, 'aria-autocomplete': 'list' as const,
    'aria-activedescendant': open && found[active] ? `${listId}-${active}` : undefined,
  }
  const list = { id: listId, box, found, active, onActive: setActive, popular: !text?.trim() }
  return { box, open, text, found, active, show, close, type, move, inputProps, list }
}

/** Ô chọn nguyên liệu bằng cách gõ tên (tiếng Việt có hoặc không dấu, tiếng Anh, INCI): thư viện có hàng nghìn chất, quá dài cho một danh sách thả xuống */
export default function IngredientPick({
  options, value, name, onPick, onOpen, exclude, skip, required, status, find, placeholder = 'Gõ tên nguyên liệu hoặc INCI', label = 'Nguyên liệu',
}: {
  options: PickOption[]
  value: string
  /** tên hiển thị của nguyên liệu đang chọn */
  name: string
  /** id rỗng: người dùng xoá trắng ô */
  onPick: (id: string, name: string) => void
  onOpen?: () => void
  exclude?: string[]
  /** không gợi ý khi chưa gõ, gõ tên thì vẫn thấy */
  skip?: Set<string>
  required?: boolean
  /** thay cho "không tìm thấy" khi danh sách chưa có */
  status?: string
  /** nằm trong thanh tìm: cùng dáng với ô tìm (kính lúp, nút xoá chữ) */
  find?: boolean
  placeholder?: string
  label?: string
}) {
  // text null: chưa gõ, ô hiện tên nguyên liệu đang chọn
  const { open, text, found, active, show, close, type, move, inputProps, list } = usePick(options, { exclude, skip })
  const begin = () => { if (!open) { show(); onOpen?.() } }
  const pick = (o: PickOption | undefined) => {
    if (o && o.ing.id !== value) onPick(o.ing.id, o.ing.name_vi)
    close()
  }
  return (
    <div className={find ? 'ing-pick search-pill' : 'ing-pick'}>
      {find && <Icon name="search" />}
      <input
        {...inputProps} aria-label={label} placeholder={placeholder} required={required} value={text ?? name}
        onFocus={(e) => e.target.select()}
        onClick={begin}
        onChange={(e) => { begin(); type(e.target.value) }}
        onBlur={() => { if (text != null && !text.trim() && value) onPick('', ''); close() }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) onOpen?.()
          if (move(e)) return
          if (e.key === 'Enter' && open) {
            e.preventDefault()
            if (text != null && !text.trim()) { if (value) onPick('', ''); close() } else pick(found[active])
          }
        }}
      />
      {find && value && <button type="button" className="search-x" title="Xoá chữ đã gõ" aria-label="Xoá chữ đã gõ" onClick={() => { close(); onPick('', '') }}><Icon name="close" /></button>}
      {open && <PickList {...list} onPick={pick} status={status} />}
    </div>
  )
}

/**
 * Ô tên của một dòng trong bảng thành phần: gõ tự do, tên không có trong thư viện vẫn giữ được.
 * Chọn một gợi ý thì gọi onPick; mọi chữ gõ vào đi qua onType.
 */
export function IngredientName({ options, value, onType, onPick, onOpen, onFocus, onDone, start = false, skip, status, className, maxLength }: {
  options: PickOption[]
  value: string
  onType: (text: string) => void
  onPick: (id: string, name: string) => void
  onOpen?: () => void
  onFocus?: () => void
  /** rời khỏi ô */
  onDone?: () => void
  /** ô vừa thay cho tên đang hiện: nhận con trỏ và mở gợi ý ngay */
  start?: boolean
  skip?: Set<string>
  status?: string
  className?: string
  maxLength?: number
}) {
  const { box, open, found, active, show, close, type, move, inputProps, list } = usePick(options, { skip }, start)
  const begin = () => { if (!open) { show(); onOpen?.() } }
  const [atStart] = useState(start)
  useEffect(() => {
    if (!atStart) return
    box.current?.focus()
    box.current?.select()
  }, [atStart, box])
  /** Sang ô tỷ lệ, sau khi dòng đã nhận nguyên liệu mới */
  const next = () => {
    const pct = box.current?.closest('tr')?.querySelector<HTMLInputElement>('.pct-input')
    setTimeout(() => pct?.focus(), 0)
  }
  const pick = (o: PickOption) => {
    close()
    onPick(o.ing.id, o.ing.name_vi)
    next()
  }
  return (
    <div className="ing-pick">
      <input
        {...inputProps} aria-label="Tên nguyên liệu" placeholder="Gõ tên nguyên liệu hoặc INCI" className={className} maxLength={maxLength} value={value}
        onFocus={onFocus}
        onClick={begin}
        onChange={(e) => { begin(); type(e.target.value); onType(e.target.value) }}
        onBlur={() => { close(); onDone?.() }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) onOpen?.()
          if (move(e)) return
          if (e.key === 'Enter') { e.preventDefault(); if (open && found[active]) pick(found[active]); else next() }
        }}
      />
      {open && <PickList {...list} onPick={pick} status={status} />}
    </div>
  )
}

/** IngredientPick cho form gửi lên máy chủ: gửi id trong trường `name`, tải danh sách khi người dùng bấm vào ô */
export function IngredientField({ name, defaultId = '', defaultName = '', onChange, find, auto, ...rest }: {
  name: string
  defaultId?: string
  defaultName?: string
  onChange?: (id: string) => void
  /** nằm trong thanh tìm: chọn hoặc xoá xong thì gửi form ngay */
  find?: boolean
  /** chọn một nguyên liệu xong thì gửi form ngay; xoá trắng thì chưa gửi */
  auto?: boolean
  exclude?: string[]
  required?: boolean
  placeholder?: string
  label?: string
}) {
  const [sel, setSel] = useState({ id: defaultId, name: defaultName })
  const [options, setOptions] = useState<PickOption[] | null>(null)
  const [failed, setFailed] = useState(false)
  const sent = useRef<HTMLInputElement>(null)
  const load = () => {
    if (options) return
    setFailed(false)
    loadFullOptions().then(setOptions, () => setFailed(true))
  }
  return (
    <>
      <input ref={sent} type="hidden" name={name} value={sel.id} />
      <IngredientPick
        {...rest} options={options ?? []} value={sel.id} name={sel.name} onOpen={load} find={find}
        onPick={(id, n) => {
          setSel({ id, name: n })
          onChange?.(id)
          if (!(find || (auto && id)) || !sent.current) return
          sent.current.value = id
          sent.current.form?.requestSubmit()
        }}
        status={options ? undefined : failed ? 'Chưa tải được danh sách. Bấm ra ngoài rồi bấm lại để thử lại.' : 'Đang tải danh sách…'}
      />
    </>
  )
}
