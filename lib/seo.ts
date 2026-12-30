import { doseRange, fnLabel, isBanned } from './ingredients.ts'
import { DIFFICULTY, SKIN, label } from './labels.ts'
import { regionName } from './legal.ts'
import { SITE_URL } from './supabase/env.ts'

/** Tên và lời giới thiệu trang trên Google, viết theo đúng chữ người dùng hay tìm */
export const SITE_TITLE = 'Phân tích thành phần và công thức mỹ phẩm tự làm'
export const SITE_DESCRIPTION = 'Dán bảng thành phần trên nhãn mỹ phẩm để biết chất nào cần chú ý, hợp da nào. Công thức tự làm ghi rõ tỷ lệ từng chất, kèm cảnh báo an toàn.'

/** Cắt gọn thành một dòng mô tả cho kết quả tìm kiếm, không cắt giữa chữ */
export function clip(text: string, max = 160) {
  const s = text.replace(/\s+/g, ' ').trim()
  if (s.length <= max) return s
  const cut = s.slice(0, max - 1)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max / 2)).replace(/[\s,;:.+–-]+$/, '')}…`
}

const SUFFIX = ' · OpenCosmetic'
const TITLE_MAX = 65

/**
 * Tiêu đề đầu tiên vừa độ dài; không cái nào vừa thì lấy cái cuối. Chỉ thêm tên trang khi còn chỗ:
 * Google đã hiện tên trang riêng ở trên, còn liều dùng hay loại da thì chỉ có trong tiêu đề.
 */
export function fitTitle(options: string[]) {
  const t = options.find((o) => o.length <= TITLE_MAX) ?? options[options.length - 1]
  return (t + SUFFIX).length <= TITLE_MAX ? t + SUFFIX : t
}

/** Ghép phần giới thiệu với các dữ kiện. Dữ kiện luôn giữ đủ, phần giới thiệu bị cắt gọn cho vừa 160 ký tự. */
function describe(intro: string, facts: string[], factsFirst = false) {
  const tail = facts.filter(Boolean).map((f) => `${f}.`).join(' ')
  const head = clip(intro, Math.max(160 - tail.length - 1, 40))
  const lead = !head || /[.…!?]$/.test(head) ? head : `${head}.`
  return clip((factsFirst ? [tail, lead] : [lead, tail]).filter(Boolean).join(' '), 175)
}

type Limit = { jurisdiction: string; product_type: string; max_pct: number; conditions: string | null }
type Ing = { name_vi: string; inci_name: string; functions: string[]; notes: string | null; typical_use_min: number | null; typical_use_max: number | null }

/** “Giới hạn ASEAN, EU 0,5%”: mức thấp nhất của từng khu vực, khu vực cùng mức gộp lại */
export function limitFact(limits: Limit[]) {
  const lowest = new Map<string, number>()
  for (const l of limits) lowest.set(l.jurisdiction, Math.min(lowest.get(l.jurisdiction) ?? Infinity, Number(l.max_pct)))
  const byPct = new Map<number, string[]>()
  for (const j of ['ASEAN', 'EU']) if (lowest.has(j)) byPct.set(lowest.get(j)!, [...(byPct.get(lowest.get(j)!) ?? []), j])
  if (!byPct.size) return ''
  const text = [...byPct].map(([pct, js]) => `${js.join(', ')} ${doseRange(pct, pct)}`).join('; ')
  // Có mức riêng theo loại sản phẩm thì nói rõ, để không ai hiểu một con số là đủ
  const conditional = limits.some((l) => byPct.size && ['ASEAN', 'EU'].includes(l.jurisdiction) && (l.conditions || l.product_type !== 'all'))
  return `Giới hạn ${text}${conditional ? ' (kèm điều kiện)' : ''}`
}

/** Tiêu đề (đã đủ tên trang, dùng với `title.absolute`) và mô tả của trang nguyên liệu: tên INCI, chức năng, liều thường dùng và giới hạn pháp lý, kể cả khi ghi chú trống */
export function ingredientMeta(i: Ing, lead?: string, limits: Limit[] = []) {
  const same = i.name_vi.toLowerCase().includes(i.inci_name.toLowerCase())
  const name = same ? i.name_vi : `${i.name_vi} (${i.inci_name})`
  if (isBanned(i)) {
    return { title: fitTitle([`${name}: không dùng trong mỹ phẩm tự làm`, `${name}: không tự pha`]), description: clip(`${name} không dùng được trong mỹ phẩm tự làm. ${i.notes ?? ''}`) }
  }
  const dose = doseRange(i.typical_use_min, i.typical_use_max)
  const fns = i.functions.slice(0, 2).map((f) => fnLabel(f).toLowerCase()).join(', ')
  return {
    title: fitTitle([dose ? `${name}: công dụng, liều dùng ${dose}` : '', `${name}: công dụng, liều dùng`, name].filter(Boolean)),
    description: describe(
      lead ?? i.notes ?? 'Xem cảnh báo an toàn và công thức đang dùng.',
      [[same ? '' : `INCI: ${i.inci_name}`, fns && `chức năng ${fns}`].filter(Boolean).join(', '), dose && `Liều thường dùng ${dose}`, limitFact(limits)]
        .map((f) => f.charAt(0).toUpperCase() + f.slice(1)),
      true,
    ),
  }
}

type Rec = { title_vi: string; description_vi: string | null; skin_types: string[]; difficulty: string; target_regions: string[] | null }

/** Tiêu đề (dùng với `title.absolute`) và mô tả của trang công thức: loại da, độ khó, khu vực đã kiểm tra quy định */
export function recipeMeta(r: Rec) {
  const has = r.title_vi.toLowerCase()
  // Chỉ đưa loại da cụ thể vào tiêu đề: “mọi loại da” và “da thường” không phải từ người ta tìm
  const skins = r.skin_types.filter((s) => !['all', 'normal', 'hair_all'].includes(s)).map((s) => label(SKIN, s).toLowerCase()).filter((s) => !has.includes(s))
  const regions = (r.target_regions ?? []).map(regionName).join(', ')
  return {
    title: fitTitle([
      ...[2, 1].filter((n) => skins.length >= n).map((n) => `${r.title_vi}: công thức cho ${skins.slice(0, n).join(', ')}`),
      `${r.title_vi}: công thức tự làm`, r.title_vi,
    ]),
    description: describe(r.description_vi ?? 'Công thức mỹ phẩm nguồn mở, có cảnh báo an toàn được kiểm duyệt.', [
      r.skin_types.length ? `Hợp ${(r.skin_types.includes('all') ? ['all'] : r.skin_types).map((s) => label(SKIN, s).toLowerCase()).join(', ')}` : '',
      `Độ khó: ${label(DIFFICULTY, r.difficulty).toLowerCase()}`,
      regions && `Đã kiểm tra quy định ${regions}`,
    ]),
  }
}

export type HowToStep = { name?: string; text: string }

/**
 * Các bước làm theo schema.org/HowTo. Chỉ đưa vào những bước người xem đọc được ngay trên trang:
 * Google không cho đánh dấu nội dung ẩn, và tỷ lệ cùng cách làm chi tiết của công thức chỉ dành cho thành viên.
 */
export const howToLd = (h: { name: string; description?: string | null; path: string; minutes?: number | null; supplies: { name: string; amount?: string }[]; tools: string[]; steps: HowToStep[] }) => ({
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: h.name,
  description: h.description || undefined,
  inLanguage: 'vi',
  url: `${SITE_URL}${h.path}`,
  totalTime: h.minutes ? `PT${h.minutes}M` : undefined,
  supply: h.supplies.map((s) => ({ '@type': 'HowToSupply', name: s.name, requiredQuantity: s.amount })),
  tool: h.tools.map((name) => ({ '@type': 'HowToTool', name })),
  step: h.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text, url: `${SITE_URL}${h.path}#buoc-${i + 1}` })),
})

