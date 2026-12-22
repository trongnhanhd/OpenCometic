/**
 * Thử ổn định nhanh tại nhà: lịch kiểm tra từng lọ và kết luận.
 *
 * Bộ mẫu chia từ một mẻ, mỗi lọ một điều kiện:
 *  - R: nhiệt độ phòng, đối chứng
 *  - C: tủ lạnh 4–8 °C (kết tinh, đặc lại, tách lớp khi lạnh)
 *  - H: tủ ấm hoặc chỗ nóng ổn định 40–45 °C (thử gia tốc: tách nhũ, oxy hoá, trôi pH)
 *  - F: đông–rã đông, 24 giờ ngăn đá rồi 24 giờ ngoài, 3 chu kỳ
 *  - L: cạnh cửa sổ có nắng, trong chai trong (nhạy sáng)
 * Đây là thử tự làm tại nhà, không thay kiểm nghiệm độ ổn định và vi sinh.
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-stability.mts).
 */

export type SampleCode = 'R' | 'C' | 'H' | 'F' | 'L'
export type Texture = 'same' | 'thinner' | 'thicker' | 'grainy'

export const SAMPLES: Record<SampleCode, { name: string; how: string; days: number[] }> = {
  R: { name: 'Phòng (đối chứng)', how: 'Để nơi khô mát, tránh nắng, 20–30 °C.', days: [1, 7, 14, 28, 56, 84] },
  C: { name: 'Tủ lạnh', how: 'Ngăn mát tủ lạnh 4–8 °C, lấy ra để về nhiệt độ phòng rồi mới xem.', days: [1, 7, 14, 28] },
  H: { name: 'Nóng 40–45 °C', how: 'Tủ ấm, máy ủ sữa chua hoặc chỗ nóng ổn định 40–45 °C; để nguội rồi mới xem.', days: [1, 3, 7, 14, 28, 56] },
  F: { name: 'Đông–rã đông', how: 'Mỗi chu kỳ: 24 giờ ngăn đá, rồi 24 giờ ngoài. Làm 3 chu kỳ.', days: [2, 4, 6] },
  L: { name: 'Ánh sáng', how: 'Chai trong, đặt cạnh cửa sổ có nắng.', days: [7, 14, 28] },
}
export const SAMPLE_CODES = Object.keys(SAMPLES) as SampleCode[]
/** Bộ mặc định khi chia mẻ: đối chứng, nóng, đông–rã đông (đủ cho đa số kem và lotion) */
export const DEFAULT_CODES: SampleCode[] = ['R', 'H', 'F']

export const TEXTURE_VI: Record<Texture, string> = { same: 'Như cũ', thinner: 'Loãng hơn', thicker: 'Đặc hơn', grainy: 'Lợn cợn, vón' }

export type StabCheck = {
  day: number
  separated: boolean
  color_changed: boolean
  smell_changed: boolean
  mold: boolean
  texture: Texture
  ph: number | null
  weight_g: number | null
}
export type StabSample = { code: SampleCode; initial_weight_g: number | null; checks: StabCheck[] }

export type Finding = {
  level: 'fail' | 'warn' | 'pass' | 'info'
  code: SampleCode | null
  title: string
  why: string
  fix: string | null
  /** gợi ý sửa trong phòng pha chế */
  lab: boolean
}

/** Số ngày từ ngày bắt đầu tới hôm nay (theo ngày, giờ UTC của chuỗi ngày). */
export function daysSince(startedOn: string, today = new Date()): number {
  const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  return Math.floor((t - Date.parse(`${startedOn}T00:00:00Z`)) / 86400000)
}

/** Các mốc ngày đã tới mà lọ chưa ghi. */
export function dueDays(code: SampleCode, done: number[], elapsed: number): number[] {
  return SAMPLES[code].days.filter((d) => d <= elapsed && !done.includes(d))
}

/** Mốc kế tiếp chưa ghi của lọ (null nếu xong). */
export function nextDay(code: SampleCode, done: number[]): number | null {
  return SAMPLES[code].days.find((d) => !done.includes(d)) ?? null
}

const vn = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('vi-VN')

/**
 * Kết luận từ các lần kiểm tra. ph0: pH đo lúc làm (nếu có).
 * Thứ tự: lỗi trước (mốc, tách lớp ở phòng), rồi cảnh báo theo điều kiện, cuối cùng là đạt / còn thiếu.
 */
