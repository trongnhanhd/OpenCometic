import { ImageResponse } from 'next/og'
import { createPublicClient } from '@/lib/supabase/server'
import { CATEGORY, DIFFICULTY, PRODUCT_TYPE, label } from '@/lib/labels'
import { loadVietnameseFont } from '@/lib/og-font'

export const alt = 'Công thức trên OpenCosmetic'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 3600

/** Ảnh xem trước khi chia sẻ: tên, loại, độ khó, điểm đánh giá. Chỉ đọc bằng quyền khách nên không lộ nháp hay công thức độc quyền. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  let title = 'Công thức mỹ phẩm nguồn mở'
  let chips: string[] = []
  let rating = ''
  let premium = false
  try {
    const supabase = createPublicClient()
    const { data: r } = await supabase
      .from('recipes')
      .select('id, title_vi, category, difficulty, product_type, visibility')
      .eq('slug', slug)
      .eq('status', 'published')
      .in('visibility', ['public', 'premium'])
      .maybeSingle()
    if (r) {
      title = r.title_vi
      premium = r.visibility === 'premium'
      chips = [label(CATEGORY, r.category), `Độ khó: ${label(DIFFICULTY, r.difficulty)}`, label(PRODUCT_TYPE, r.product_type)]
      const { data: st } = await supabase.from('recipe_stats').select('avg_stars, rating_count, make_count').eq('recipe_id', r.id).maybeSingle()
      if (st?.rating_count) rating = `Điểm ${Number(st.avg_stars).toFixed(1).replace('.', ',')} / 5 · ${st.rating_count} đánh giá`
      if (st?.make_count) rating += `${rating ? ' · ' : ''}${st.make_count} lần làm thử`
    }
  } catch {
    // thiếu cấu hình hoặc lỗi mạng: vẽ ảnh chung
  }
  const footer = premium ? 'Công thức premium · OpenCosmetic' : 'Giấy phép CC BY-SA 4.0 · Có cảnh báo an toàn được kiểm duyệt'
  const text = ['OpenCosmetic', title, ...chips, rating, footer].join('')
  const font = await loadVietnameseFont(text)

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          padding: '64px 72px', background: 'linear-gradient(135deg, #f3f8f1 0%, #e3efe0 100%)', color: '#1f3a2b',
          fontFamily: font ? 'Be Vietnam Pro' : undefined,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 34, color: '#3f7a52' }}>
          <div style={{ display: 'flex', width: 34, height: 34, borderRadius: '0 50% 0 50%', background: '#3f7a52' }} />
          OpenCosmetic
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ display: 'flex', fontSize: title.length > 60 ? 54 : 68, lineHeight: 1.15 }}>{title}</div>
          {chips.length > 0 && (
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {chips.map((c) => (
                <div key={c} style={{ display: 'flex', fontSize: 28, padding: '8px 22px', borderRadius: 999, background: '#ffffff', border: '2px solid #b9d6bf' }}>{c}</div>
              ))}
            </div>
          )}
          {rating && <div style={{ display: 'flex', fontSize: 30, color: '#8a5a00' }}>{rating}</div>}
        </div>
        <div style={{ display: 'flex', fontSize: 26, color: '#4d6b58' }}>{footer}</div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: 'Be Vietnam Pro', data: font, weight: 700, style: 'normal' }] : undefined },
  )
}