/** Đường dẫn phân cấp của trang, để Google hiện dạng “Nguyên liệu › Retinol” thay cho địa chỉ */
export const breadcrumbLd = (items: [name: string, path: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}` })),
})

const PUBLISHER = { '@type': 'Organization', name: 'OpenCosmetic', url: `${SITE_URL}/`, logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon` } }
/** Google cần ngày kèm múi giờ; bài đăng theo ngày ở Việt Nam */
const atMorning = (day: string) => `${day}T08:00:00+07:00`

/** Người phụ trách chuyên môn của blog: hiện ở đầu mỗi bài, ở trang Giới thiệu và trong dữ liệu cho Google */
export const BLOG_EDITOR = { name: 'Nguyễn Trọng Nhàn', role: 'R&D hoá mỹ phẩm' }

/** Bài blog theo schema.org/BlogPosting. Tác giả là nhóm biên tập; người phụ trách chuyên môn là editor, không ghi là đã duyệt từng bài. */
export const articleLd = (a: { title: string; description: string; path: string; published: string; updated?: string; section: string; words: number }) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: a.title,
  description: a.description,
  image: [`${SITE_URL}${a.path}/opengraph-image`],
  datePublished: atMorning(a.published),
  dateModified: atMorning(a.updated ?? a.published),
  author: { '@type': 'Organization', name: 'Nhóm biên tập OpenCosmetic', url: `${SITE_URL}/about#blog` },
  editor: { '@type': 'Person', name: BLOG_EDITOR.name, jobTitle: BLOG_EDITOR.role, url: `${SITE_URL}/about#blog` },
  publisher: PUBLISHER,
  mainEntityOfPage: `${SITE_URL}${a.path}`,
  articleSection: a.section,
  wordCount: a.words,
  inLanguage: 'vi',
})

