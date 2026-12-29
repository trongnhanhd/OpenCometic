/**
 * Điểm bằng chứng: nguyên liệu nào có nghiên cứu cho công dụng nào, chấm theo loại nghiên cứu chứ không theo lời quảng cáo.
 * Số liệu ở lib/evidence-data.ts. Không gọi mạng nên kiểm thử chạy thẳng bằng Node (scripts/check-evidence.mts).
 *
 * Đây là thang của riêng OpenCosmetic, không phải điểm của tổ chức y tế nào, và nói về độ chắc của bằng chứng, không phải độ mạnh của tác dụng.
 */
import { CLAIMS, STUDIES } from './evidence-data.ts'
import { foldName } from './ingredient-names.ts'

export type Benefit = 'aging' | 'acne' | 'dark_spots' | 'hydration' | 'barrier' | 'soothing' | 'oil_control' | 'texture' | 'dandruff' | 'hair_loss'
/** review: tổng quan hệ thống, phân tích gộp · rct: thử nghiệm ngẫu nhiên có đối chứng · controlled: có đối chứng, không rõ ngẫu nhiên · open: thử trên người, không đối chứng · lab: tế bào, mô, động vật */
export type StudyKind = 'review' | 'rct' | 'controlled' | 'open' | 'lab'
export type Study = { title: string; year: number; kind: StudyKind; /** số người tham gia */ n?: number; journal?: string; doi?: string }
/** yes: thấy tác dụng · mixed: chưa rõ hoặc trái chiều · no: không hơn giả dược */
export type Effect = 'yes' | 'mixed' | 'no'
export type Ref = { /** mã PubMed */ pmid: string; effect: Effect; /** thử chung với hoạt chất khác nên không tách được phần của riêng chất này */ combo?: boolean; /** kết quả, viết lại bằng lời của mình */ found: string }
export type Claim = { ing: string; benefit: Benefit; /** nồng độ đã thử */ dose?: string; note?: string; refs: Ref[] }

type BenefitInfo = { name: string; /** cách gọi khác, đã bỏ dấu */ words: string[]; /** chức năng thư viện gần nghĩa: tìm theo chức năng ấy thì xếp theo điểm này */ fns: string[]; /** từ khoá để tra PubMed */ en: string }
export const BENEFITS: Record<Benefit, BenefitInfo> = {
  aging: { name: 'Chống lão hoá', en: 'wrinkles OR photoaging', fns: [], words: ['chong lao hoa', 'lao hoa', 'chong nhan', 'giam nhan', 'nep nhan', 'giam nep nhan', 'tre hoa', 'san chac', 'anti aging', 'antiaging', 'anti wrinkle'] },
  acne: { name: 'Giảm mụn', en: 'acne', fns: [], words: ['giam mun', 'tri mun', 'mun', 'ngua mun', 'mun viem', 'mun an', 'da mun', 'mun dau den', 'acne', 'anti acne'] },
  dark_spots: { name: 'Mờ thâm, nám', en: 'hyperpigmentation OR melasma', fns: ['brightening'], words: ['mo tham nam', 'mo tham', 'tri tham', 'giam tham', 'tham', 'nam', 'tri nam', 'mo nam', 'tan nhang', 'dom nau', 'tham mun', 'sang da', 'lam sang', 'deu mau da', 'melasma'] },
  hydration: { name: 'Dưỡng ẩm', en: 'skin hydration OR xerosis', fns: ['humectant'], words: ['da kho', 'kho da'] },
  barrier: { name: 'Phục hồi hàng rào da', en: 'skin barrier', fns: ['skin_protecting'], words: ['phuc hoi da', 'phuc hoi', 'hang rao da', 'phuc hoi hang rao da', 'da yeu', 'skin barrier'] },
  soothing: { name: 'Làm dịu, giảm đỏ', en: 'erythema OR irritation', fns: ['soothing'], words: ['giam do', 'da do', 'da nhay cam', 'kich ung', 'giam kich ung', 'diu da'] },
  oil_control: { name: 'Kiềm dầu', en: 'sebum', fns: [], words: ['kiem dau', 'giam dau', 'giam nhon', 'da dau', 'giam ba nhon', 'dau nhon', 'oil control'] },
  texture: { name: 'Làm mịn da sần', en: 'exfoliation OR keratosis', fns: ['exfoliant'], words: ['lam min da san', 'lam min', 'min da', 'da san', 'day sung', 'viem nang long'] },
  dandruff: { name: 'Giảm gàu', en: 'dandruff', fns: ['antidandruff'], words: ['tri gau', 'gau', 'ngua da dau'] },
  hair_loss: { name: 'Hỗ trợ tóc thưa', en: 'alopecia', fns: [], words: ['ho tro toc thua', 'toc thua', 'rung toc', 'giam rung toc', 'moc toc', 'kich thich moc toc', 'hair loss'] },
}
export const isBenefit = (s: string | undefined): s is Benefit => !!s && Object.hasOwn(BENEFITS, s)

