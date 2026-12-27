/**
 * Tầng tổng quan của báo cáo thành phần: điểm an toàn tham khảo, chất cần chú ý, độ hợp với 5 loại da.
 * Hàm thuần, không gọi mạng. Điểm loại da dùng chung cách tính với phòng pha chế (lib/lab.ts).
 */
import type { AnalysisResult } from './analyze.ts'
import type { SkinScore } from './skin.ts'

export type FlagKind = 'banned' | 'limit' | 'caution' | 'allergen' | 'scent' | 'group'
export type Flag = { kind: FlagKind; level: 'red' | 'yellow'; title: string; names: string[]; text: string }
export type Safety = {
  /** null: nhận ra quá ít tên nên không chấm */
  score: number | null
  verdict: string
  reasons: { label: string; names: string[]; pts: number }[]
  /** % số tên trên nhãn nhận ra được */
  known: number
}

/** Tên tiếng Việt của mã dị ứng trong thư viện. Mã không có ở đây là tên chất thơm (linalool, limonene…). */
const GROUP_VI: Record<string, string> = {
  tree_nut: 'hạt cây', peanut: 'đậu phộng', soy: 'đậu nành', gluten: 'gluten', wheat: 'lúa mì', milk: 'sữa', egg: 'trứng', fish: 'cá', sesame: 'mè',
  lupin: 'đậu lupin', lanolin: 'lanolin', propolis: 'keo ong', bee_venom: 'nọc ong', asteraceae: 'họ cúc',
}
const uniq = (xs: string[]) => [...new Set(xs)]
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')

export function labelFlags(r: AnalysisResult, regionName: string): Flag[] {
  const out: Flag[] = []
  for (const h of r.hazards) out.push({ kind: h.level === 'fail' ? 'banned' : 'caution', level: h.level === 'fail' ? 'red' : 'yellow', title: h.title, names: h.names, text: h.text })

  const over = r.items.filter((i) => i.limits.some((l) => l.status === 'exceeds'))
  if (over.length) out.push({ kind: 'limit', level: 'red', title: `Vượt mức tối đa tại ${regionName}`, names: over.map((i) => i.ing.name_vi), text: 'Tỷ lệ ghi trong bảng cao hơn mức cho phép.' })
  const barred = r.catalog.filter((c) => c.eu.some((x) => x.status === 'not_allowed' || (x.status === 'exceeds' && x.rule.basis === 'as_is')))
  if (barred.length) out.push({ kind: 'limit', level: 'red', title: 'Không đạt quy định của EU cho loại sản phẩm này', names: barred.map((c) => c.entry.inci_name), text: 'Theo các Phụ lục III, V và VI của EU.' })

  // Chất thơm gây dị ứng ghi đích danh trên nhãn, khác với hương liệu và tinh dầu chỉ có thể chứa chúng
  const named = uniq([
    ...r.items.filter((i) => i.ing.allergens.some((a) => !(a in GROUP_VI) && key(a) === key(i.ing.inci_name))).map((i) => i.ing.inci_name),
    ...r.catalog.filter((c) => c.allergenLabel).map((c) => c.entry.inci_name),
  ])
  if (named.length) out.push({ kind: 'allergen', level: 'yellow', title: 'Chất thơm dễ gây dị ứng', names: named, text: 'EU bắt ghi đích danh các chất này trên nhãn. Người từng dị ứng nên tránh.' })
  const scented = uniq([
    ...r.items.filter((i) => !named.includes(i.ing.inci_name) && (i.ing.functions.includes('fragrance') || i.ing.allergens.includes('fragrance'))).map((i) => i.ing.name_vi),
    ...r.catalog.filter((c) => !c.allergenLabel && c.entry.functions.includes('perfuming') && c.entry.functions.length === 1).map((c) => c.entry.inci_name),
  ])
  if (scented.length) out.push({ kind: 'scent', level: 'yellow', title: 'Hương liệu, tinh dầu hoặc chiết xuất có hương', names: scented, text: 'Có thể chứa chất gây dị ứng không ghi tên. Da nhạy cảm nên thử trước trên vùng da nhỏ.' })
  const groups = new Map<string, string[]>()
  for (const i of r.items) for (const a of i.ing.allergens) if (a in GROUP_VI) groups.set(a, [...(groups.get(a) ?? []), i.ing.name_vi])
  if (groups.size)
    out.push({ kind: 'group', level: 'yellow', title: `Có nguồn gốc từ ${[...groups.keys()].map((a) => GROUP_VI[a]).join(', ')}`, names: uniq([...groups.values()].flat()), text: 'Chỉ cần tránh nếu bạn dị ứng với nhóm này.' })
  return out.sort((a, b) => Number(a.level !== 'red') - Number(b.level !== 'red'))
}

