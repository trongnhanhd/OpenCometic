/**
 * Đọc cấu trúc công thức (pha, nhiệt độ, nguyên liệu) và các bước của tác giả để dựng
 * sơ đồ quy trình, đường nhiệt độ theo thời gian và gợi ý dụng cụ, hẹn giờ cho từng bước.
 * Chỉ suy ra từ dữ liệu có sẵn: bước của tác giả vẫn là nguồn chính, phần suy ra chỉ để minh hoạ.
 */

export type ProcPhase = {
  code: string
  name_vi: string
  temp_min: number | null
  temp_max: number | null
  items: { percentage: number; is_qs: boolean; ingredient: { id: string; name_vi: string; functions: string[] } }[]
}
export type ProcRecipe = { phases: ProcPhase[]; steps: { step_no: number; text_vi: string }[]; contains_water: boolean; ph_min: number | null; ph_max: number | null; equipment: { id: string }[] }

export type PhaseKind = 'heated' | 'cool' | 'cold'

const num = (s: string) => Number(s.replace(',', '.'))

/** Nhiệt độ ghi trong tên pha, ví dụ "Pha dầu (đun 75 °C)" */
function tempInName(name: string): [number, number] | null {
  const m = name.match(/(\d{2,3})(?:\s*[–-]\s*(\d{2,3}))?\s*°\s*C/)
  if (!m) return null
  const a = Number(m[1])
  return [a, m[2] ? Number(m[2]) : a]
}

export function phaseTemp(p: ProcPhase): [number, number] | null {
  if (p.temp_min != null || p.temp_max != null) return [Number(p.temp_min ?? p.temp_max), Number(p.temp_max ?? p.temp_min)]
  return tempInName(p.name_vi)
}

export function phaseKind(p: ProcPhase, idx: number, all: ProcPhase[]): PhaseKind {
  const t = phaseTemp(p)
  if (/nguội|dưới\s*4\d\s*°/i.test(p.name_vi)) return 'cool'
  if (t && t[1] >= 50) return 'heated'
  // Pha không ghi nhiệt đứng sau pha đun là pha nguội
  if (all.slice(0, idx).some((q) => { const qt = phaseTemp(q); return !!qt && qt[1] >= 50 })) return 'cool'
  return 'cold'
}

// ---------------------------------------------------------------------------
// Phân tích một bước của tác giả
// ---------------------------------------------------------------------------
const EQUIP_RULES: [RegExp, string][] = [
  [/sát khuẩn|cồn\s*70|vệ sinh/i, 'eq_ethanol70'],
  [/găng/i, 'eq_gloves'],
  [/(^|\s)cân(\s|$)|cân lại|cân từng|cân riêng/i, 'eq_scale'],
  [/cách thủy|cách thuỷ|\bđun\b/i, 'eq_water_bath'],
  [/°\s*C|nhiệt độ|nguội/i, 'eq_thermometer'],
  [/máy xay|\bxay\b/i, 'eq_stick_blender'],
  [/máy đánh|đánh bông|đánh tơi/i, 'eq_hand_mixer'],
  [/\bpH\b/, 'eq_ph_meter'],
  [/từng giọt|nhỏ giọt|pipet/i, 'eq_pipette'],
  [/khuấy|trộn|vét/i, 'eq_spatula'],
  [/đóng chai|đóng hũ|rót vào|chai bơm|\bhũ\b|\blọ\b|vào chai/i, 'eq_jars'],
]
const TECH_RULES: [RegExp, string][] = [
  [/sát khuẩn|vệ sinh/i, 't_sanitize'],
  [/\bpH\b/, 't_ph'],
  [/dưới\s*4\d\s*°|pha nguội|khi nguội|nguội bớt/i, 't_cool'],
  [/xay|nhũ hoá|nhũ hóa|đổ pha [A-Z] vào/i, 't_emulsify'],
  [/cách thủy|cách thuỷ|\bđun\b/i, 't_heat'],
  [/phân tán|rắc|xanthan|gôm/i, 't_disperse'],
  [/đóng chai|đóng hũ|rót vào|dán nhãn/i, 't_pack'],
  [/thử trên|vùng da nhỏ|theo dõi/i, 't_test'],
  [/(^|\s)cân/i, 't_weigh'],
]

export type StepInfo = {
  equipment: string[]
  technique: string | null
  temp: [number, number] | null
  /** Thời lượng lớn nhất ghi trong bước, giây; null nếu không có hoặc quá dài để hẹn giờ */
  seconds: number | null
  durationText: string | null
  phases: string[]
}

export function analyzeStep(text: string, phaseCodes: string[]): StepInfo {
  const equipment = EQUIP_RULES.filter(([re]) => re.test(text)).map(([, id]) => id)
  const technique = TECH_RULES.find(([re]) => re.test(text))?.[1] ?? null
  const t = text.match(/(\d{2,3})(?:\s*[–-]\s*(\d{2,3}))?\s*°\s*C/)
  const below = /dưới\s*\d{2,3}\s*°/i.test(text)
  const temp: [number, number] | null = t ? (below && !t[2] ? [25, Number(t[1])] : [Number(t[1]), t[2] ? Number(t[2]) : Number(t[1])]) : null
  const d = text.match(/(\d+(?:[,.]\d+)?)(?:\s*[–-]\s*(\d+(?:[,.]\d+)?))?\s*(giây|phút|giờ)/i)
  let seconds: number | null = null
  if (d) {
    const v = num(d[2] ?? d[1])
    const unit = d[3].toLowerCase()
    const s = unit === 'giây' ? v : unit === 'phút' ? v * 60 : v * 3600
    seconds = s > 0 && s <= 2 * 3600 ? Math.round(s) : null
  }
  const phases = new Set<string>()
  for (const m of text.matchAll(/[Pp]ha\s+([A-Z])(?![a-zà-ỹ])((?:\s*(?:,|và|\+)\s*(?:[Pp]ha\s+)?[A-Z](?![a-zà-ỹ]))*)/g)) {
    phases.add(m[1])
    for (const x of (m[2] ?? '').matchAll(/([A-Z])/g)) phases.add(x[1])
  }
  return { equipment, technique, temp, seconds, durationText: d ? d[0] : null, phases: [...phases].filter((c) => phaseCodes.includes(c)) }
}

