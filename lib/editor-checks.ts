/**
 * Năm tiêu chí hiện ở thẻ Tóm tắt của trình soạn, tính lại sau mỗi lần gõ, và gợi ý chất nền theo loại công thức.
 * Hàm thuần; kiểm thử ở scripts/check-editor.mts.
 */
import { breaksRule, skinFit, type Avoid, type DesignIng } from './design.ts'
import type { Act } from './journey.ts'
import { round3 } from './editor.ts'
import { WATER } from './qs.ts'

const vn = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 3 })

export type Todo = { text: string; /** nên sửa, không bắt buộc */ soft?: boolean; act: Act }
export type Criterion = {
  key: 'total' | 'dose' | 'heat' | 'protect' | 'info'
  /** wait: chưa có nguyên liệu nên chưa kiểm được */
  state: 'ok' | 'warn' | 'fail' | 'wait'
  text: string
  todo: Todo[]
}
export type ChecksInput = {
  items: number
  /** số dòng chưa có tỷ lệ */
  noPct: number
  total: number
  hasFiller: boolean
  /** chất cấm hoặc phối hợp vượt giới hạn cộng dồn */
  hazards: number
  /** tên nguyên liệu vượt quy định của khu vực đã chọn */
  legal: string[]
  dosed: { ing: Pick<DesignIng, 'id' | 'name' | 'max'>; pct: number }[]
  heat: string[]
  /** vai trò còn thiếu, từ missingRoles */
  missing: { fn: string; why: string }[]
  water: boolean
  oil: boolean
  title: string
  steps: number
  regions: number
  hasPh: boolean
  badClaims: number
  /** số nguyên liệu trái yêu cầu đã chọn (thuần chay, không hương liệu…) */
  broken: number
}

const show = (at: string): Act => ({ do: 'show', at })
const row = (key: Criterion['key'], ok: string, not: string, todo: Todo[]): Criterion => ({
  key, todo, state: !todo.length ? 'ok' : todo.every((t) => t.soft) ? 'warn' : 'fail', text: todo.length ? not : ok,
})
/** Kể tên tối đa hai nguyên liệu, còn lại đếm số */
const list = (names: string[]) => (names.length > 2 ? `${names.slice(0, 2).join(', ')} và ${names.length - 2} chất khác` : names.join(' và '))

