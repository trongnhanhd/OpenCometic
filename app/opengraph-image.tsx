import { ImageResponse } from 'next/og'
import { BrandMark } from '@/lib/brand-icon'
import { loadVietnameseFont } from '@/lib/og-font'

export const alt = 'OpenCosmetic: công thức mỹ phẩm mở'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 86400

const TITLE = 'Công thức mỹ phẩm tự làm'
const LEAD = 'Hiểu từng thành phần, có cảnh báo an toàn'

/** Ảnh chia sẻ chung cho mọi trang chưa có ảnh riêng */
export default async function Image() {
  const font = await loadVietnameseFont(`OpenCosmetic${TITLE}${LEAD}`)
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 36,
          padding: '64px 72px', background: 'linear-gradient(135deg, #F6FBF5 0%, #D9E6DD 100%)', color: '#171D1A',
          fontFamily: font ? 'Be Vietnam Pro' : undefined,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, fontSize: 48, color: '#006B4E' }}>
          <BrandMark size={96} rounded />
          OpenCosmetic
        </div>
        <div style={{ display: 'flex', fontSize: 76, lineHeight: 1.15 }}>{TITLE}</div>
        <div style={{ display: 'flex', fontSize: 34, color: '#3E4943' }}>{LEAD}</div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: 'Be Vietnam Pro', data: font, weight: 700, style: 'normal' }] : undefined },
  )
}
