/** Nguồn nguyên liệu riêng (bảng my_ingredient_sources). */

export const SOURCE_KIND: Record<string, string> = {
  bought: 'Mua từ nhà cung cấp',
  homemade_extract: 'Tự chiết xuất',
  infused_oil: 'Dầu ngâm',
  hydrosol: 'Nước cất thảo mộc',
  grown: 'Tự trồng',
  foraged: 'Tự thu hái',
  other: 'Khác',
}

export const SOURCE_STAGE: Record<string, string> = {
  researching: 'Đang tìm hiểu',
  testing: 'Đang thử',
  in_use: 'Đang dùng',
  dropped: 'Đã bỏ',
}

/** Khung ghi chú tìm hiểu gợi ý cho nguồn mới, để thành viên biết cần kiểm chứng gì. */
export const RESEARCH_PROMPTS = [
  'Tên INCI tương đương và bộ phận dùng (lá, hạt, rễ…)',
  'Dung môi và tỷ lệ (ví dụ 1 phần thảo mộc : 5 phần dầu)',
  'Hoạt chất chính, tài liệu nói gì về hiệu quả và độ an toàn',
  'Rủi ro: dị ứng, nhạy sáng, nhiễm vi sinh, ôi dầu',
  'Cách bảo quản và hạn dùng đã quan sát được',
]

export type MySource = {
  id: number
  name: string
  ingredient_id: string | null
  kind: string
  stage: string
  origin_note: string | null
  method: string | null
  research: string | null
  links: string[]
  cost_vnd: number | null
  yield_g: number | null
  shelf_life_days: number | null
  made_on: string | null
  updated_at: string
}

export const SOURCE_SELECT = 'id, name, ingredient_id, kind, stage, origin_note, method, research, links, cost_vnd, yield_g, shelf_life_days, made_on, updated_at'

/** Giá vốn mỗi 100 g khi biết chi phí và sản lượng. */
export function costPer100g(s: Pick<MySource, 'cost_vnd' | 'yield_g'>): number | null {
  if (s.cost_vnd == null || !s.yield_g) return null
  return Math.round((Number(s.cost_vnd) / Number(s.yield_g)) * 100)
}

/** Hạn dùng tính từ ngày làm và số ngày dùng được; null nếu thiếu một trong hai. */
export function sourceExpiry(s: Pick<MySource, 'made_on' | 'shelf_life_days'>): string | null {
  if (!s.made_on || !s.shelf_life_days) return null
  const d = new Date(`${s.made_on}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + Number(s.shelf_life_days))
  return d.toISOString().slice(0, 10)
}

/** Mẻ đã dùng một nguồn (hoặc hàng mua đối chứng) và kết quả theo dõi gom từ nhật ký tuần. */
export type MakeRef = { id: number; made_on: string; recipe: { title_vi: string } | null }
export type MakeVerdict = { weeks: number; bad: string[] }
export type SourceUsage = {
  uses: { source_id: number; make: MakeRef }[]
  bought: { ingredient_id: string; supplier: { name: string } | null; make: MakeRef }[]
  verdict: Map<number, MakeVerdict>
}

const BAD: [keyof Chk, string][] = [['mold', 'mốc'], ['separated', 'tách lớp'], ['smell_changed', 'đổi mùi'], ['color_changed', 'đổi màu']]
type Chk = { make_id: number; week: number; separated: boolean; smell_changed: boolean; color_changed: boolean; mold: boolean }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any }

export async function loadSourceUsage(supabase: Db, sourceIds: number[], ingredientIds: string[]): Promise<SourceUsage> {
  const empty = { data: [] }
  const [{ data: useData }, { data: boughtData }] = await Promise.all([
    sourceIds.length
      ? supabase.from('make_ingredient_sources').select('source_id, make:recipe_makes(id, made_on, recipe:recipes(title_vi))').in('source_id', sourceIds)
      : empty,
    ingredientIds.length
      ? supabase.from('make_ingredient_sources').select('ingredient_id, supplier:suppliers(name), make:recipe_makes(id, made_on, recipe:recipes(title_vi))')
          .in('ingredient_id', ingredientIds).not('supplier_id', 'is', null)
      : empty,
  ])
  const uses = ((useData ?? []) as SourceUsage['uses']).filter((u) => u.make)
  const bought = ((boughtData ?? []) as SourceUsage['bought']).filter((b) => b.make)
  const makeIds = [...new Set([...uses.map((u) => u.make.id), ...bought.map((b) => b.make.id)])]
  const { data: chkData } = makeIds.length
    ? await supabase.from('make_checks').select('make_id, week, separated, smell_changed, color_changed, mold').in('make_id', makeIds)
    : empty
  const verdict = new Map<number, MakeVerdict>()
  for (const c of (chkData ?? []) as Chk[]) {
    const v = verdict.get(c.make_id) ?? { weeks: 0, bad: [] }
    v.weeks = Math.max(v.weeks, c.week)
    for (const [k, t] of BAD) if (c[k] && !v.bad.includes(t)) v.bad.push(t)
    verdict.set(c.make_id, v)
  }
  return { uses, bought, verdict }
}

export const verdictText = (v: MakeVerdict | undefined) =>
  !v ? 'chưa ghi theo dõi' : v.bad.length ? `${v.bad.join(', ')} (đến tuần ${v.weeks})` : `ổn đến tuần ${v.weeks}`

const vnDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })

/** Bản nháp bài cộng đồng chia sẻ kết quả tìm hiểu một nguồn; người dùng sửa trước khi đăng. Không kèm giá vốn hay nơi lấy cụ thể. */
export function sourcePostDraft(s: MySource, ingName: string | null, u: SourceUsage) {
  const mine = u.uses.filter((x) => x.source_id === s.id).map((x) => x.make)
  const ctrl = s.ingredient_id ? u.bought.filter((b) => b.ingredient_id === s.ingredient_id) : []
  const line = (m: MakeRef) => `- ${m.recipe?.title_vi ?? 'Mẻ'} (${vnDay(m.made_on)}): ${verdictText(u.verdict.get(m.id))}`
  const body = [
    `Mình ${(SOURCE_STAGE[s.stage] ?? '').toLowerCase()} nguồn "${s.name}" (${(SOURCE_KIND[s.kind] ?? s.kind).toLowerCase()})${ingName ? `, dùng thay ${ingName}` : ''}.`,
    s.method ? `\nCách làm:\n${s.method}` : '',
    s.research ? `\nGhi chú tìm hiểu:\n${s.research}` : '',
    mine.length ? `\nKết quả các mẻ dùng nguồn này:\n${mine.map(line).join('\n')}` : '',
    ctrl.length ? `\nĐối chứng, mẻ dùng hàng mua:\n${ctrl.map((b) => line(b.make)).join('\n')}` : '',
    s.links.length ? `\nTài liệu:\n${s.links.map((l) => `- ${l}`).join('\n')}` : '',
    '\nMọi người đã thử cách này chưa? Có gì cần lưu ý thêm không?',
  ].filter(Boolean).join('\n')
  return { title: `Kết quả thử nguồn tự làm: ${s.name}`.slice(0, 200), body: body.slice(0, 20000) }
}