export function conclude(samples: StabSample[], ph0: number | null, containsWater: boolean): Finding[] {
  const out: Finding[] = []
  const by = new Map(samples.map((s) => [s.code, s]))
  const any = (code: SampleCode, f: (c: StabCheck) => boolean) => (by.get(code)?.checks ?? []).some(f)
  const firstDay = (code: SampleCode, f: (c: StabCheck) => boolean) => (by.get(code)?.checks ?? []).filter(f).map((c) => c.day).sort((a, b) => a - b)[0]

  const moldIn = samples.filter((s) => s.checks.some((c) => c.mold)).map((s) => s.code)
  if (moldIn.length)
    out.push({
      level: 'fail', code: moldIn[0], lab: true,
      title: `Có mốc ở lọ ${moldIn.join(', ')}`,
      why: 'Hệ bảo quản không đủ mạnh hoặc mẻ bị nhiễm khi làm. Bỏ cả mẻ, không dùng tiếp.',
      fix: containsWater
        ? 'Dùng chất bảo quản phổ rộng ở liều khuyến nghị, kiểm tra pH nằm trong khoảng hiệu quả của chất bảo quản, sát khuẩn dụng cụ và chai lọ bằng cồn 70%.'
        : 'Công thức khan nhưng vẫn mốc: có thể lẫn nước khi dùng hoặc khi làm. Dùng thìa sạch, đậy kín, cân nhắc thêm chất bảo quản cho sản phẩm có thể dính nước.',
    })

  if (any('R', (c) => c.separated))
    out.push({
      level: 'fail', code: 'R', lab: true,
      title: `Tách lớp ở nhiệt độ phòng (ngày ${firstDay('R', (c) => c.separated)})`,
      why: 'Nhũ tương không bền ngay cả ở điều kiện thường.',
      fix: 'Tăng chất nhũ hoá (thường 20–25% lượng dầu), thêm chất đồng nhũ hoá như cetearyl alcohol, hoặc thêm chất làm đặc pha nước (xanthan 0,2–0,5%). Đồng hoá kỹ hơn khi trộn.',
    })
  else if (any('H', (c) => c.separated))
    out.push({
      level: 'warn', code: 'H', lab: true,
      title: `Tách lớp khi nóng (ngày ${firstDay('H', (c) => c.separated)})`,
      why: 'Nhũ tương kém bền nhiệt: dễ tách khi để trong xe, gửi hàng mùa nóng hoặc sau vài tháng.',
      fix: 'Tăng chất nhũ hoá hoặc chuyển sang hệ chịu nhiệt tốt hơn; thêm chất làm đặc pha nước; giảm lượng dầu lỏng.',
    })

  if (any('F', (c) => c.separated || c.texture === 'grainy'))
    out.push({
      level: 'warn', code: 'F', lab: true,
      title: 'Không chịu được đông–rã đông',
      why: 'Sản phẩm tách hoặc vón sau chu kỳ đông lạnh, thường do hệ nhũ hoá hoặc chất làm đặc.',
      fix: 'Thêm glycerin hoặc propanediol 3–5% (chống đông), tăng chất nhũ hoá, tránh gửi hàng lạnh.',
    })

  if (any('C', (c) => c.texture === 'grainy' || c.separated))
    out.push({
      level: 'warn', code: 'C', lab: true,
      title: 'Kết tinh hoặc tách khi lạnh',
      why: 'Bơ, sáp hoặc hoạt chất kết tinh ở nhiệt độ thấp (bơ hạt mỡ hay bị lợn cợn).',
      fix: 'Đun chảy bơ đủ lâu rồi làm nguội nhanh, giảm tỷ lệ bơ, hoặc ghi hướng dẫn bảo quản không để tủ lạnh.',
    })

  const lightOnly = any('L', (c) => c.color_changed || c.smell_changed) && !any('R', (c) => c.color_changed || c.smell_changed)
  if (lightOnly)
    out.push({
      level: 'warn', code: 'L', lab: true,
      title: 'Đổi màu hoặc mùi khi để ngoài sáng',
      why: 'Thành phần nhạy sáng (dầu thực vật, tinh dầu, vitamin) bị oxy hoá dưới ánh sáng.',
      fix: 'Dùng chai tối màu hoặc chai airless, thêm tocopherol 0,2–0,5%; ghi “tránh ánh nắng” trên nhãn.',
    })

  if (any('H', (c) => c.color_changed || c.smell_changed) || any('R', (c) => c.color_changed || c.smell_changed))
    out.push({
      level: 'warn', code: any('R', (c) => c.color_changed || c.smell_changed) ? 'R' : 'H', lab: true,
      title: 'Đổi màu hoặc mùi',
      why: 'Thường do dầu bị oxy hoá hoặc hoạt chất kém bền (vitamin C, chiết xuất).',
      fix: 'Thêm chất chống oxy hoá (tocopherol) và chất tạo phức (sodium phytate 0,1%), dùng dầu ít không bão hoà, đóng chai đầy, ít khí.',
    })

  if (any('H', (c) => c.texture === 'thinner') && !any('H', (c) => c.separated))
    out.push({
      level: 'info', code: 'H', lab: true,
      title: 'Loãng hơn khi nóng',
      why: 'Kết cấu yếu đi ở nhiệt độ cao, có thể là dấu hiệu sớm trước khi tách.',
      fix: 'Thêm chất làm đặc pha nước hoặc chất đồng nhũ hoá (cetyl, cetearyl alcohol).',
    })

  // pH trôi: so lần đo cuối với pH lúc làm (hoặc lần đo đầu)
  if (containsWater)
    for (const code of ['R', 'H'] as SampleCode[]) {
      const phs = (by.get(code)?.checks ?? []).filter((c) => c.ph !== null).sort((a, b) => a.day - b.day)
      const base = ph0 ?? phs[0]?.ph ?? null
      const last = phs[phs.length - 1]
      if (base !== null && last && last.ph !== null && Math.abs(last.ph - base) >= 0.5) {
        out.push({
          level: Math.abs(last.ph - base) >= 1 ? 'fail' : 'warn', code, lab: true,
          title: `pH trôi ${vn(base)} → ${vn(last.ph)} ở lọ ${code} (ngày ${last.day})`,
          why: 'pH thay đổi làm chất bảo quản và hoạt chất mất hiệu lực; thường do hoạt chất phân huỷ hoặc thiếu hệ đệm.',
          fix: 'Thêm hệ đệm (natri citrat với axit citric), chỉnh pH lại sau khi để ổn định 24 giờ, kiểm tra hoạt chất kém bền.',
        })
        break
      }
    }

  // Hao khối lượng
  for (const s of samples) {
    const w = s.checks.filter((c) => c.weight_g !== null).sort((a, b) => a.day - b.day)
    const last = w[w.length - 1]
    if (s.initial_weight_g && last && last.weight_g !== null) {
      const loss = ((s.initial_weight_g - last.weight_g) / s.initial_weight_g) * 100
      if (loss >= 2) {
        out.push({
          level: 'warn', code: s.code, lab: false,
          title: `Hao ${vn(loss)}% khối lượng ở lọ ${s.code} (ngày ${last.day})`,
          why: 'Nước bay hơi qua nắp hoặc thành chai, làm đặc lại và tăng nồng độ các chất.',
          fix: 'Dùng nắp có lót, chai thành dày hoặc airless; với lọ nóng, bịt màng trước khi đậy nắp.',
        })
        break
      }
    }
  }

  const problems = out.filter((f) => f.level === 'fail' || f.level === 'warn').length
  const hDays = Math.max(0, ...(by.get('H')?.checks ?? []).map((c) => c.day))
  const rDays = Math.max(0, ...(by.get('R')?.checks ?? []).map((c) => c.day))
  const fDone = by.has('F') && (by.get('F')!.checks.some((c) => c.day >= 6))
  if (!problems) {
    if (hDays >= 28 || rDays >= 56)
      out.push({
        level: 'pass', code: null, lab: false,
        title: `Đạt thử nhanh: ${hDays >= 28 ? `${hDays} ngày ở 40–45 °C` : `${rDays} ngày ở nhiệt độ phòng`}${fDone ? ', qua 3 chu kỳ đông–rã đông' : ''}`,
        why: 'Không thấy tách lớp, mốc, đổi màu mùi hay pH trôi. Theo kinh nghiệm, 4 tuần ổn định ở 40–45 °C thường tương ứng vài tháng ở nhiệt độ phòng.',
        fix: 'Đây là thử tự làm tại nhà. Muốn bán, cần kiểm nghiệm độ ổn định và thử hiệu lực bảo quản ở phòng thí nghiệm.',
      })
    else if (samples.some((s) => s.checks.length))
      out.push({
        level: 'info', code: null, lab: false,
        title: 'Chưa thấy vấn đề',
        why: `Đã theo dõi tới ngày ${Math.max(hDays, rDays)}. Cần ít nhất 28 ngày ở lọ nóng (hoặc 56 ngày ở lọ phòng) mới kết luận được.`,
        fix: null,
      })
  }
  const order = { fail: 0, warn: 1, info: 2, pass: 3 }
  return out.sort((a, b) => order[a.level] - order[b.level])
}

/** Tóm tắt một lần kiểm tra lọ. */
export function stabSummary(c: StabCheck): string {
  const issues = [c.mold && 'có mốc', c.separated && 'tách lớp', c.color_changed && 'đổi màu', c.smell_changed && 'đổi mùi', c.texture !== 'same' && TEXTURE_VI[c.texture].toLowerCase()].filter(Boolean)
  const extra = [c.ph !== null ? `pH ${vn(c.ph, 2)}` : '', c.weight_g !== null ? `${vn(c.weight_g, 2)} g` : ''].filter(Boolean)
  return [issues.length ? issues.join(', ') : 'ổn định', ...extra].join(' · ')
}
