/** Các bài blog, mới nhất hoặc quan trọng nhất đứng trước: bài đầu danh sách là bài nổi bật ở trang /blog. Kiểm thử: scripts/check-blog.mts */
import { HOAT_CHAT_2026 } from './post-hoat-chat-2026.ts'
import { HOC_LAM } from './post-hoc-lam.ts'
import { TONER_NIACINAMIDE } from './post-niacinamide.ts'
import { SPA } from './post-spa.ts'
import { PDRN } from './post-pdrn.ts'
import { SERUM_VITAMIN_C } from './post-vitamin-c.ts'
import { THAM_NAM } from './post-tham-nam.ts'
import { HANG_RAO_DA } from './post-hang-rao-da.ts'
import { BAN_HANDMADE } from './post-ban-handmade.ts'
import { NGUYEN_LIEU_MOI } from './post-nguyen-lieu-moi.ts'
import { EXOSOME } from './post-exosome.ts'
import { SPICULE } from './post-spicule.ts'
import { THAY_RETINOL } from './post-thay-retinol.ts'
import { NAD } from './post-nad.ts'
import { PGA } from './post-pga.ts'
import { LEN_MEN } from './post-len-men.ts'
import { SERUM_PEPTIDE } from './post-peptide.ts'
import { CHAT_CAM } from './post-chat-cam.ts'
import { TOP_MUN } from './post-top-mun.ts'
import { TOP_SANG_DA } from './post-top-sang-da.ts'
import { TOP_CAP_AM } from './post-top-cap-am.ts'
import { TOP_LAO_HOA } from './post-top-lao-hoa.ts'
import { TOP_LAM_DIU } from './post-top-lam-diu.ts'
import { TOP_TAY_DA_CHET } from './post-top-tay-da-chet.ts'
import { TOP_DA_DAU } from './post-top-da-dau.ts'
import { TOP_TOC } from './post-top-toc.ts'
import { parse } from './markup.ts'
import type { Post } from './types.ts'

export { GROUPS, type Group, type Post } from './types.ts'

export const POSTS: Post[] = [
  HOAT_CHAT_2026, HOC_LAM, TONER_NIACINAMIDE, SPA,
  TOP_MUN, TOP_SANG_DA, TOP_CAP_AM, TOP_LAO_HOA, TOP_LAM_DIU, TOP_TAY_DA_CHET, TOP_DA_DAU, TOP_TOC,
  NGUYEN_LIEU_MOI, EXOSOME, SPICULE, THAY_RETINOL, NAD, PDRN,
  SERUM_VITAMIN_C, SERUM_PEPTIDE, PGA, LEN_MEN,
  THAM_NAM, HANG_RAO_DA, CHAT_CAM, BAN_HANDMADE,
]

export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug)
export const postHref = (p: Post) => `/blog/${p.slug}`
export const postDate = (p: Post) => p.updated ?? p.published

/** Bài có thẻ hoặc liên kết tới nguyên liệu, công thức này. Bài nhắc ít mục hơn thì nói kỹ hơn về từng mục nên đứng trước. */
function about(kind: 'ingredients' | 'recipes', id: string) {
  return POSTS.flatMap((p) => {
    const ids = new Set([...parse(p.body).flatMap((b) => (b.kind === kind ? b.ids : b.kind === 'top' && kind === 'ingredients' ? b.rows.map((r) => r.id) : [])), ...[...p.body.matchAll(/\]\(\/(ingredients|recipes)\/([^/)?#]+)/g)].flatMap((m) => (m[1] === kind ? [m[2]] : []))])
    return ids.has(id) ? [{ p, n: ids.size }] : []
  }).sort((a, b) => a.n - b.n).map((x) => x.p)
}
export const postsAboutIngredient = (id: string) => about('ingredients', id).slice(0, 3)
export const postsAboutRecipe = (slug: string) => about('recipes', slug).slice(0, 3)
