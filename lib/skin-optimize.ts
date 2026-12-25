/**
 * Tối ưu hồ sơ da: dùng đúng bộ máy của trang tối ưu công thức cho khung công thức gợi ý của hồ sơ.
 *
 * Khung gợi ý (buildSkeleton) được đổi thành một công thức đầy đủ để chạy qua structure, sensory,
 * checks và suggestions, nên hồ sơ cũng thấy được cấu trúc, kết cấu và việc cần sửa như một công thức thật.
 * Ngoài ra có phần đánh giá riêng của hồ sơ: còn thiếu thông tin gì, hồ sơ có gì cần lưu ý.
 */
import { AGE_GROUP, CLIMATE_ZONE, CONCERN, SUN_EXPOSURE, label } from './labels'
import type { Level, OptInput, OptItem } from './optimize'
import type { Finding } from './optimize-plan'
import { ACTIVES, CONFLICTS, planActives, type ProfileInput, type Skeleton } from './skin-research'

export type Catalog = Map<string, { id: string; name: string; functions: string[]; phase_hint: string | null; typical_min: number | null; typical_max: number | null }>

const round2 = (x: number) => Math.round(x * 100) / 100

/** Đổi khung công thức gợi ý thành dữ liệu vào của phần tối ưu công thức (nước điền cho đủ 100 g) */
export function skeletonInput(sk: Skeleton, cat: Catalog): OptInput {
  const items: OptItem[] = []
  let fixed = 0
  for (const ph of sk.phases) {
    for (const it of ph.items) {
      const c = cat.get(it.id)
      const pct = typeof it.pct === 'number' ? it.pct : 0
      fixed += pct
      items.push({
        id: it.id,
        name: c?.name ?? it.name,
        pct,
        functions: c?.functions ?? [],
        phase_hint: c?.phase_hint ?? null,
        typical_min: c?.typical_min ?? null,
        typical_max: c?.typical_max ?? null,
        is_qs: it.pct === 'qs',
      })
    }
  }
  const water = items.find((i) => i.id === 'ing_aqua')
  if (water) water.pct = round2(Math.max(0, 100 - fixed))
  return { items, product_type: 'leave_on', contains_water: true, ph: sk.ph }
}

/**
 * Đánh giá riêng của hồ sơ: thiếu thông tin nào thì phần đánh giá kém chính xác,
 * hồ sơ có điều gì cần tách sản phẩm hay cần thận trọng. Mỗi mục kèm việc nên làm.
 */
export function profileFindings(p: ProfileInput, sk: Skeleton): Finding[] {
  const out: Finding[] = []
  const add = (id: string, role: string, level: Level, text: string, fix?: string) => out.push({ id, role, level, text, fix })
  const concerns = p.concerns.filter((c) => c !== 'other')

  // Thiếu thông tin
  const missing: string[] = []
  if (!p.age_group) missing.push('độ tuổi')
  if (!p.climate_zone) missing.push('vùng khí hậu')
  if (!p.sun_exposure) missing.push('mức tiếp xúc nắng')
  if (missing.length) {
    add('miss', 'Hồ sơ', 'info', `Chưa ghi ${missing.join(', ')}: phần đánh giá kết cấu và khả năng thấm đang dùng mức mặc định.`, 'Mở Hồ sơ da, bấm “Sửa hồ sơ” và điền thêm, đánh giá sẽ bám sát bạn hơn.')
  } else {
    add('miss', 'Hồ sơ', 'good', `Đã đủ thông tin nền: ${label(AGE_GROUP, p.age_group!).toLowerCase()}, ${label(CLIMATE_ZONE, p.climate_zone!).toLowerCase()}, ${label(SUN_EXPOSURE, p.sun_exposure!).toLowerCase()}.`)
  }
  if (!concerns.length) add('concerns', 'Vấn đề da', 'info', 'Chưa chọn vấn đề da nên khung gợi ý chỉ là nền dưỡng cơ bản.', 'Chọn vấn đề da để nhận hoạt chất tương ứng.')
  else if (concerns.length > 4) {
    add('concerns', 'Vấn đề da', 'warning', `Chọn ${concerns.length} vấn đề da cùng lúc: một sản phẩm khó giải quyết hết và dễ gây kích ứng.`, 'Chọn 2–3 việc quan trọng nhất cho sản phẩm này, phần còn lại để sản phẩm khác.')
  }

  // Hoạt chất bị loại và cặp không đặt chung
  const plan = planActives(p)
  if (plan.excluded.length) {
    add('excluded', 'An toàn', 'warning', `Hồ sơ loại ${plan.excluded.length} hoạt chất: ${plan.excluded.map((e) => `${e.active.name} (${e.reason.toLowerCase()})`).join('; ')}.`, 'Khung gợi ý đã bỏ các chất này, không cần làm gì thêm.')
  }
  const picked = sk.actives
  const clash = CONFLICTS.filter(([a, b]) => picked.includes(a) && picked.includes(b))
  if (clash.length) {
    add('conflict', 'An toàn', 'warning', `Không nên đặt chung ${clash.map(([a, b]) => `${ACTIVES[a]?.name ?? a} với ${ACTIVES[b]?.name ?? b}`).join('; ')}.`, 'Tách thành hai sản phẩm, dùng xen kẽ sáng và tối.')
  }
  const caution = plan.items.filter((i) => i.status === 'caution' && picked.includes(i.active.id))
  if (caution.length) {
    add('caution', 'Thận trọng', 'info', `${caution.map((i) => i.active.name).join(', ')} cần dùng dè chừng với hồ sơ này.`, caution[0].note ?? 'Bắt đầu ở nồng độ thấp nhất, thử trên vùng da nhỏ.')
  }
  if (p.pregnant_or_nursing) add('pregnant', 'An toàn', 'info', 'Hồ sơ ghi đang mang thai hoặc cho con bú.', 'Đã loại retinoid và hạ nồng độ axit; hỏi bác sĩ trước khi dùng diện rộng.')
  if (p.sensitivity === 'high') add('sensitive', 'Thận trọng', 'info', 'Da rất dễ kích ứng: mỗi lần chỉ thêm một hoạt chất mới.', 'Dùng 2–4 tuần rồi mới thêm chất tiếp theo, ghi lại phản ứng.')
  if (concerns.length) {
    const covered = new Set(plan.items.map((i) => i.concern))
    const bare = concerns.filter((c) => !covered.has(c))
    if (bare.length) add('bare', 'Vấn đề da', 'info', `Chưa có hoạt chất trong thư viện cho: ${bare.map((c) => label(CONCERN, c).toLowerCase()).join(', ')}.`, 'Dùng nền dưỡng dịu và theo dõi; hỏi bác sĩ da liễu nếu kéo dài.')
  }
  return out
}