export const KIND: Record<StudyKind, { name: string; points: number }> = {
  review: { name: 'Tổng quan hệ thống', points: 70 },
  rct: { name: 'Thử trên người, ngẫu nhiên có đối chứng', points: 65 },
  controlled: { name: 'Thử trên người, có đối chứng', points: 55 },
  open: { name: 'Thử trên người, không đối chứng', points: 35 },
  lab: { name: 'Phòng thí nghiệm, chưa thử trên người', points: 20 },
}
const EFFECT = { yes: 1, mixed: 0.6, no: 0 } as const
/** Thử chung với chất khác thì chỉ tính một phần */
const COMBO = 0.65
/** Mỗi nghiên cứu trên người khác cùng thấy tác dụng */
const MORE = 9
const MORE_MAX = 18
/** Từ ngần này người thì cộng BIG_POINTS */
const BIG = 100
const BIG_POINTS = 6
const AGAINST = 12
const CAP = 95
/** Có tổng quan hệ thống còn nghi ngờ thì không lên được mức mạnh, dù nhiều thử nghiệm lẻ khen */
const DOUBTED_CAP = 79

const weight = (r: Ref) => KIND[STUDIES[r.pmid].kind].points * EFFECT[r.effect] * (r.combo ? COMBO : 1)

/** Điểm 0–95: nghiên cứu tốt nhất làm gốc, cộng cho nghiên cứu cùng hướng và mẫu lớn, trừ khi có nghiên cứu không thấy tác dụng */
export function scoreClaim(c: Pick<Claim, 'refs'>): number {
  const sorted = [...c.refs].sort((a, b) => weight(b) - weight(a))
  const [best, ...rest] = sorted
  if (!best || weight(best) === 0) return 0
  const human = (r: Ref) => STUDIES[r.pmid].kind !== 'lab'
  const more = Math.min(MORE_MAX, rest.filter(human).reduce((s, r) => s + MORE * EFFECT[r.effect] * (r.combo ? COMBO : 1), 0))
  const big = c.refs.some((r) => human(r) && r.effect === 'yes' && !r.combo && (STUDIES[r.pmid].n ?? 0) >= BIG) ? BIG_POINTS : 0
  const against = AGAINST * c.refs.filter((r) => r.effect === 'no').length
  const cap = c.refs.some((r) => STUDIES[r.pmid].kind === 'review' && r.effect !== 'yes') ? DOUBTED_CAP : CAP
  return Math.max(0, Math.min(cap, Math.round(weight(best) + more + big - against)))
}

export type Level = { min: number; name: string; tone: 'high' | 'good' | 'mid' | 'low' }
export const LEVELS: Level[] = [
  { min: 80, name: 'Bằng chứng mạnh', tone: 'high' },
  { min: 60, name: 'Bằng chứng khá', tone: 'good' },
  { min: 35, name: 'Bằng chứng hạn chế', tone: 'mid' },
  { min: 1, name: 'Mới sơ bộ', tone: 'low' },
  { min: 0, name: 'Chưa thấy tác dụng', tone: 'low' },
]
export const levelOf = (score: number) => LEVELS.find((l) => score >= l.min)!

export type Scored = Claim & { score: number }
const SCORED: Scored[] = CLAIMS.map((c) => ({ ...c, score: scoreClaim(c) })).sort((a, b) => b.score - a.score)
const BY_ING = new Map<string, Scored[]>()
for (const c of SCORED) BY_ING.set(c.ing, [...(BY_ING.get(c.ing) ?? []), c])

/** Công dụng đã đối chiếu nghiên cứu của một nguyên liệu, điểm cao trước; gồm cả công dụng nghiên cứu không thấy tác dụng */
export const claimsOf = (id: string): Scored[] => BY_ING.get(id) ?? []
/** Thẻ công dụng: chỉ những công dụng có nghiên cứu ủng hộ */
export const tagsOf = (id: string): Scored[] => claimsOf(id).filter((c) => c.score > 0)
/** Mã nguyên liệu → điểm, cho một công dụng */
export const scoresFor = (b: Benefit) => new Map(SCORED.filter((c) => c.benefit === b && c.score > 0).map((c) => [c.ing, c.score]))
export const benefitOfFn = (fn: string | null) => (Object.keys(BENEFITS) as Benefit[]).find((b) => fn && BENEFITS[b].fns.includes(fn)) ?? null

const PHRASES = new Map((Object.keys(BENEFITS) as Benefit[]).flatMap((b) => [foldName(BENEFITS[b].name), ...BENEFITS[b].words].map((w) => [w, b] as const)))
const BEFORE = /^(?:(?:cac|nhung|chat|hoat chat|thanh phan|nguyen lieu|cong dung|co tac dung|giup|ho tro|cho) )+/
/** Từ khoá là một công dụng? Không phân biệt hoa thường và dấu. `partial`: nhận cả khi mới gõ dở và chỉ hợp một công dụng */
export function benefitOfQuery(q: string, partial = false): Benefit | null {
  const full = foldName(q)
  const bare = full.replace(BEFORE, '')
  for (const t of [full, bare, bare.replace(/ (?:cho )?da$/, '')]) {
    const b = PHRASES.get(t)
    if (b) return b
  }
  if (!partial || bare.length < 5) return null
  const hits = new Set([...PHRASES].filter(([p]) => p.startsWith(bare)).map(([, b]) => b))
  return hits.size === 1 ? [...hits][0] : null
}

export const studyUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`
/** Trang tìm của PubMed cho nguyên liệu này, kèm công dụng nếu có */
export const pubmedSearch = (inci: string, b?: Benefit) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(`"${inci}" AND (${b ? BENEFITS[b].en : 'topical OR cosmetic OR skin'})`)}`