export function editorChecks(e: ChecksInput): Criterion[] {
  const wait = (key: Criterion['key'], text: string): Criterion => ({ key, state: 'wait', text, todo: [] })
  const total: Todo[] = []
  const gap = round3(100 - e.total)
  if (e.noPct) total.push({ text: `${e.noPct} nguyên liệu chưa có tỷ lệ`, act: show('ed-formula') })
  if (gap > 0) total.push({ text: e.hasFiller ? `Bù ${vn(gap)}% còn thiếu` : `Còn thiếu ${vn(gap)}%`, act: e.hasFiller ? { do: 'fillRest' } : show('ed-formula') })
  if (gap < 0) total.push({ text: `Đang thừa ${vn(-gap)}%`, act: show('ed-formula') })

  // Chất đã vượt quy định thì không nhắc thêm lần nữa ở mức thường dùng
  const high = e.dosed.filter((d) => d.ing.id !== WATER && d.ing.max !== null && d.pct > d.ing.max * 1.001 && !e.legal.includes(d.ing.name))
  const dose: Todo[] = []
  if (e.hazards) dose.push({ text: `${e.hazards} chất cấm hoặc vượt giới hạn`, act: show('ed-hazards') })
  if (e.legal.length) dose.push({ text: `Vượt quy định: ${list(e.legal)}`, act: show('ed-formula') })
  if (high.length) dose.push({ text: `Cao hơn mức thường dùng: ${list(high.map((d) => (d.ing.max ? `${d.ing.name} (tối đa ${vn(d.ing.max)}%)` : d.ing.name)))}`, soft: true, act: show('ed-formula') })

  const lacks = (fn: string) => e.missing.find((m) => m.fn === fn)
  const keep = lacks('preservative')
  const protect: Todo[] = []
  if (keep) protect.push({ text: keep.why.startsWith('chất bảo quản') ? keep.why.charAt(0).toUpperCase() + keep.why.slice(1) : 'Chưa chọn chất bảo quản', act: { do: 'compare', fn: 'preservative' } })
  if (lacks('antioxidant')) protect.push({ text: 'Chưa chọn chất chống oxy hoá cho dầu', soft: true, act: { do: 'compare', fn: 'antioxidant' } })
  const guard = e.water && e.oil ? 'Có chất bảo quản và chống oxy hoá' : e.water ? 'Có chất bảo quản' : e.oil ? 'Có chất chống oxy hoá' : 'Không cần chất bảo quản'

  const info: Todo[] = []
  if (e.title.trim().length < 3) info.push({ text: e.title.trim() ? 'Tên công thức cần ít nhất 3 chữ cái' : 'Chưa có tên công thức', act: show('ed-ten') })
  if (!e.regions) info.push({ text: 'Chưa chọn khu vực pháp lý', act: show('ed-law') })
  if (!e.steps) info.push({ text: 'Chưa có bước làm', act: show('ed-steps') })
  if (e.water && !e.hasPh) info.push({ text: 'Chưa có khoảng pH mục tiêu', act: show('ed-ph') })
  if (e.badClaims) info.push({ text: `${e.badClaims} lời quảng cáo không được dùng`, act: show('ed-use') })
  if (e.broken) info.push({ text: `${e.broken} nguyên liệu trái yêu cầu đã chọn`, soft: true, act: show('ed-formula') })

  return [
    e.items ? row('total', 'Tổng tỷ lệ 100%', `Tổng tỷ lệ ${vn(e.total)}%`, total) : wait('total', 'Tổng tỷ lệ 100%'),
    e.items ? row('dose', 'Liều dùng an toàn', 'Liều dùng cần xem lại', dose) : wait('dose', 'Liều dùng an toàn'),
    e.items ? row('heat', 'Nhiệt độ pha hợp lệ', 'Nhiệt độ pha cần xem lại', e.heat.map((text) => ({ text, soft: true, act: show('ed-formula') }))) : wait('heat', 'Nhiệt độ pha hợp lệ'),
    e.items ? row('protect', guard, 'Bảo quản và chống oxy hoá', protect) : wait('protect', 'Bảo quản và chống oxy hoá'),
    row('info', 'Đủ thông tin và cách làm', 'Thông tin và cách làm', info),
  ]
}

/**
 * Loại công thức, để biết nên gợi ý nước hay dầu nền. unsure: chưa đủ căn cứ, ví dụ mới có vitamin E,
 * hoặc mới có dầu và chất nhũ hoá nhưng chưa thêm nước.
 */
export function formulaBase(items: { id: string; phase: string | null; functions: string[] }[], containsWater: boolean): 'water' | 'dry' | 'unsure' {
  if (containsWater || items.some((i) => i.id === WATER || i.phase === 'water')) return 'water'
  if (!items.some((i) => i.phase === 'oil' || i.phase === 'solid') || items.some((i) => i.functions.includes('emulsifier'))) return 'unsure'
  return 'dry'
}

/** Dầu nền thông dụng, dễ mua ở Việt Nam */
const BASE_OILS = ['ing_sunflower', 'ing_jojoba', 'ing_vitis_vinifera_seed_oil', 'ing_oryza_sativa_bran_oil', 'ing_almond', 'ing_camellia_oleifera_seed_oil']
/** Dầu đã có trong công thức mà để làm nền được. Dầu giàu hoạt tính như tầm xuân, argan không tính: người soạn thường chủ ý dùng ít */
const CARRIERS = [...BASE_OILS, 'ing_cct', 'ing_coconut', 'ing_olea_europaea_fruit_oil', 'ing_sesamum_indicum_seed_oil']

/** Dầu để bù cho đủ 100%: dầu nền nhiều nhất đã có trong công thức, chưa có thì chọn dầu thông dụng hợp da và đúng yêu cầu nhất */
export function pickBaseOil(dosed: { ing: DesignIng; pct: number }[], library: Map<string, DesignIng>, skin: string[], avoid: Avoid[]): { ing: DesignIng; used: boolean } | null {
  const mine = dosed.filter((d) => CARRIERS.includes(d.ing.id)).sort((a, b) => b.pct - a.pct)[0]
  if (mine) return { ing: mine.ing, used: true }
  const picks = BASE_OILS.flatMap((id) => library.get(id) ?? []).filter((i) => !breaksRule(i, avoid))
  const best = picks.sort((a, b) => (skinFit(b, skin) ?? 0) - (skinFit(a, skin) ?? 0))[0]
  return best ? { ing: best, used: false } : null
}
