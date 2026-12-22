'use client'

/** Ô chọn tệp: chọn xong là tải lên luôn, khỏi bấm thêm nút */
export default function FileInput({ label }: { label: string }) {
  return (
    <input
      type="file" name="file" accept="application/pdf,image/jpeg,image/png" required aria-label={label}
      onChange={(e) => { if (e.target.files?.length) e.target.form?.requestSubmit() }}
    />
  )
}
