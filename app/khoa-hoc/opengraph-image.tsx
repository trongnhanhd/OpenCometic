import { ImageResponse } from 'next/og'
import { BrandMark } from '@/lib/brand-icon'
import { LESSONS } from '@/lib/course'
import OgBed from '@/lib/og-bed'
import { loadVietnameseFont } from '@/lib/og-font'
import { BRAND, ogPlants } from '@/lib/og-plants'

export const alt = 'Khoá học miễn phí trên OpenCosmetic'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 86400

const TITLE = 'Đọc nhãn và tự pha mỹ phẩm'
const LABEL = 'OpenCosmetic · Khoá học miễn phí'
const LEAD = `${LESSONS.length} bài ngắn, làm ngay trên trang`

/** Ảnh chia sẻ của trang khoá học và mọi bài học */
export default async function Image() {
  const [font, bed] = await Promise.all([loadVietnameseFont(`${LABEL}${TITLE}${LEAD}`), ogPlants(['lua', 'cuc-kim-tien', 'oai-huong'])])
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', background: BRAND.canh, color: BRAND.man, fontFamily: font ? 'Be Vietnam Pro' : undefined }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, color: BRAND.accent }}><BrandMark size={48} rounded />{LABEL}</div>
        <div style={{ display: 'flex', width: 560, fontSize: 64, lineHeight: 1.15, textWrap: 'balance' }}>{TITLE}</div>
        <div style={{ display: 'flex', width: 560, fontSize: 32, color: BRAND.muted }}>{LEAD}</div>
        <OgBed plants={bed} />
      </div>
    ),
    { ...size, fonts: font ? [{ name: 'Be Vietnam Pro', data: font, weight: 700, style: 'normal' }] : undefined },
  )
}
