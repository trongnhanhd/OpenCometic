import { ImageResponse } from 'next/og'
import { GROUPS, postBySlug } from '@/lib/blog'
import { postArts } from '@/lib/blog/load'
import { BrandMark } from '@/lib/brand-icon'
import OgBed from '@/lib/og-bed'
import { loadVietnameseFont } from '@/lib/og-font'
import { BRAND, catBg, ogPlants } from '@/lib/og-plants'

export const alt = 'Bài viết trên OpenCosmetic'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 86400

/** Ảnh chia sẻ của bài, cũng là ảnh Google dùng ở mục Khám phá */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const p = postBySlug((await params).slug)
  const title = p?.seo ?? 'Blog tự làm mỹ phẩm'
  const label = p ? GROUPS[p.group] : 'OpenCosmetic'
  const art = p ? (await postArts([p]))[p.slug] : undefined
  const plants = art?.plants.length ? art.plants : ['hoa-sen', 'nu-sen']
  const [font, bed] = await Promise.all([loadVietnameseFont(`OpenCosmetic · Blog${title}${label}`), ogPlants(plants)])
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          padding: '64px 72px', background: catBg(art?.cat), color: BRAND.man, fontFamily: font ? 'Be Vietnam Pro' : undefined,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, color: BRAND.accent }}>
          <BrandMark size={48} rounded />
          OpenCosmetic · Blog
        </div>
        <div style={{ display: 'flex', width: 690, fontSize: 58, lineHeight: 1.2, textWrap: 'balance' }}>{title}</div>
        <div style={{ display: 'flex', fontSize: 30, color: BRAND.muted }}>{label}</div>
        <OgBed plants={bed} />
      </div>
    ),
    { ...size, fonts: font ? [{ name: 'Be Vietnam Pro', data: font, weight: 700, style: 'normal' }] : undefined },
  )
}
