'use client'

import type { ChangeEvent } from 'react'

const MAX_SIDE = 1600
const MAX_BYTES = 3 * 1024 * 1024

/** Ô chọn một ảnh. Ảnh chụp bằng điện thoại thường quá 3 MB nên được thu nhỏ ngay trên máy trước khi gửi. */
export default function PhotoInput({ required }: { required?: boolean }) {
  async function shrink(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const file = input.files?.[0]
    input.setCustomValidity('')
    if (!file) return
    try {
      const image = await createImageBitmap(file)
      const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
      if (scale === 1 && file.size <= MAX_BYTES) return
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85))
      // Đã chọn ảnh khác trong lúc thu nhỏ
      if (!blob || input.files?.[0] !== file) return
      const files = new DataTransfer()
      files.items.add(new File([blob], 'anh.jpg', { type: 'image/jpeg' }))
      input.files = files.files
    } catch {
      // Trình duyệt không đọc được tệp: báo ngay, để người dùng không mất phần đã viết khi gửi
      input.setCustomValidity('Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP.')
      input.reportValidity()
    }
  }
  return <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required={required} onChange={shrink} />
}
