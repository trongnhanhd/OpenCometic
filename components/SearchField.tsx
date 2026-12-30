'use client'

import { useRef, type ComponentProps } from 'react'
import Icon from '@/components/Icon'

/**
 * Hình dáng chung của mọi ô tìm trên trang: kính lúp đứng trước, nút xoá chữ đứng sau khi đã gõ, không có nút "Tìm" bên cạnh vì danh sách tự đổi.
 * Lời gợi ý bắt đầu bằng "Tìm" và cũng là tên ô cho trình đọc màn hình, trừ khi có `aria-label` riêng.
 */
export default function SearchField({ onClear, busy, ...props }: Omit<ComponentProps<'input'>, 'type' | 'className' | 'ref'> & { onClear: () => void; /** đang chờ danh sách mới */ busy?: boolean }) {
  const box = useRef<HTMLInputElement>(null)
  return (
    <label className="search-pill" aria-busy={busy || undefined}>
      {busy ? <span className="search-wait" aria-hidden="true" /> : <Icon name="search" />}
      <input autoComplete="off" enterKeyHint="search" aria-label={props.placeholder} {...props} ref={box} type="search" />
      {!!props.value && <button type="button" className="search-x" title="Xoá chữ đã gõ" aria-label="Xoá chữ đã gõ" onClick={() => { onClear(); box.current?.focus() }}><Icon name="close" /></button>}
    </label>
  )
}
