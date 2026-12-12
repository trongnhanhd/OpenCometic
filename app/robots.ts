import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/supabase/env'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Trang cá nhân, quản trị, đăng nhập và API không cần lập chỉ mục
      disallow: ['/admin', '/my', '/login', '/auth/', '/api/', '/exclusive/', '/recipes/new', '/community/new', '/*/edit', '/*/print'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