export const blogLd = (posts: { title: string; path: string; published: string; updated?: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'Blog',
  name: 'Blog OpenCosmetic',
  url: `${SITE_URL}/blog`,
  inLanguage: 'vi',
  publisher: PUBLISHER,
  blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE_URL}${p.path}`, datePublished: atMorning(p.published), dateModified: atMorning(p.updated ?? p.published) })),
})

type Member = { id: string | null; name?: string | null; role?: string | null }
export type ForumLdPost = {
  id: number; title: string; body: string; description: string; category: string; categoryLabel: string
  created: string; updated: string; author: Member
  review?: { of: 'Organization' | 'Product'; name: string; rating: number }
}
export type ForumLdReply = { id: number; body: string; created: string; author: Member }

const isTeam = (m: Member) => m.role === 'admin' || m.role === 'moderator'
/** Tác giả kèm trang hồ sơ công khai: Google cần `url` để biết ai là ai */
const person = (m: Member) => ({ '@type': 'Person', name: m.name || 'Thành viên OpenCosmetic', ...(m.id && { url: `${SITE_URL}/u/${m.id}` }) })

/**
 * Bài ở trang Cộng đồng. Google chỉ nhận DiscussionForumPosting cho nội dung do người dùng viết, nên bài mà mọi lời
 * đều do ban quản trị viết thì khai là Article; có thành viên đăng hoặc trả lời thì tự chuyển sang thảo luận.
 * Thảo luận và từng trả lời ghi đủ chữ như trên trang. `replies` chỉ gồm trả lời đang hiện, đúng thứ tự trên trang.
 */
export function forumLd(p: ForumLdPost, replies: ForumLdReply[]) {
  const url = `${SITE_URL}/community/${p.id}`
  const base = {
    '@context': 'https://schema.org',
    headline: p.title,
    description: p.description,
    datePublished: p.created,
    dateModified: p.updated,
    author: person(p.author),
    mainEntityOfPage: url,
    inLanguage: 'vi',
  }
  if (p.review) {
    return {
      ...base,
      '@type': 'Review',
      publisher: PUBLISHER,
      reviewBody: p.body,
      itemReviewed: { '@type': p.review.of, name: p.review.name },
      reviewRating: { '@type': 'Rating', ratingValue: p.review.rating, bestRating: 5, worstRating: 1 },
    }
  }
  if (isTeam(p.author) && replies.every((r) => isTeam(r.author))) {
    return { ...base, '@type': 'Article', image: [`${SITE_URL}/opengraph-image`], publisher: PUBLISHER, articleSection: p.categoryLabel }
  }
  return {
    ...base,
    '@type': 'DiscussionForumPosting',
    url,
    text: p.body,
    isPartOf: { '@type': 'CreativeWork', name: p.categoryLabel, url: `${SITE_URL}/community?c=${p.category}` },
    commentCount: replies.length,
    ...(replies.length > 0 && {
      comment: replies.map((r) => ({ '@type': 'Comment', url: `${url}#tra-loi-${r.id}`, text: r.body, datePublished: r.created, author: person(r.author) })),
    }),
  }
}

/** Khoá học miễn phí học trên mạng: tên, nơi dạy và danh sách bài theo thứ tự */
export const courseLd = (c: { name: string; description: string; path: string; lessons: { name: string; path: string }[] }) => ({
  '@context': 'https://schema.org',
  '@type': 'Course',
  name: c.name,
  description: c.description,
  url: `${SITE_URL}${c.path}`,
  inLanguage: 'vi',
  isAccessibleForFree: true,
  provider: PUBLISHER,
  offers: { '@type': 'Offer', category: 'Free', price: 0, priceCurrency: 'VND' },
  hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online' },
  hasPart: c.lessons.map((l, i) => ({ '@type': 'LearningResource', position: i + 1, name: l.name, url: `${SITE_URL}${l.path}` })),
})
