/**
 * Lịch dùng hoạt chất và theo dõi thay đổi của da.
 *
 * Xếp các mục đang dùng vào lịch tuần (sáng / tối), giãn theo số lần mỗi tuần, tách những cặp
 * không nên dùng chung một buổi, và đề nghị chu kỳ tăng dần cho chất dễ kích ứng.
 * Phần theo dõi so điểm da trước và sau ngày bắt đầu mỗi hoạt chất để thấy chất nào hợp, chất nào không.
 *
 * Quy ước lịch là thực hành chăm sóc da phổ biến (vitamin C buổi sáng, retinoid buổi tối, axit tẩy da chết
 * không dùng chung buổi với retinoid, tăng dần tần suất cho da quen), không thay cho ý kiến bác sĩ da liễu.
 */
import { ACTIVES, CONFLICTS, type ProfileInput } from './skin-research.ts'

export type Slot = 'morning' | 'evening' | 'both'
export const SLOT: Record<Slot, string> = { morning: 'Sáng', evening: 'Tối', both: 'Cả hai buổi' }
export const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
export const SYMPTOM: Record<string, string> = {
  dryness: 'Khô căng', stinging: 'Châm chích', redness: 'Đỏ', breakout: 'Nổi mụn',
  peeling: 'Bong tróc', oiliness: 'Nhiều dầu', itch: 'Ngứa',
}
export const RATING: Record<number, string> = { 1: 'Rất tệ', 2: 'Tệ hơn', 3: 'Như thường', 4: 'Tốt hơn', 5: 'Rất tốt' }

export type RoutineItem = {
  id: string
  profile_id: string
  ingredient_id: string | null
  label: string
  pct: number | null
  slot: Slot
  times_per_week: number
  started_on: string
  stopped_on: string | null
  note: string | null
}
export type CheckIn = { id: string; profile_id: string; logged_on: string; rating: number; symptoms: string[]; note: string | null }

/** Hoạt chất mạnh: dùng thưa, tăng dần, không chồng nhau trong một buổi */
const STRONG = new Set([
  'ing_retinol', 'ing_lactic_acid', 'ing_salicylic_acid', 'ing_ascorbic_acid', 'ing_gluconolactone', 'ing_urea',
])
/** Hoạt chất chỉ nên dùng buổi sáng (chống oxy hoá) hay buổi tối (dễ hỏng vì nắng) */
export const MORNING_ONLY = new Set(['ing_ascorbic_acid', 'ing_tocopherol', 'ing_green_tea'])
export const EVENING_ONLY = new Set(['ing_retinol', 'ing_lactic_acid', 'ing_salicylic_acid', 'ing_gluconolactone'])

/** Buổi nên dùng cho một nguyên liệu, để gợi ý sẵn khi thêm vào lịch */
export function bestSlot(id: string | null): Slot {
  if (!id) return 'evening'
  if (MORNING_ONLY.has(id)) return 'morning'
  if (EVENING_ONLY.has(id)) return 'evening'
  return 'both'
}
/** Số lần mỗi tuần nên bắt đầu */
export function bestTimes(id: string | null, sensitivity: string): number {
  if (!id) return 7
  const irr = ACTIVES[id]?.irritancy ?? 0
  if (STRONG.has(id) || irr >= 1) return sensitivity === 'high' ? 2 : irr >= 2 ? 2 : 3
  return 7
}

export const isStrong = (it: RoutineItem) => !!it.ingredient_id && (STRONG.has(it.ingredient_id) || (ACTIVES[it.ingredient_id]?.irritancy ?? 0) >= 1)
const clash = (a: string | null, b: string | null) =>
  !!a && !!b && CONFLICTS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))

export const active = (it: RoutineItem, today = new Date()) =>
  !it.stopped_on || new Date(it.stopped_on) >= new Date(today.toISOString().slice(0, 10))

const dayOf = (iso: string) => Math.floor(new Date(`${iso}T00:00:00Z`).getTime() / 86400000)
export const daysSince = (iso: string, today = new Date()) => Math.max(0, Math.floor(today.getTime() / 86400000) - dayOf(iso))

/** Rải n buổi trong tuần cho đều, bắt đầu lệch theo offset để hai chất không trùng ngày */
function spread(n: number, offset: number): number[] {
  if (n >= 7) return [0, 1, 2, 3, 4, 5, 6]
  const out: number[] = []
  for (let k = 0; k < n; k++) out.push(Math.round((k * 7) / n + offset) % 7)
  return [...new Set(out)].sort((a, b) => a - b)
}

