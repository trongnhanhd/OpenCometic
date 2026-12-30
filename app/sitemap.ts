import type { MetadataRoute } from 'next'
import { createPublicClient } from '@/lib/supabase/server'
import { OPEN_TEMPLATES } from '@/lib/template-list'
import { GENTLE_PATH, OPEN_GENTLE } from '@/lib/gentle-list'
import { POSTS, postDate, postHref } from '@/lib/blog'
import { LESSONS, lessonHref } from '@/lib/course'
import { CORE_FUNCTION } from '@/lib/ingredients'
import { BENEFITS } from '@/lib/evidence'
import { inSitemap } from '@/lib/ingredient-articles'
import { readAll } from '@/lib/read-all'
import { SITE_URL, SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'

// Dựng lại mỗi giờ; đọc bằng quyền khách nên chỉ có nội dung công khai
export const revalidate = 3600

const STATIC_PAGES: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/', priority: 1, freq: 'daily' },
  { path: '/ingredients', priority: 0.8, freq: 'weekly' },
  { path: '/community', priority: 0.8, freq: 'daily' },
  { path: '/mau-cong-thuc', priority: 0.7, freq: 'monthly' },
  { path: '/mau-cong-thuc/ban-diu', priority: 0.7, freq: 'monthly' },
  { path: '/dat-cong-thuc-mien-phi', priority: 0.8, freq: 'monthly' },
  { path: '/dat-lam-chung', priority: 0.5, freq: 'daily' },
  { path: '/khoa-hoc', priority: 0.9, freq: 'monthly' },
  { path: '/guide', priority: 0.7, freq: 'monthly' },
  { path: '/blog', priority: 0.8, freq: 'weekly' },
  { path: '/terms', priority: 0.3, freq: 'yearly' },
  { path: '/transparency', priority: 0.3, freq: 'daily' },
  { path: '/governance', priority: 0.3, freq: 'daily' },
  { path: '/en', priority: 0.5, freq: 'weekly' },
  { path: '/nang-cap', priority: 0.6, freq: 'weekly' },
  { path: '/nang-cap/cua-hang-mau', priority: 0.4, freq: 'monthly' },
  { path: '/giai-ma-nhan', priority: 0.7, freq: 'monthly' },
  { path: '/legal', priority: 0.6, freq: 'monthly' },
  { path: '/skin-research', priority: 0.5, freq: 'monthly' },
  { path: '/dau-nen', priority: 0.6, freq: 'monthly' },
  { path: '/lam-dac', priority: 0.6, freq: 'monthly' },
  { path: '/chat-tay-rua', priority: 0.6, freq: 'monthly' },
  { path: '/nhu-hoa', priority: 0.6, freq: 'monthly' },
  { path: '/tinh-dau', priority: 0.6, freq: 'monthly' },
  { path: '/chong-oxy-hoa', priority: 0.6, freq: 'monthly' },
  { path: '/giu-am', priority: 0.6, freq: 'monthly' },
  { path: '/chinh-ph', priority: 0.6, freq: 'monthly' },
  { path: '/sap-va-bo', priority: 0.6, freq: 'monthly' },
  { path: '/nhom-nguyen-lieu', priority: 0.7, freq: 'monthly' },
  { path: '/lab', priority: 0.6, freq: 'monthly' },
  { path: '/skin-match', priority: 0.6, freq: 'monthly' },
  { path: '/equipment', priority: 0.6, freq: 'monthly' },
  { path: '/about', priority: 0.4, freq: 'monthly' },
  { path: '/privacy', priority: 0.2, freq: 'yearly' },
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map((p) => ({ url: `${SITE_URL}${p.path}`, changeFrequency: p.freq, priority: p.priority }))
  for (const t of OPEN_TEMPLATES) pages.push({ url: `${SITE_URL}/mau-cong-thuc/${t.slug}`, changeFrequency: 'monthly', priority: 0.6 })
  for (const g of OPEN_GENTLE) pages.push({ url: `${SITE_URL}${GENTLE_PATH}/${g.slug}`, changeFrequency: 'monthly', priority: 0.6 })
  for (const l of LESSONS) pages.push({ url: `${SITE_URL}${lessonHref(l.slug)}`, changeFrequency: 'monthly', priority: 0.8 })
  for (const p of POSTS) pages.push({ url: `${SITE_URL}${postHref(p)}`, lastModified: postDate(p), changeFrequency: 'monthly', priority: 0.8 })
  for (const f of Object.keys(CORE_FUNCTION)) pages.push({ url: `${SITE_URL}/ingredients?fn=${f}`, changeFrequency: 'weekly', priority: 0.6 })
  for (const b of Object.keys(BENEFITS)) pages.push({ url: `${SITE_URL}/ingredients?cd=${b}`, changeFrequency: 'weekly', priority: 0.6 })
  // Chưa cấu hình Supabase (vd. lần build đầu): chỉ trả các trang tĩnh
  if (!SUPABASE_URL || !SUPABASE_KEY) return pages

  const supabase = createPublicClient()
  const [recipes, ingredients, limits, posts] = await Promise.all([
    readAll<{ slug: string; updated_at: string; visibility: string }>((a, b) =>
      supabase.from('recipes').select('slug, updated_at, visibility').eq('status', 'published').in('visibility', ['public', 'premium']).order('id').range(a, b)),
    readAll<{ id: string; updated_at: string | null }>((a, b) => supabase.from('ingredients').select('id, updated_at').eq('status', 'approved').order('id').range(a, b)),
    readAll<{ ingredient_id: string }>((a, b) => supabase.from('regulatory_limits').select('ingredient_id').order('id').range(a, b)),
    readAll<{ id: number; last_activity_at: string }>((a, b) =>
      supabase.from('forum_posts').select('id, last_activity_at').eq('status', 'visible').order('id').range(a, b)),
  ])
  // Báo lỗi thay vì trả sitemap thiếu: Next giữ bản cũ và thử lại, không lưu đệm bản thiếu một giờ
  const failed = [recipes, ingredients, limits, posts].find((r) => r.error)
  if (failed) throw new Error(`Không đọc được dữ liệu sitemap: ${JSON.stringify(failed.error)}`)

  for (const r of recipes.data) {
    const vi = `${SITE_URL}/recipes/${r.slug}`, en = `${SITE_URL}/en/recipes/${r.slug}`
    // Bản Việt và bản Anh trỏ qua lại nhau, để Google đưa đúng bản theo ngôn ngữ người tìm
    const alternates = r.visibility === 'public' ? { languages: { vi, en } } : undefined
    pages.push({ url: vi, lastModified: r.updated_at, changeFrequency: 'weekly', priority: 0.9, alternates })
    if (alternates) pages.push({ url: en, lastModified: r.updated_at, changeFrequency: 'weekly', priority: 0.5, alternates })
  }
  // Chỉ gửi nguyên liệu có nội dung riêng, để Google đọc những trang đó trước; trang còn lại vẫn mở được từ thư viện.
  // Nguyên liệu chưa sửa từ khi có cột updated_at thì không ghi ngày: ngày sai làm Google bỏ qua ngày của cả sitemap
  const limited = new Set(limits.data.map((l) => l.ingredient_id))
  for (const i of ingredients.data.filter((x) => inSitemap(x.id, limited))) {
    pages.push({ url: `${SITE_URL}/ingredients/${i.id}`, lastModified: i.updated_at ?? undefined, changeFrequency: 'monthly', priority: 0.6 })
  }
  for (const p of posts.data) {
    pages.push({ url: `${SITE_URL}/community/${p.id}`, lastModified: p.last_activity_at, changeFrequency: 'weekly', priority: 0.5 })
  }
  return pages
}
