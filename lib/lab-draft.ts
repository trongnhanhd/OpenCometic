import { emptyRecipe, type EditorState } from './editor'

type Ing = { id: string; name_vi: string; phase_hint: string | null; functions: string[] }
const key = () => Math.random().toString(36).slice(2)
const pctText = (x: number) => String(Math.round(x * 1000) / 1000)

/**
 * Chuyển công thức thử trong phòng pha chế (/lab) thành bản nháp cho trình soạn:
 * chia pha theo gợi ý pha của nguyên liệu (nước, dầu, nguội). Người dùng tự xem lại và bấm lưu.
 */
export function labToEditor(rows: { id: string; pct: number }[], ings: Ing[], pt: 'leave_on' | 'rinse_off', ph: number | null): EditorState {
  const byId = new Map(ings.map((i) => [i.id, i]))
  const list = rows.filter((r) => byId.has(r.id) && r.pct > 0)
  const pick = (hints: (string | null)[]) => list.filter((r) => hints.includes(byId.get(r.id)!.phase_hint))
  const water = pick(['water', null])
  const oil = pick(['oil', 'solid'])
  const cool = pick(['cool_down'])
  const emulsion = oil.some((r) => byId.get(r.id)!.functions.some((f) => f === 'emulsifier' || f === 'wax' || f === 'butter'))
  const phases = [
    { name: emulsion ? 'Pha nước (đun 75 °C)' : 'Pha nước', items: water, hot: emulsion },
    { name: emulsion ? 'Pha dầu (đun 75 °C, đổ vào pha A, đánh nhũ hoá)' : 'Pha dầu', items: oil, hot: emulsion },
    { name: 'Pha nguội (dưới 40 °C)', items: cool, hot: false },
  ].filter((p) => p.items.length)
  const hasWater = list.some((r) => r.id === 'ing_aqua')
  return {
    ...emptyRecipe(),
    title_vi: 'Công thức từ phòng pha chế',
    description_vi: 'Tạo từ phòng pha chế theo hồ sơ da. Đây là điểm bắt đầu chưa được kiểm nghiệm: hãy xem lại tỷ lệ, tên và mô tả trước khi gửi duyệt.',
    category: 'face_care',
    product_type: pt,
    contains_water: hasWater,
    ph_min: ph != null ? String(ph) : '',
    ph_max: ph != null ? String(ph) : '',
    steps: [
      'Vệ sinh dụng cụ, bình chứa bằng cồn 70% và để khô. Đeo găng tay, khẩu trang.',
      ...phases.map((p, i) => `Pha ${'ABC'[i]} – ${p.name}: cân ${p.items.map((r) => byId.get(r.id)!.name_vi).join(', ')}.`),
      ...(emulsion && water.length && oil.length
        ? ['Đun pha A và pha B cách thuỷ đến 70–75 °C, giữ 20 phút.', 'Đổ pha B vào pha A, xay bằng máy xay cầm tay 1–2 phút, rồi khuấy nhẹ trong lúc nguội.']
        : phases.length > 1 && !cool.length ? ['Trộn các pha với nhau, khuấy đều.'] : []),
      ...(cool.length ? [`Khi dưới 40 °C, thêm pha ${'ABC'[phases.length - 1]} và khuấy đều.`] : []),
      ...(ph != null ? [`Đo pH và chỉnh về ${String(ph).replace('.', ',')}.`] : hasWater ? ['Đo pH và chỉnh về khoảng phù hợp với hoạt chất.'] : []),
      'Cân lại, bù nước bay hơi nếu thiếu, rót vào chai sạch và ghi nhãn ngày làm.',
    ],
    equipment_ids: ['eq_scale', 'eq_beaker', 'eq_thermometer', 'eq_spatula', 'eq_ethanol70', 'eq_gloves', 'eq_jars',
      ...(emulsion ? ['eq_water_bath', 'eq_stick_blender'] : []), ...(hasWater ? ['eq_ph_meter'] : [])],
    phases: phases.map((p) => ({
      key: key(),
      name_vi: p.name,
      temp_min: p.hot ? '70' : '',
      temp_max: p.hot ? '75' : '',
      items: p.items.map((r) => ({ key: key(), ingredient_id: r.id, percentage: pctText(r.pct), is_qs: false, is_optional: false, note: '' })),
    })),
  }
}