export type Placed = { item: RoutineItem; label: string; strong: boolean; days: number[]; slot: 'morning' | 'evening' }
export type Week = { day: number; morning: Placed[]; evening: Placed[] }[]

/**
 * Xếp lịch tuần: chất mạnh xếp trước và tránh trùng ngày với chất xung khắc,
 * chất dịu rải đều phần còn lại. Mỗi mục "cả hai buổi" xuất hiện ở cả sáng và tối.
 */
export function weekPlan(items: RoutineItem[]): Week {
  const week: Week = DAYS.map((_, day) => ({ day, morning: [], evening: [] }))
  const order = [...items.filter(isStrong), ...items.filter((i) => !isStrong(i))]
  let offset = 0
  for (const it of order) {
    const slots: ('morning' | 'evening')[] = it.slot === 'both' ? ['morning', 'evening'] : [it.slot]
    for (const slot of slots) {
      const want = it.slot === 'both' ? Math.min(7, it.times_per_week) : it.times_per_week
      let days = spread(Math.min(7, want), offset)
      if (isStrong(it) && days.length < 7) {
        // Tránh ngày đã có chất xung khắc trong cùng buổi
        const busy = new Set(week.flatMap((d) => (d[slot].some((p) => clash(p.item.ingredient_id, it.ingredient_id)) ? [d.day] : [])))
        if (busy.size) {
          const free = [0, 1, 2, 3, 4, 5, 6].filter((d) => !busy.has(d))
          if (free.length >= days.length) days = free.slice(0, days.length)
        }
      }
      const placed: Placed = { item: it, label: it.label, strong: isStrong(it), days, slot }
      for (const d of days) week[d][slot].push(placed)
    }
    offset = (offset + 2) % 7
  }
  return week
}

export type RoutineNote = { level: 'serious' | 'warning' | 'info' | 'good'; text: string; fix?: string }

/** Chu kỳ tăng dần cho một chất dễ kích ứng, theo số tuần đã dùng */
export function ramp(it: RoutineItem, today = new Date()): { now: string; next: string } | null {
  if (!isStrong(it)) return null
  const weeks = Math.floor(daysSince(it.started_on, today) / 7)
  if (weeks < 2) return { now: 'Tuần 1–2: 2 lần/tuần', next: 'Tuần 3–4 tăng lên 3 lần/tuần nếu da không rát' }
  if (weeks < 4) return { now: 'Tuần 3–4: 3 lần/tuần', next: 'Từ tuần 5 có thể dùng cách ngày' }
  if (weeks < 8) return { now: 'Từ tuần 5: cách ngày', next: 'Da quen rồi thì giữ nguyên, không cần tăng thêm' }
  return { now: 'Đã dùng trên 8 tuần, da đã quen', next: 'Giữ tần suất hiện tại, đổi chất khác chỉ khi cần' }
}

