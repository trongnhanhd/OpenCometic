import type { MetadataRoute } from 'next'
import { SITE_TITLE } from '@/lib/seo'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `OpenCosmetic – ${SITE_TITLE}`,
    short_name: 'OpenCosmetic',
    description: 'Công thức mỹ phẩm tự làm có cảnh báo an toàn được kiểm duyệt.',
    lang: 'vi',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#FDF4F7',
    theme_color: '#B31E66',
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
