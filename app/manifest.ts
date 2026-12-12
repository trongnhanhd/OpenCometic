import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Open Cosmetic – Công thức mỹ phẩm nguồn mở',
    short_name: 'OpenCosmetic',
    description: 'Công thức mỹ phẩm tự làm có cảnh báo an toàn được kiểm duyệt.',
    lang: 'vi',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#F6FBF5',
    theme_color: '#006B4E',
    icons: [
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
    ],
    shortcuts: [
      { name: 'Nguyên liệu', url: '/ingredients' },
      { name: 'Nhật ký mẻ', url: '/my/batches' },
      { name: 'Tủ nguyên liệu', url: '/my/pantry' },
    ],
  }
}