/** Đánh giá lịch: trùng chất xung khắc, thêm nhiều chất mới cùng lúc, thiếu chống nắng… */
export function routineNotes(p: ProfileInput, items: RoutineItem[], today = new Date()): RoutineNote[] {
  const out: RoutineNote[] = []
  const live = items.filter((i) => active(i, today))
  if (!live.length) return out
  const week = weekPlan(live)
  const strong = live.filter(isStrong)

  for (const d of week) {
    for (const slot of ['morning', 'evening'] as const) {
      const list = d[slot]
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          if (clash(list[i].item.ingredient_id, list[j].item.ingredient_id)) {
            out.push({
              level: 'warning',
              text: `${DAYS[d.day]} buổi ${SLOT[slot].toLowerCase()} có cả ${list[i].label} và ${list[j].label}, hai chất này không nên dùng chung một buổi.`,
              fix: 'Giảm số lần mỗi tuần của một trong hai, hoặc chuyển một chất sang buổi khác.',
            })
          }
        }
      }
      if (list.filter((x) => x.strong).length >= 3) {
        out.push({ level: 'warning', text: `${DAYS[d.day]} buổi ${SLOT[slot].toLowerCase()} có ${list.filter((x) => x.strong).length} hoạt chất mạnh cùng lúc: da dễ quá tải.`, fix: 'Giữ tối đa hai chất mạnh một buổi, phần còn lại chuyển sang ngày khác.' })
      }
    }
  }

  const fresh = live.filter((i) => daysSince(i.started_on, today) < 14 && isStrong(i))
  if (fresh.length >= 2) {
    out.push({ level: 'warning', text: `Mới thêm ${fresh.length} hoạt chất mạnh trong 2 tuần (${fresh.map((f) => f.label).join(', ')}): có phản ứng cũng khó biết do chất nào.`, fix: 'Giữ lại một chất, chất kia bắt đầu sau 2–4 tuần.' })
  }
  for (const it of strong) {
    const r = ramp(it, today)
    const weeks = Math.floor(daysSince(it.started_on, today) / 7)
    if (r && weeks < 4 && it.times_per_week > (weeks < 2 ? 2 : 3)) {
      out.push({ level: 'warning', text: `${it.label} mới dùng ${weeks < 1 ? 'dưới 1' : weeks} tuần nhưng đã ${it.times_per_week} lần/tuần.`, fix: `${r.now}; ${r.next.toLowerCase()}.` })
    }
  }
  const sunscreen = live.some((i) => /chống nắng|spf|sunscreen/i.test(i.label))
  if (strong.length && !sunscreen) {
    out.push({ level: 'info', text: 'Lịch có hoạt chất mạnh nhưng chưa ghi kem chống nắng buổi sáng.', fix: 'Thêm một mục "Kem chống nắng SPF 30+" buổi sáng, 7 lần/tuần. Không tự pha kem chống nắng tại nhà.' })
  }
  if (p.pregnant_or_nursing && live.some((i) => i.ingredient_id && ACTIVES[i.ingredient_id]?.pregnancy === 'avoid')) {
    out.push({ level: 'serious', text: 'Lịch có chất không dùng khi mang thai hoặc cho con bú.', fix: 'Dừng chất đó và hỏi bác sĩ trước khi dùng lại.' })
  }
  if (p.sensitivity === 'high' && strong.some((i) => i.times_per_week > 3)) {
    out.push({ level: 'warning', text: 'Da rất dễ kích ứng mà có chất mạnh dùng trên 3 lần mỗi tuần.', fix: 'Hạ về 2–3 lần/tuần và theo dõi 2 tuần trước khi tăng.' })
  }
  if (!out.length) out.push({ level: 'good', text: 'Lịch hiện tại hợp lý: không có cặp xung khắc, tần suất vừa với hồ sơ.' })
  return out
}

// ---------------------------------------------------------------------------
// Theo dõi thay đổi
// ---------------------------------------------------------------------------
export type Trend = {
  points: { date: string; rating: number; symptoms: string[]; note: string | null }[]
  /** Trung bình 14 ngày gần nhất và 14 ngày trước đó */
  recent: number | null
  earlier: number | null
  delta: number | null
  topSymptoms: { code: string; label: string; count: number }[]
  /** Mỗi hoạt chất: điểm trung bình 14 ngày trước và sau ngày bắt đầu */
  effects: { id: string; label: string; before: number | null; after: number | null; delta: number | null; days: number }[]
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : null)

export function trend(checkIns: CheckIn[], items: RoutineItem[], today = new Date()): Trend {
  const points = [...checkIns]
    .sort((a, b) => a.logged_on.localeCompare(b.logged_on))
    .map((c) => ({ date: c.logged_on, rating: c.rating, symptoms: c.symptoms, note: c.note }))
  const since = (n: number) => points.filter((p) => daysSince(p.date, today) < n)
  const recent = avg(since(14).map((p) => p.rating))
  const earlier = avg(points.filter((p) => { const d = daysSince(p.date, today); return d >= 14 && d < 28 }).map((p) => p.rating))
  const counts = new Map<string, number>()
  for (const p of since(28)) for (const s of p.symptoms) counts.set(s, (counts.get(s) ?? 0) + 1)
  const effects = items.map((it) => {
    const start = dayOf(it.started_on)
    const before = avg(points.filter((p) => dayOf(p.date) < start && dayOf(p.date) >= start - 14).map((p) => p.rating))
    const after = avg(points.filter((p) => dayOf(p.date) >= start && dayOf(p.date) < start + 14).map((p) => p.rating))
    return {
      id: it.id, label: it.label, before, after,
      delta: before != null && after != null ? Math.round((after - before) * 10) / 10 : null,
      days: daysSince(it.started_on, today),
    }
  })
  return {
    points, recent, earlier,
    delta: recent != null && earlier != null ? Math.round((recent - earlier) * 10) / 10 : null,
    topSymptoms: [...counts.entries()].map(([code, count]) => ({ code, label: SYMPTOM[code] ?? code, count })).sort((a, b) => b.count - a.count).slice(0, 4),
    effects,
  }
}
