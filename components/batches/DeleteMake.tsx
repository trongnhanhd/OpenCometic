'use client'

import { useTransition } from 'react'
import { useConfirm } from '@/components/admin/ConfirmDialog'
import { IconFace } from '@/components/recipes/IconTool'

/** Xoá mẻ: nút chỉ có biểu tượng nên hỏi lại trước khi xoá */
export default function DeleteMake({ id, title, action }: { id: number; title: string; action: (form: FormData) => Promise<void> }) {
  const [confirm, dialog] = useConfirm()
  const [busy, start] = useTransition()
  const remove = async () => {
    if (!(await confirm({ title: 'Xoá mẻ này?', text: `${title}: nhật ký, bộ mẫu thử nhanh và nguồn nguyên liệu của mẻ cũng bị xoá, không lấy lại được.`, yes: 'Xoá mẻ', danger: true }))) return
    const form = new FormData()
    form.set('id', String(id))
    start(() => action(form))
  }
  return (
    <>
      <button type="button" className="ico-tool" aria-label={`Xoá mẻ ${title}`} aria-busy={busy} disabled={busy} onClick={remove}><IconFace icon="delete" text={busy ? 'Đang xoá…' : 'Xoá mẻ'} /></button>
      {dialog}
    </>
  )
}
