import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/supabase/env'

/** Bot thu thập dữ liệu huấn luyện AI và bot cào SEO: không được vào trang nào, kể cả khi khoá máy tự động đang mở (khoá đóng thì proxy.ts cũng chặn). OAI-SearchBot và ChatGPT-User được vào như máy tìm kiếm. */
const NO_SCRAPE = [
  'GPTBot', 'CCBot', 'ClaudeBot', 'Claude-Web', 'anthropic-ai', 'Bytespider', 'PerplexityBot',
  'Google-Extended', 'Applebot-Extended', 'meta-externalagent', 'FacebookBot', 'Diffbot', 'Omgilibot', 'img2dataset', 'cohere-ai',
  'AI2Bot', 'YouBot', 'Timpibot', 'ImagesiftBot', 'Amazonbot', 'PetalBot', 'AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'DataForSeoBot',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Trang cá nhân, quản trị, đăng nhập và API không cần lập chỉ mục
        disallow: ['/admin', '/my', '/login', '/auth/', '/api/', '/exclusive/', '/recipes/new', '/recipes/dong-gop', '/community/new', '/*/edit', '/*/print',
          // Khay công thức nằm trong đường dẫn nên có vô số tổ hợp; nội dung đã có ở trang không có khay
          '/*?tray=', '/*&tray=',
          // Cùng một công cụ mở với hàng nghìn bộ tham số khác nhau
          '/ingredients/compare?', '/lab?',
          // Danh sách thảo luận lọc theo từng nguyên liệu, công thức: không lập chỉ mục, phần lớn là trang trống
          '/community?ingredient=', '/community?recipe=',
          // Nút mua: đếm lượt bấm rồi chuyển sang Shopee, Lazada
          '/mua?'],
        crawlDelay: 2,
      },
      { userAgent: NO_SCRAPE, disallow: '/' },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
