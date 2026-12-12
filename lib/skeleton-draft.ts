import { emptyRecipe, type EditorState } from '@/lib/editor'
import { CONCERN, SKIN_TYPE, label } from '@/lib/labels'
import { buildSkeleton, type ProfileInput } from '@/lib/skin-research'

const key = () => Math.random().toString(36).slice(2)
const pctText = (x: number) => String(Math.round(x * 1000) / 1000)
const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
const phRange = ([a, b]: [number, number]) => (a === b ? vn(a) : `${vn(a)}–${vn(b)}`)

/**
 * Chuyển khung công thức gợi ý của một hồ sơ da thành trạng thái ban đầu cho trình soạn.
 * Người dùng xem lại rồi tự bấm lưu; công thức vẫn là nháp và phải qua kiểm tra như mọi công thức khác.
 */
export function skeletonToEditor(p: ProfileInput & { name?: string | null }): EditorState {
  const sk = buildSkeleton(p)
  const heated = sk.base !== 'gel'
  const items = sk.phases.flatMap((ph) => ph.items)
  const fixed = items.reduce((s, x) => s + (typeof x.pct === 'number' ? x.pct : 0), 0)
  const concerns = p.concerns.filter((c) => c !== 'other' && CONCERN[c])
  const adj = items.find((x) => x.pct === 'qs' && x.id !== 'ing_aqua')

  const phases = sk.phases.map((ph, i) => {
    const hot = heated && i < 2 && /75/.test(ph.name)
    return {
      key: key(),
      name_vi: ph.name,
      temp_min: hot ? '70' : '',
      temp_max: hot ? '75' : '',
      items: ph.items.map((it) => ({
        key: key(),
        ingredient_id: it.id,
        // Nước “vừa đủ” lấy phần còn lại; chất chỉnh pH “vừa đủ” để 0 như các công thức mẫu
        percentage: it.pct === 'qs' ? (it.id === 'ing_aqua' ? pctText(100 - fixed) : '0') : pctText(it.pct),
        is_qs: it.pct === 'qs',
        is_optional: false,
        note: it.note ?? '',
      })),
    }
  })

  const steps = [
    'Vệ sinh dụng cụ, bình chứa bằng cồn 70° và để khô. Đeo găng tay, khẩu trang.',
    ...sk.phases.map((ph) => `Pha ${ph.code} – ${ph.name}: cân ${ph.items.filter((x) => x.pct !== 'qs' || x.id === 'ing_aqua').map((x) => x.name).join(', ')}.`),
    sk.base === 'gel'
      ? 'Rắc gôm xanthan từ từ vào pha nước, khuấy đến khi gel trong và không vón cục.'
      : 'Đun pha nước và pha dầu riêng tới 70–75 °C, đổ pha dầu vào pha nước, đánh nhũ hoá 2–3 phút rồi khuấy nhẹ tới khi nguội.',
    'Dưới 40 °C cho pha nguội vào, khuấy đều.',
    adj ? `Đo pH, nhỏ từng giọt ${adj.name} tới pH ${phRange(sk.ph)}.` : `Đo pH, chỉnh về ${phRange(sk.ph)}.`,
    'Rót vào chai bơm sạch, dán nhãn ngày pha. Theo dõi 2–4 tuần trước khi dùng thường xuyên.',
  ]

  const skinTypes = [p.skin_type, p.sensitivity === 'high' ? 'sensitive' : ''].filter((x): x is string => !!x && !!SKIN_TYPE[x])
  const who = [p.skin_type ? label(SKIN_TYPE, p.skin_type) : '', ...concerns.map((c) => label(CONCERN, c).toLowerCase())].filter(Boolean)

  return {
    ...emptyRecipe(),
    title_vi: `${sk.baseName}${p.name ? ` cho hồ sơ “${p.name}”` : ' theo hồ sơ da'}`,
    description_vi:
      `Tạo từ khung gợi ý theo hồ sơ da${concerns.length ? `, nhắm tới: ${concerns.map((c) => label(CONCERN, c).toLowerCase()).join(', ')}` : ''}. ` +
      'Đây là điểm bắt đầu chưa được kiểm nghiệm: hãy xem lại tỉ lệ, tên và mô tả trước khi gửi duyệt.',
    category: 'face_care',
    product_type: 'leave_on',
    difficulty: sk.base === 'gel' ? 'beginner' : 'intermediate',
    contains_water: true,
    ph_min: String(sk.ph[0]),
    ph_max: String(sk.ph[1]),
    estimated_shelf_life_months: p.climate_zone === 'hot_humid' ? '3' : '6',
    storage_vi: 'Nơi khô mát, tránh nắng; đậy kín sau khi dùng.',
    benefits_vi: sk.why.length ? `Nền chọn vì ${sk.why.join('; ')}.` : '',
    usage_vi: sk.notes.join(' '),
    target_users_vi: who.join(', '),
    skin_types: [...new Set(skinTypes)],
    steps,
    phases,
  }
}
