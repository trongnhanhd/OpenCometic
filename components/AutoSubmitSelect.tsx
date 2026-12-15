'use client'

import type { ComponentProps } from 'react'

/** Ô chọn gửi form ngay khi đổi giá trị (không cần bấm nút). Không có JavaScript thì vẫn gửi bằng Enter hoặc nút của form. */
export default function AutoSubmitSelect(props: ComponentProps<'select'>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />
}
