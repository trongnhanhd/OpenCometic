import { ImageResponse } from 'next/og'
import { BrandMark } from '@/lib/brand-icon'
import { HANDLE, type MemberPage } from '@/lib/member-page'
import OgBed from '@/lib/og-bed'
import { loadVietnameseFont } from '@/lib/og-font'
import { BRAND, ogPlants } from '@/lib/og-plants'
import { createPublicClient } from '@/lib/supabase/server'

export const alt = 'Trang của thành viên OpenCosmetic'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 3600

/** Ảnh xem trước khi dán địa chỉ @ten lên mạng xã hội. Đọc bằng quyền khách nên trang đã ẩn không lộ ra. */
export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const handle = (await params).handle.toLowerCase()
  let p: MemberPage | undefined
  try {
    if (HANDLE.test(handle)) p = ((await createPublicClient().rpc('member_page', { p_handle: handle })).data as MemberPage[] | null)?.[0]
  } catch {
    // thiếu cấu hình hoặc lỗi mạng: vẽ ảnh chung
  }
  const title = p ? p.shop ?? p.display_name : 'Công thức mỹ phẩm nguồn mở'
  const line = p?.headline ?? ''
  const footer = p ? `opencometic.com/@${p.handle}` : 'opencometic.com'
  const [font, bed] = await Promise.all([loadVietnameseFont(['OpenCosmetic', title, line, footer].join('')), ogPlants(['huong-duong', 'hoa-hong', 'cuc-la-ma'])])
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', background: BRAND.canh, color: BRAND.man, fontFamily: font ? 'Be Vietnam Pro' : undefined }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, color: BRAND.accent }}><BrandMark size={48} rounded />OpenCosmetic</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: 540 }}>
          <div style={{ display: 'flex', fontSize: title.length > 40 ? 50 : 64, lineHeight: 1.15, textWrap: 'balance' }}>{title}</div>
          {line && <div style={{ display: 'flex', fontSize: 32, lineHeight: 1.35, color: BRAND.muted }}>{line}</div>}
        </div>
        <div style={{ display: 'flex', fontSize: 30, color: BRAND.accent }}>{footer}</div>
        <OgBed plants={bed} />
      </div>
    ),
    { ...size, fonts: font ? [{ name: 'Be Vietnam Pro', data: font, weight: 700, style: 'normal' }] : undefined },
  )
}
