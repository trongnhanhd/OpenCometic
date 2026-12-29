// Chữ tiếng Anh cho khung trang (menu, đầu trang, chân trang) khi đang xem các trang /en. Khoá trùng với lib/features.ts.
import type { Menu, MenuItem } from './features.ts'

export const isEnPath = (path: string) => path === '/en' || path.startsWith('/en/')

export const GROUP_EN: Record<string, string> = { recipes: 'Formulas', ingredients: 'Ingredients', make: 'Make', community: 'Community' }

export const ITEM_EN: Record<string, [label: string, desc: string]> = {
  library: ['Find a formula', 'Open formulas in English, by category'],
  pro: ['Pro formulas', 'Concept formulas for the Vietnamese climate, by product type'],
  templates: ['Formula templates', 'Ready-made frames by product type: % per phase, pH, method'],
  ingredients: ['Look up ingredients', 'Functions, usage levels, skin properties, comparison'],
  decode: ['Analyse a product label', 'Paste an ingredient list: estimate percentages, find banned substances'],
  skin_match: ['Match my skin', 'Rank ingredients for your skin type'],
  buy: ['Buy and swap', 'Where to buy, kits, sharing with members, shopping list'],
  lab: ['Formulation lab', 'Try percentages, see skin fit, pH and warnings'],
  new: ['Create a formula', 'Choose ingredients, work out the cost and build a kit'],
  course: ['Free course', '12 lessons, from reading labels to your first two batches'],
  guide: ['Start here', 'For beginners: safety, hygiene, preservation, pH'],
  equipment: ['Equipment and techniques', 'Tools, mixing techniques, order of phases'],
  blog: ['Blog', 'Trending actives, how to use them, knowledge for spas'],
  forum: ['Forum', 'Questions, answers and shared experience'],
}

/** Nhóm menu bằng tiếng Anh. Thư viện công thức có bản tiếng Anh nên dẫn tới /en; các mục khác mở trang tiếng Việt. */
export const menuEn = (g: Menu): Menu => ({
  ...g,
  label: GROUP_EN[g.key] ?? g.label,
  items: g.items.map((i): MenuItem => {
    const [label, desc] = i.href === '/shopping'
      ? ['Shopping list', 'Combine ingredients from several formulas, minus what you have']
      : ITEM_EN[i.key] ?? [i.label, i.desc]
    return { ...i, label, desc, href: i.key === 'library' ? '/en' : i.href }
  }),
})
