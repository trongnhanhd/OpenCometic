/**
 * Điều kiện sử dụng của một công thức: mục tiêu kết cấu, khí hậu, độ tuổi và thói quen sinh hoạt.
 *
 * Mọi đánh giá trong trang tối ưu đều đọc điều kiện này: khoảng cảm giác mong muốn dịch theo điều kiện,
 * phần kiểm tra chức năng có thêm mục riêng cho khí hậu / tuổi / thói quen, và khả năng thấm được nhân
 * hệ số theo độ ẩm da. Đổi bất kỳ ô nào thì cả ba phần và danh sách gợi ý cải tiến đổi theo.
 *
 * Hệ số và khoảng mong muốn là ước lượng biên tập, dựa trên thực hành pha chế phổ biến và tài liệu
 * về hàng rào da (lớp sừng ngậm nước thì thấm tốt hơn; da lớn tuổi ít lipid và ít bã nhờn hơn).
 * Không phải số đo trên da, chỉ dùng để so sánh các phương án.
 */
import { CLIMATE_ZONE } from './labels.ts'
import { GOALS, TARGET, type Goal, type SensoryKey } from './optimize.ts'

export type Climate = 'hot_humid' | 'hot_dry' | 'temperate' | 'cold_dry' | 'air_conditioned'
export type AgeBand = 'under_18' | '18_29' | '30_44' | '45_59' | '60_plus'
export type Habit = 'sun' | 'sweat' | 'makeup' | 'mask' | 'night'

export type Ctx = { goal: Goal; climate: Climate; age: AgeBand; habits: Habit[] }

/** Dải mong muốn dịch đi bao nhiêu: [cộng vào mức thấp nhất, cộng vào mức cao nhất] */
type Shift = Partial<Record<SensoryKey, [number, number]>>
type Choice<T extends string> = { id: T; label: string; hint: string; shift: Shift }

export const CLIMATES: Choice<Climate>[] = [
  { id: 'hot_humid', label: 'Nóng ẩm', hint: CLIMATE_ZONE.hot_humid, shift: { greasy: [0, -1.5], occlusion: [0, -1], dryfast: [1, 0] } },
  { id: 'hot_dry', label: 'Nóng khô, gió', hint: CLIMATE_ZONE.hot_dry, shift: { occlusion: [1, 1], tack: [0, -0.5] } },
  { id: 'temperate', label: 'Ôn hoà', hint: CLIMATE_ZONE.temperate, shift: {} },
  { id: 'cold_dry', label: 'Lạnh khô', hint: CLIMATE_ZONE.cold_dry, shift: { occlusion: [2, 2], greasy: [1, 1.5], dryfast: [-1, 0] } },
  { id: 'air_conditioned', label: 'Máy lạnh cả ngày', hint: CLIMATE_ZONE.air_conditioned, shift: { occlusion: [1, 1], greasy: [0.5, 0.5] } },
]

export const AGES: Choice<AgeBand>[] = [
  { id: 'under_18', label: 'Dưới 18', hint: 'Da tiết nhiều bã nhờn, hàng rào còn tốt', shift: { greasy: [0, -1], occlusion: [0, -1] } },
  { id: '18_29', label: '18–29', hint: 'Da cân bằng, thường chỉ cần nền nhẹ', shift: {} },
  { id: '30_44', label: '30–44', hint: 'Bắt đầu mất nước nhanh hơn về đêm', shift: { occlusion: [0.5, 0.5] } },
  { id: '45_59', label: '45–59', hint: 'Bã nhờn giảm, cần dưỡng dày hơn', shift: { occlusion: [1, 1], greasy: [0.5, 1] } },
  { id: '60_plus', label: 'Từ 60', hint: 'Da mỏng, khô, cần lớp khoá ẩm rõ', shift: { occlusion: [1.5, 1.5], greasy: [1, 1.5], spread: [-0.5, 0] } },
]

export const HABITS: { id: Habit; label: string; hint: string; shift: Shift }[] = [
  { id: 'sun', label: 'Ra nắng nhiều', hint: 'Làm ngoài trời, thể thao, đi lại giữa trưa', shift: { dryfast: [0.5, 0] } },
  { id: 'sweat', label: 'Hay ra mồ hôi', hint: 'Tập luyện, lao động, đi xe máy', shift: { tack: [0, -1], greasy: [0, -1], dryfast: [1, 0] } },
  { id: 'makeup', label: 'Trang điểm hằng ngày', hint: 'Cần nền khô ráo để lớp trang điểm bám', shift: { tack: [0, -1], greasy: [0, -1], body: [0, -1] } },
  { id: 'mask', label: 'Khẩu trang, mũ bảo hiểm', hint: 'Da bị bí nhiều giờ mỗi ngày', shift: { greasy: [0, -1], occlusion: [0, -1.5] } },
  { id: 'night', label: 'Chỉ dùng ban đêm', hint: 'Không cần khô nhanh, chịu được lớp dày', shift: { greasy: [0, 1.5], occlusion: [0, 1.5], dryfast: [-1, 0] } },
]

export const DEFAULT_CTX: Ctx = { goal: 'balanced', climate: 'hot_humid', age: '30_44', habits: [] }

const isHabit = (x: string): x is Habit => HABITS.some((h) => h.id === x)

