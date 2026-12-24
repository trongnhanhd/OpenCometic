import { doseRange, fnLabel, isBanned } from './ingredients.ts'
import { DIFFICULTY, SKIN, label } from './labels.ts'
import { regionName } from './legal.ts'
import { SITE_URL } from './supabase/env.ts'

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
function fitTitle(options: string[]) {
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
export const howToLd = (h: { name: string; description?: string | null; path: string; minutes?: number | null; supplies: string[]; tools: string[]; steps: HowToStep[] }) => ({
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: h.name,
  description: h.description || undefined,
  inLanguage: 'vi',
  url: `${SITE_URL}${h.path}`,
  totalTime: h.minutes ? `PT${h.minutes}M` : undefined,
  supply: h.supplies.map((name) => ({ '@type': 'HowToSupply', name })),
  tool: h.tools.map((name) => ({ '@type': 'HowToTool', name })),
  step: h.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text, url: `${SITE_URL}${h.path}#buoc-${i + 1}` })),
})

type Outline = {
  phases: { name_vi: string; items: { ingredient: { name_vi: string } }[] }[]
  equipment: { name_vi: string }[]; contains_water: boolean; ph_min: number | null; ph_max: number | null
}

/** Quy trình tóm tắt của bản xem trước: thứ tự các pha và nguyên liệu từng pha, không có tỷ lệ, nhiệt độ hay cách làm */
export function outlineSteps(r: Outline): HowToStep[] {
  const phases = r.phases.filter((p) => p.items.length)
  if (!phases.length) return []
  const ph = [r.ph_min, r.ph_max].filter((n) => n != null).map((n) => Number(n).toLocaleString('vi-VN'))
  return [
    { name: 'Chuẩn bị', text: 'Sát khuẩn dụng cụ và bao bì, cân đủ nguyên liệu theo cỡ mẻ.' },
    ...phases.map((p) => ({ name: p.name_vi, text: `Dùng ${[...new Set(p.items.map((i) => i.ingredient.name_vi))].join(', ')}.` })),
    ...(r.contains_water && ph.length ? [{ name: 'Đo pH', text: `Mục tiêu pH ${[...new Set(ph)].join('–')}.` }] : []),
  ]
}

/** Đường dẫn phân cấp của trang, để Google hiện dạng “Nguyên liệu › Retinol” thay cho địa chỉ */
export const breadcrumbLd = (items: [name: string, path: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}` })),
})
