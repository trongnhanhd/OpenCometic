'use client'

import { useState, type ComponentProps } from 'react'

/** Giá trị đang hiện trong ô: người dùng đổi thì theo ngay, địa chỉ trang đổi từ nơi khác (bấm “Bỏ lọc”, quay lại) thì theo địa chỉ */
function useAddressValue<T>(address: T) {
  const [value, setValue] = useState(address)
  const [seen, setSeen] = useState(address)
  if (seen !== address) { setSeen(address); setValue(address) }
  return [value, setValue] as const
}

/** Ô chọn trong thanh tìm (FindBar), gửi form ngay khi đổi giá trị. `all`: giá trị nghĩa là không lọc; khác giá trị này thì ô đổi viền hồng để thấy là đang lọc. */
export default function AutoSubmitSelect({ all, defaultValue = '', className, ...props }: ComponentProps<'select'> & { all?: string }) {
  const [value, setValue] = useAddressValue(String(defaultValue))
  const on = all !== undefined && value !== all
  return <select {...props} value={value} className={[className, on ? 'on' : ''].filter(Boolean).join(' ') || undefined} onChange={(e) => { setValue(e.currentTarget.value); e.currentTarget.form?.requestSubmit() }} />
}

/** Lựa chọn bật tắt trong thanh tìm, gửi form ngay khi đổi */
export function AutoSubmitCheck({ children, defaultChecked = false, ...props }: Omit<ComponentProps<'input'>, 'type' | 'value'>) {
  const [checked, setChecked] = useAddressValue(defaultChecked)
  return <label className="check-pill"><input {...props} type="checkbox" value="1" checked={checked} onChange={(e) => { setChecked(e.currentTarget.checked); e.currentTarget.form?.requestSubmit() }} /> {children}</label>
}
