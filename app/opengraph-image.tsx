import { ImageResponse } from 'next/og'
import { BrandMark } from '@/lib/brand-icon'
import OgBed from '@/lib/og-bed'
import { loadVietnameseFont } from '@/lib/og-font'
import { BRAND, ogPlants } from '@/lib/og-plants'

export const alt = 'OpenCosmetic: công thức mỹ phẩm mở'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 86400

const TITLE = 'Phân tích thành phần, tự pha mỹ phẩm'
const LEAD = 'Biết chất nào cần chú ý, hợp da nào'

/** Ảnh chia sẻ chung cho mọi trang chưa có ảnh riêng */
export default async function Image() {
  const [font, bed] = await Promise.all([loadVietnameseFont(`OpenCosmetic${TITLE}${LEAD}`), ogPlants(['oai-huong', 'hoa-sen', 'cuc-kim-tien'])])
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 36,
          padding: '64px 72px', background: BRAND.canh, color: BRAND.man,
          fontFamily: font ? 'Be Vietnam Pro' : undefined,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, fontSize: 48, color: BRAND.accent }}>
          <BrandMark size={96} rounded />
          OpenCosmetic
        </div>
        <div style={{ display: 'flex', fontSize: 68, lineHeight: 1.15, width: 530, textWrap: 'balance' }}>{TITLE}</div>
        <div style={{ display: 'flex', fontSize: 34, lineHeight: 1.4, width: 500, color: BRAND.muted }}>{LEAD}</div>
        <OgBed plants={bed} />
      </div>
    ),
    { ...size, fonts: font ? [{ name: 'Be Vietnam Pro', data: font, weight: 700, style: 'normal' }] : undefined },
  )
}