/** Đọc điều kiện từ địa chỉ trang; thiếu ô nào thì lấy mặc định (hoặc giá trị gợi ý từ hồ sơ da) */
export function parseCtx(sp: { goal?: string; climate?: string; age?: string; habits?: string }, base: Ctx = DEFAULT_CTX): Ctx {
  return {
    goal: GOALS.some((g) => g.id === sp.goal) ? (sp.goal as Goal) : base.goal,
    climate: CLIMATES.some((c) => c.id === sp.climate) ? (sp.climate as Climate) : base.climate,
    age: AGES.some((a) => a.id === sp.age) ? (sp.age as AgeBand) : base.age,
    habits: sp.habits == null ? base.habits : [...new Set(sp.habits.split(',').filter(isHabit))],
  }
}

export const ctxQuery = (c: Ctx): Record<string, string> => ({ goal: c.goal, climate: c.climate, age: c.age, habits: c.habits.join(',') })

/** Điều kiện gợi ý sẵn từ hồ sơ da của thành viên (độ tuổi, vùng khí hậu, mức ra nắng) */
export function ctxFromProfile(p: { age_group?: string | null; climate_zone?: string | null; sun_exposure?: string | null; preferences?: string[] | null } | null): Ctx {
  if (!p) return DEFAULT_CTX
  const goal: Goal = p.preferences?.includes('rich_texture') ? 'rich' : p.preferences?.includes('light_texture') ? 'light' : DEFAULT_CTX.goal
  return {
    goal,
    climate: CLIMATES.some((c) => c.id === p.climate_zone) ? (p.climate_zone as Climate) : DEFAULT_CTX.climate,
    age: AGES.some((a) => a.id === p.age_group) ? (p.age_group as AgeBand) : DEFAULT_CTX.age,
    habits: p.sun_exposure === 'high' ? ['sun'] : [],
  }
}

export const climateOf = (c: Ctx) => CLIMATES.find((x) => x.id === c.climate)!
export const ageOf = (c: Ctx) => AGES.find((x) => x.id === c.age)!
export const habitsOf = (c: Ctx) => HABITS.filter((h) => c.habits.includes(h.id))
export const goalOf = (c: Ctx) => GOALS.find((g) => g.id === c.goal)!

/** Câu mô tả điều kiện, dùng cho phần tóm tắt và chú thích biểu đồ */
export const ctxText = (c: Ctx) =>
  [goalOf(c).label.toLowerCase(), climateOf(c).label.toLowerCase(), `${ageOf(c).label} tuổi`, ...habitsOf(c).map((h) => h.label.toLowerCase())].join(', ')

export type Bands = Partial<Record<SensoryKey, [number, number]>>
export type BandNote = { key: SensoryKey; text: string }

const clamp10 = (x: number) => Math.max(0, Math.min(10, Math.round(x * 10) / 10))

/**
 * Khoảng cảm giác mong muốn cho điều kiện này: lấy khoảng của mục tiêu rồi dịch theo
 * khí hậu, độ tuổi và từng thói quen, kèm lý do để hiển thị cho người dùng.
 */
export function bandsFor(c: Ctx): { bands: Bands; notes: BandNote[] } {
  const bands: Bands = {}
  for (const [k, v] of Object.entries(TARGET[c.goal])) bands[k as SensoryKey] = [...v] as [number, number]
  const notes: BandNote[] = []
  const sources: { why: string; shift: Shift }[] = [
    { why: `khí hậu ${climateOf(c).label.toLowerCase()}`, shift: climateOf(c).shift },
    { why: `độ tuổi ${ageOf(c).label.toLowerCase()}`, shift: ageOf(c).shift },
    ...habitsOf(c).map((h) => ({ why: h.label.toLowerCase(), shift: h.shift })),
  ]
  for (const s of sources) {
    for (const [k, d] of Object.entries(s.shift)) {
      const key = k as SensoryKey
      const cur = bands[key]
      if (!cur) continue
      const next: [number, number] = [clamp10(cur[0] + d[0]), clamp10(cur[1] + d[1])]
      if (next[0] > next[1]) next[0] = next[1]
      if (next[0] !== cur[0] || next[1] !== cur[1]) notes.push({ key, text: `${s.why}: ${cur[0]}–${cur[1]} → ${next[0]}–${next[1]}` })
      bands[key] = next
    }
  }
  return { bands, notes }
}

/** Hệ số thấm theo điều kiện: da ngậm nước thì lớp sừng cho qua nhiều hơn */
export function skinFactor(c: Ctx): { factor: number; reasons: string[] } {
  let factor = 1
  const reasons: string[] = []
  const mul = (f: number, why: string) => { factor *= f; reasons.push(why) }
  if (c.climate === 'hot_humid') mul(1.2, 'khí hậu nóng ẩm, da ngậm nước nên thấm nhanh hơn')
  if (c.climate === 'hot_dry' || c.climate === 'cold_dry') mul(0.85, 'không khí khô làm lớp sừng khô, thấm chậm và thất thường')
  if (c.climate === 'air_conditioned') mul(0.9, 'phòng máy lạnh làm da mất nước, hàng rào khô hơn')
  if (c.age === 'under_18') mul(1.1, 'da trẻ mỏng hơn')
  if (c.age === '45_59') mul(0.9, 'da trưởng thành ít lipid hàng rào hơn')
  if (c.age === '60_plus') mul(0.8, 'da lớn tuổi khô, luân chuyển tế bào chậm')
  if (c.habits.includes('sweat')) mul(1.15, 'mồ hôi làm da ẩm, hoạt chất tan ra và thấm nhiều hơn')
  if (c.habits.includes('mask')) mul(1.2, 'khẩu trang, mũ bảo hiểm bịt kín làm tăng thấm (và tăng kích ứng)')
  if (c.habits.includes('night')) mul(1.1, 'để qua đêm nên thời gian tiếp xúc dài')
  return { factor: Math.round(factor * 100) / 100, reasons }
}