// ---------------------------------------------------------------------------
// Sơ đồ quy trình
// ---------------------------------------------------------------------------
export type FlowPhase = { code: string; name: string; kind: PhaseKind; temp: [number, number] | null; count: number; pct: number; ids: string[] }
export type Flow = {
  phases: FlowPhase[]
  /** Có ít nhất hai pha đun: gộp và nhũ hoá */
  emulsify: boolean
  heated: boolean
  needsPh: boolean
  ph: [number, number] | null
  hold: number | null
}

export function buildFlow(r: ProcRecipe): Flow {
  const phases = r.phases.map((p, i) => ({
    code: p.code,
    name: p.name_vi,
    kind: phaseKind(p, i, r.phases),
    temp: phaseTemp(p),
    count: p.items.length,
    pct: Math.round(p.items.reduce((s, x) => s + Number(x.percentage), 0) * 10) / 10,
    ids: p.items.map((x) => x.ingredient.id),
  }))
  const heatedPhases = phases.filter((p) => p.kind === 'heated')
  const all = r.steps.map((s) => s.text_vi).join(' ')
  const hold = all.match(/giữ\s*(\d+)\s*phút/i)
  const ph: [number, number] | null = r.ph_min != null || r.ph_max != null ? [Number(r.ph_min ?? r.ph_max), Number(r.ph_max ?? r.ph_min)] : null
  return {
    phases,
    emulsify: heatedPhases.length >= 2 || /xay|nhũ hoá|nhũ hóa/i.test(all),
    heated: heatedPhases.length > 0,
    needsPh: r.contains_water,
    ph,
    hold: hold ? Number(hold[1]) : null,
  }
}

// ---------------------------------------------------------------------------
// Đường nhiệt độ ước lượng
// ---------------------------------------------------------------------------
export type TempPoint = { t: number; c: number }
export type TempMark = { t: number; c: number; label: string }
export type TempProfile = { points: TempPoint[]; marks: TempMark[]; spans: { from: number; to: number; label: string }[]; target: number; total: number; addAt: number }

/**
 * Ước lượng nhiệt độ của mẻ theo thời gian cho công thức có đun:
 * từ 25 °C lên nhiệt pha đun (khoảng 1 °C mỗi 20 giây trong nồi cách thuỷ), giữ nhiệt, nhũ hoá,
 * nguội dần về 40 °C (hằng số nguội kiểu Newton, khoảng 15 phút khi khuấy trong chậu nước mát) rồi về nhiệt độ phòng.
 */
export function tempProfile(f: Flow): TempProfile | null {
  if (!f.heated) return null
  const heated = f.phases.filter((p) => p.kind === 'heated' && p.temp)
  const target = Math.max(...heated.map((p) => p.temp![1]))
  const room = 25
  const heatMin = Math.round(((target - room) * 20) / 60)
  const hold = f.hold ?? 0
  const emul = f.emulsify ? 3 : 0
  const pts: TempPoint[] = [{ t: 0, c: room }, { t: heatMin, c: target }]
  let t = heatMin
  if (hold) { t += hold; pts.push({ t, c: target }) }
  const startCool = t
  if (emul) { t += emul; pts.push({ t, c: target - 3 }) }
  // Nguội: c(t) = room + (c0 - room) * exp(-k t); chọn k để về 40 °C sau khoảng 15 phút
  const c0 = pts[pts.length - 1].c
  const k = Math.log((c0 - room) / (40 - room)) / 15
  const coolPhase = f.phases.find((p) => p.kind === 'cool')
  const addAt = coolPhase?.temp ? coolPhase.temp[1] : 40
  // Phút mà đường nguội chạm nhiệt độ thêm pha nguội
  const t40 = t + Math.min(30, Math.max(1, Math.round(Math.log((c0 - room) / Math.max(1, addAt - room)) / k)))
  for (let m = 1; m <= 30; m++) pts.push({ t: t + m, c: Math.round((room + (c0 - room) * Math.exp(-k * m)) * 10) / 10 })
  const total = t + 30
  const marks: TempMark[] = [{ t: heatMin, c: target, label: `Đạt ${target} °C` }]
  if (emul) marks.push({ t: startCool, c: target, label: 'Gộp pha, nhũ hoá' })
  if (coolPhase) marks.push({ t: t40, c: addAt, label: 'Thêm pha nguội' })
  const spans = [{ from: 0, to: heatMin, label: 'Đun' }]
  if (hold) spans.push({ from: heatMin, to: heatMin + hold, label: `Giữ ${hold} phút` })
  spans.push({ from: startCool, to: total, label: 'Khuấy nhẹ, nguội dần' })
  return { points: pts, marks, spans, target, total, addAt }
}
