import { ImageResponse } from 'next/og'
import { BrandMark } from '@/lib/brand-icon'
import { cardVerdict } from '@/lib/label-card'
import { loadLabelShare } from '@/lib/label-share-load'
import { SKIN_TYPE, label } from '@/lib/labels'
import { loadVietnameseFont } from '@/lib/og-font'
import { BRAND } from '@/lib/og-plants'

export const alt = 'Tóm tắt kết quả phân tích thành phần mỹ phẩm'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 3600

/** Ảnh xem trước khi gửi liên kết kết quả qua Zalo, Facebook, Threads */
export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const c = await loadLabelShare((await params).code).catch(() => null)
  const title = c ? `Phân tích ${c.total} thành phần mỹ phẩm` : 'Phân tích thành phần mỹ phẩm'
  const score = c?.score == null ? '–' : String(c.score)
  const verdict = c ? cardVerdict(c) : 'Dán nhãn để xem kết quả'
  const skin = Object.entries(c?.skin ?? {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ name: label(SKIN_TYPE, k), n }))
  const [note, ask] = ['Điểm an toàn tham khảo', 'Dán nhãn của bạn tại opencometic.com']
  const font = await loadVietnameseFont(['OpenCosmetic', title, score, '/100', verdict, note, ask, ...skin.map((s) => s.name + s.n)].join(''))
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '52px 64px', background: BRAND.canh, color: BRAND.man, fontFamily: font ? 'Be Vietnam Pro' : undefined }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, color: BRAND.accent }}><BrandMark size={48} rounded />OpenCosmetic</div>
        <div style={{ display: 'flex', fontSize: 50, lineHeight: 1.15 }}>{title}</div>
        <div style={{ display: 'flex', gap: 28 }}>
          <div style={{ display: 'flex', flexDirection: 'column', width: 440, padding: '28px 32px', borderRadius: 28, background: '#FFFFFF' }}>
            <div style={{ display: 'flex', fontSize: 26, color: BRAND.muted }}>{note}</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, fontSize: 104, lineHeight: 1.1, color: BRAND.accent }}>{score}<span style={{ fontSize: 34, color: BRAND.muted, paddingBottom: 18 }}>/100</span></div>
            <div style={{ display: 'flex', fontSize: 30 }}>{verdict}</div>
          </div>
          <div style={{ display: 'flex', flex: 1, flexDirection: 'column', justifyContent: 'center', gap: 14 }}>
            {skin.map((s) => (
              <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 28 }}>
                <div style={{ display: 'flex', width: 190 }}>{s.name}</div>
                <div style={{ display: 'flex', flex: 1, height: 18, borderRadius: 9, background: BRAND.line }}><div style={{ display: 'flex', width: `${Math.max(4, s.n)}%`, height: 18, borderRadius: 9, background: BRAND.accent }} /></div>
                <div style={{ display: 'flex', width: 52, justifyContent: 'flex-end' }}>{s.n}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: BRAND.accent }}>{ask}</div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: 'Be Vietnam Pro', data: font, weight: 700, style: 'normal' }] : undefined },
  )
}