/** Điểm bị trừ cho mỗi mục, và mức trừ tối đa của cả nhóm */
const COST: Record<FlagKind, { each: number; max: number; label: string }> = {
  banned: { each: 70, max: 90, label: 'Chất cấm hoặc phối hợp bị cấm' },
  limit: { each: 25, max: 50, label: 'Không đạt giới hạn nồng độ' },
  caution: { each: 8, max: 24, label: 'Chất cần xem lại điều kiện dùng' },
  allergen: { each: 4, max: 16, label: 'Chất thơm dễ gây dị ứng' },
  scent: { each: 5, max: 5, label: 'Có hương liệu hoặc tinh dầu' },
  group: { each: 2, max: 2, label: 'Có nhóm gây dị ứng thường gặp' },
}
export const NO_PRESERVATIVE_COST = 10
/** Nhận ra ít hơn mức này thì không chấm, vì phần chưa biết có thể đổi hẳn kết luận */
export const MIN_KNOWN = 60

/** Câu nhận xét đi kèm điểm, dùng chung cho báo cáo và bản tóm tắt được chia sẻ */
export const safetyVerdict = (score: number | null, banned: boolean) =>
  score === null ? 'Chưa đủ dữ liệu để chấm' : banned ? 'Có chất bị cấm' : score >= 85 ? 'Ít điểm cần lưu ý' : score >= 65 ? 'Có vài điểm cần lưu ý' : 'Nhiều điểm cần lưu ý'

export function safetyScore(r: AnalysisResult, flags: Flag[]): Safety {
  const seen = r.items.length + r.catalog.length
  const all = seen + r.unknown.length
  const known = all ? Math.floor((seen / all) * 100) : 0
  const reasons: Safety['reasons'] = []
  for (const kind of Object.keys(COST) as FlagKind[]) {
    const hits = flags.filter((f) => f.kind === kind)
    if (!hits.length) continue
    // Nhóm chất thơm tính theo từng chất, các nhóm khác tính theo từng cảnh báo
    const n = kind === 'allergen' ? hits.flatMap((f) => f.names).length : hits.length
    reasons.push({ label: COST[kind].label, names: uniq(hits.flatMap((f) => f.names)), pts: -Math.min(COST[kind].max, n * COST[kind].each) })
  }
  const preserved = r.items.some((i) => i.ing.functions.includes('preservative')) || r.catalog.some((c) => c.entry.functions.includes('preservative'))
  if (r.hasWater && !preserved && !r.unknown.length) reasons.push({ label: 'Có nước nhưng không thấy chất bảo quản', names: [], pts: -NO_PRESERVATIVE_COST })
  const red = flags.some((f) => f.level === 'red')
  const score = known < MIN_KNOWN && !red ? null : Math.max(0, 100 + reasons.reduce((s, x) => s + x.pts, 0))
  const verdict = safetyVerdict(score, flags.some((f) => f.kind === 'banned'))
  return { score, verdict, reasons, known }
}

export type LabelReport = { flags: Flag[]; safety: Safety; skin: SkinScore[] }

export type CompareRow = { key: string; name: string; nameVi: string | null; pct: number | null; stated: boolean }
export type PairRow = { key: string; name: string; nameVi: string | null; a: Side | null; b: Side | null }
type Side = { pos: number; pct: number | null; stated: boolean }

/** Ghép hai bảng thành phần: chất chung trước, rồi chất chỉ có ở A, chỉ có ở B; trong mỗi nhóm giữ thứ tự trên nhãn. */
export function pairRows(a: CompareRow[], b: CompareRow[]): { common: PairRow[]; onlyA: PairRow[]; onlyB: PairRow[] } {
  const first = (rows: CompareRow[]) => {
    const m = new Map<string, Side>()
    rows.forEach((r, i) => { if (!m.has(r.key)) m.set(r.key, { pos: i + 1, pct: r.pct, stated: r.stated }) })
    return m
  }
  const [ma, mb] = [first(a), first(b)]
  const rows = [...new Map([...b, ...a].map((r) => [r.key, r])).values()]
  const pair = rows.map((r) => ({ key: r.key, name: r.name, nameVi: r.nameVi, a: ma.get(r.key) ?? null, b: mb.get(r.key) ?? null }))
  const by = (s: 'a' | 'b') => (x: PairRow, y: PairRow) => x[s]!.pos - y[s]!.pos
  return {
    common: pair.filter((x) => x.a && x.b).sort(by('a')),
    onlyA: pair.filter((x) => x.a && !x.b).sort(by('a')),
    onlyB: pair.filter((x) => !x.a && x.b).sort(by('b')),
  }
}
