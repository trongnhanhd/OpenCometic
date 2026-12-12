/** Tải phông Be Vietnam Pro (đủ dấu tiếng Việt) cho ảnh xem trước; chỉ lấy các ký tự cần vẽ. Lỗi mạng thì trả null để dùng phông mặc định. */
export async function loadVietnameseFont(text: string, weight = 700): Promise<ArrayBuffer | null> {
  try {
    const chars = [...new Set(text)].join('')
    const css = await fetch(`https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@${weight}&text=${encodeURIComponent(chars)}`, {
      next: { revalidate: 86400 },
    }).then((r) => (r.ok ? r.text() : ''))
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1]
    if (!src) return null
    const res = await fetch(src, { next: { revalidate: 86400 } })
    return res.ok ? await res.arrayBuffer() : null
  } catch {
    return null
  }
}
