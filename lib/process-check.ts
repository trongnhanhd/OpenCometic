/**
 * Kiểm tra quy trình chế tạo: thứ tự pha, nguyên liệu đặt sai pha, bước còn thiếu và dụng cụ chưa khai báo.
 * Dùng chung cho trình soạn (kiểm tra khi soạn) và trang công thức (lưu ý cho người làm).
 */
import { analyzeStep, phaseKind, type ProcPhase } from './process.ts'

export type CheckIng = { id: string; name: string; phase_hint: string | null; functions: string[] }
export type CheckInput = {
  phases: (Omit<ProcPhase, 'items'> & { items: { ing: CheckIng; pct: number }[] })[]
  steps: string[]
  equipment: string[]
  contains_water: boolean
}
export type ProcessIssue = { level: 'warn' | 'info'; text: string; addEquip?: string; /** lưu ý về nhiệt độ của một pha */ heat?: boolean; /** lời nhắc người viết sửa lại câu chữ, không giúp gì cho người đang làm */ author?: boolean }

const HEAT_SENSITIVE = (i: CheckIng) =>
  i.phase_hint === 'cool_down' || (i.phase_hint !== 'water' && i.functions.some((f) => f === 'preservative' || f === 'fragrance'))
const EQUIP_NAME: Record<string, string> = {
  eq_scale: 'cân', eq_water_bath: 'nồi cách thuỷ', eq_thermometer: 'nhiệt kế', eq_stick_blender: 'máy xay cầm tay', eq_hand_mixer: 'máy đánh trứng',
  eq_ph_meter: 'bút đo pH', eq_pipette: 'pipet', eq_spatula: 'spatula', eq_jars: 'chai, hũ', eq_ethanol70: 'cồn 70%', eq_gloves: 'găng tay', eq_beaker: 'cốc chịu nhiệt',
}

export function checkProcess(r: CheckInput): ProcessIssue[] {
  const out: ProcessIssue[] = []
  const steps = r.steps.map((s) => s.trim()).filter(Boolean)
  const all = steps.join(' ')
  const codes = r.phases.map((p) => p.code)
  const procPhases: ProcPhase[] = r.phases.map((p) => ({ ...p, items: [] }))
  const kinds = r.phases.map((p, i) => phaseKind(procPhases[i], i, procPhases))
  const heated = r.phases.filter((_, i) => kinds[i] === 'heated')

  // 1. Nguyên liệu kém bền nhiệt nằm trong pha đun
  r.phases.forEach((p, i) => {
    if (kinds[i] !== 'heated') return
    const bad = p.items.filter((x) => HEAT_SENSITIVE(x.ing) && !x.ing.functions.includes('ph_adjuster'))
    if (bad.length)
      out.push({ level: 'warn', text: `${bad.map((x) => x.ing.name).join(', ')} đang ở pha ${p.code} (đun nóng): nên chuyển sang pha nguội, thêm khi dưới 40 °C để không bay hơi hoặc phân huỷ.`, heat: true })
  })
  // 2. Nguyên liệu dầu trong pha nước và ngược lại (chỉ khi có pha dầu riêng)
  const oilPhase = r.phases.find((p) => p.items.length && p.items.filter((x) => x.ing.phase_hint === 'oil' || x.ing.phase_hint === 'solid').length > p.items.length / 2)
  const waterPhase = r.phases.find((p) => p.items.length && p.items.filter((x) => x.ing.phase_hint === 'water').length > p.items.length / 2)
  if (oilPhase && waterPhase && oilPhase !== waterPhase) {
    const misplaced = waterPhase.items.filter((x) => x.ing.phase_hint === 'oil' || x.ing.phase_hint === 'solid')
    if (misplaced.length) out.push({ level: 'info', text: `${misplaced.map((x) => x.ing.name).join(', ')} thường thuộc pha dầu (pha ${oilPhase.code}) chứ không phải pha ${waterPhase.code}.` })
  }
  // 3. Pha đun thiếu nhiệt độ
  r.phases.forEach((p, i) => {
    if (kinds[i] === 'cold' && p.items.some((x) => x.ing.functions.some((f) => f === 'emulsifier' || f === 'wax' || f === 'butter')))
      out.push({ level: 'warn', text: `Pha ${p.code} có chất nhũ hoá, sáp hoặc bơ nhưng chưa ghi nhiệt độ đun (thường 70–75 °C).`, heat: true })
    if (p.temp_min != null && p.temp_max != null && p.temp_min > p.temp_max)
      out.push({ level: 'warn', text: `Pha ${p.code} ghi nhiệt độ từ ${p.temp_min} đến ${p.temp_max} °C: số đầu đang lớn hơn số sau.`, heat: true })
  })

  if (!steps.length) return out

  // 4. Bước thiếu
  if (heated.length >= 2 && !/xay|nhũ hoá|nhũ hóa|đổ pha|gộp|trộn pha/i.test(all))
    out.push({ level: 'warn', text: `Có ${heated.length} pha đun nhưng chưa có bước gộp và nhũ hoá (đổ pha nào vào pha nào, xay bao lâu).` })
  if (heated.length && kinds.includes('cool') && !/nguội|dưới\s*\d{2}\s*°|(^|\s)hạ(\s|$)/i.test(all))
    out.push({ level: 'warn', text: 'Có pha nguội nhưng các bước chưa nói chờ hạ nhiệt (thường dưới 40 °C) mới thêm vào.' })
  if (r.contains_water && !/\bpH\b/.test(all)) out.push({ level: 'warn', text: 'Công thức có nước nhưng chưa có bước đo và chỉnh pH.' })
  if (!/sát khuẩn|vệ sinh|cồn\s*70/i.test(all)) out.push({ level: 'info', text: 'Chưa có bước vệ sinh, sát khuẩn dụng cụ ở đầu quy trình.' })
  const mentioned = new Set(steps.flatMap((s) => analyzeStep(s, codes).phases))
  const missing = codes.filter((c) => !mentioned.has(c))
  if (codes.length > 1 && missing.length)
    out.push({ level: 'info', text: `Các bước chưa nhắc tới pha ${missing.join(', ')}: ghi rõ “pha ${missing[0]}” để người làm biết lúc nào cho vào.`, author: true })

  // 5. Dụng cụ nhắc trong bước nhưng chưa khai báo
  const used = new Set(steps.flatMap((s) => analyzeStep(s, codes).equipment))
  if (heated.length) { used.add('eq_thermometer'); used.add('eq_water_bath') }
  if (r.contains_water) used.add('eq_ph_meter')
  for (const id of used)
    if (!r.equipment.includes(id) && EQUIP_NAME[id])
      out.push({ level: 'info', text: `Các bước cần ${EQUIP_NAME[id]} nhưng chưa có trong danh sách dụng cụ.`, addEquip: id })
  return out
}
