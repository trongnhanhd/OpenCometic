import { BrandMark } from '@/lib/brand-icon'
import { ImageResponse } from 'next/og'
import { createPublicClient } from '@/lib/supabase/server'
import { CATEGORY, DIFFICULTY, PRODUCT_TYPE, label } from '@/lib/labels'
import OgBed from '@/lib/og-bed'
import { loadVietnameseFont } from '@/lib/og-font'
import { BRAND, catBg, ogPlants } from '@/lib/og-plants'
import { recipePlants } from '@/lib/plants'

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
  let bg: string = BRAND.canh
  let plants = ['hoa-sen', 'nu-sen']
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
      bg = catBg(r.category)
      chips = [label(CATEGORY, r.category), `Độ khó: ${label(DIFFICULTY, r.difficulty)}`, label(PRODUCT_TYPE, r.product_type)]
      // Công thức Pro giữ kín thành phần nên ảnh chỉ có nụ sen
      if (premium) plants = ['nu-sen', 'nu-sen']
      else {
        const { data: items } = await supabase.from('recipe_items').select('ingredient:ingredients(inci_name)').eq('recipe_id', r.id)
        const inci = ((items ?? []) as unknown as { ingredient: { inci_name: string } | null }[]).flatMap((i) => (i.ingredient ? [i.ingredient.inci_name] : []))
        plants = recipePlants(inci)
      }
      const { data: st } = await supabase.from('recipe_stats').select('avg_stars, rating_count, make_count').eq('recipe_id', r.id).maybeSingle()
      if (st?.rating_count) rating = `Điểm ${Number(st.avg_stars).toFixed(1).replace('.', ',')} / 5 · ${st.rating_count} đánh giá`
      if (st?.make_count) rating += `${rating ? ' · ' : ''}${st.make_count} lần làm thử`
    }
  } catch {
    // thiếu cấu hình hoặc lỗi mạng: vẽ ảnh chung
  }
  const footer = premium ? 'Công thức Pro · OpenCosmetic' : 'Giấy phép CC BY-SA 4.0 · Có cảnh báo an toàn được kiểm duyệt'
  const text = ['OpenCosmetic', title, ...chips, rating, footer].join('')
  const [font, bed] = await Promise.all([loadVietnameseFont(text), ogPlants(plants)])

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          padding: '64px 72px', background: bg, color: BRAND.man,
          fontFamily: font ? 'Be Vietnam Pro' : undefined,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, color: BRAND.accent }}>
          <BrandMark size={48} rounded />
          OpenCosmetic
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28, width: plants.length > 2 ? 560 : 660 }}>
          <div style={{ display: 'flex', fontSize: title.length > 60 ? 46 : 60, lineHeight: 1.15, textWrap: 'balance' }}>{title}</div>
          {chips.length > 0 && (
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {chips.map((c) => (
                <div key={c} style={{ display: 'flex', fontSize: 28, padding: '8px 22px', borderRadius: 999, background: '#ffffff' }}>{c}</div>
              ))}
            </div>
          )}
          {rating && <div style={{ display: 'flex', fontSize: 30, color: '#7A5200' }}>{rating}</div>}
        </div>
        <div style={{ display: 'flex', fontSize: 26, lineHeight: 1.4, width: 540, color: BRAND.muted }}>{footer}</div>
        <OgBed plants={bed} />
      </div>
    ),
    { ...size, fonts: font ? [{ name: 'Be Vietnam Pro', data: font, weight: 700, style: 'normal' }] : undefined },
  )
}
