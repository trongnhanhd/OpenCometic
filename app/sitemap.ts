import type { MetadataRoute } from 'next'
import { createPublicClient } from '@/lib/supabase/server'
import { SITE_URL, SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'

// Dựng lại mỗi giờ; đọc bằng quyền khách nên chỉ có nội dung công khai
export const revalidate = 3600

const STATIC_PAGES: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '/', priority: 1, freq: 'daily' },
  { path: '/ingredients', priority: 0.8, freq: 'weekly' },
  { path: '/suppliers', priority: 0.6, freq: 'weekly' },
  { path: '/community', priority: 0.8, freq: 'daily' },
  { path: '/guide', priority: 0.7, freq: 'monthly' },
  { path: '/top', priority: 0.6, freq: 'daily' },
  { path: '/terms', priority: 0.3, freq: 'yearly' },
  { path: '/developers', priority: 0.4, freq: 'monthly' },
  { path: '/transparency', priority: 0.3, freq: 'daily' },
  { path: '/governance', priority: 0.3, freq: 'daily' },
  { path: '/en', priority: 0.5, freq: 'weekly' },
  { path: '/nang-cap', priority: 0.6, freq: 'weekly' },
  { path: '/exclusive', priority: 0.5, freq: 'monthly' },
  { path: '/legal', priority: 0.6, freq: 'monthly' },
  { path: '/skin-research', priority: 0.5, freq: 'monthly' },
  { path: '/lab', priority: 0.6, freq: 'monthly' },
  { path: '/skin-match', priority: 0.6, freq: 'monthly' },
  { path: '/equipment', priority: 0.6, freq: 'monthly' },
  { path: '/about', priority: 0.4, freq: 'monthly' },
  { path: '/privacy', priority: 0.2, freq: 'yearly' },
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map((p) => ({ url: `${SITE_URL}${p.path}`, changeFrequency: p.freq, priority: p.priority }))
  // Chưa cấu hình Supabase (vd. lần build đầu): chỉ trả các trang tĩnh
  if (!SUPABASE_URL || !SUPABASE_KEY) return pages

  const supabase = createPublicClient()
  const [{ data: recipes }, { data: ingredients }, { data: posts }] = await Promise.all([
    supabase.from('recipes').select('slug, updated_at, visibility').eq('status', 'published').in('visibility', ['public', 'premium']).limit(5000),
    supabase.from('ingredients').select('id').eq('status', 'approved').limit(5000),
    supabase.from('forum_posts').select('id, last_activity_at').eq('status', 'visible').order('last_activity_at', { ascending: false }).limit(5000),
  ])
  for (const r of (recipes ?? []) as { slug: string; updated_at: string; visibility: string }[]) {
    pages.push({ url: `${SITE_URL}/recipes/${r.slug}`, lastModified: r.updated_at, changeFrequency: 'weekly', priority: 0.9 })
    if (r.visibility === 'public') {
      pages.push({ url: `${SITE_URL}/en/recipes/${r.slug}`, lastModified: r.updated_at, changeFrequency: 'weekly', priority: 0.5 })
    }
  }
  for (const i of (ingredients ?? []) as { id: string }[]) {
    pages.push({ url: `${SITE_URL}/ingredients/${i.id}`, changeFrequency: 'monthly', priority: 0.6 })
  }
  for (const p of (posts ?? []) as { id: number; last_activity_at: string }[]) {
    pages.push({ url: `${SITE_URL}/community/${p.id}`, lastModified: p.last_activity_at, changeFrequency: 'weekly', priority: 0.5 })
  }
  return pages
}
