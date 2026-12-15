/**
 * Kiểm tra lời quảng cáo (công dụng ghi trên nhãn) theo bộ quy tắc claim_rules trong CSDL.
 *
 * Năm loại quy tắc:
 *  - drug: từ ngữ mang tính chữa bệnh, mỹ phẩm không được dùng (lỗi)
 *  - needs_evidence: lời khẳng định cần bằng chứng thử nghiệm hoặc không được dùng cho đồ tự làm
 *  - needs_active: công dụng cần có nguyên liệu tương ứng trong công thức (theo chức năng hoặc mã nguyên liệu)
 *  - free_from: lời "không chứa …" nhưng công thức lại có chất thuộc nhóm đó
 *  - named_ingredient: nêu tên nguyên liệu trong lời quảng cáo nhưng tỷ lệ quá thấp
 *
 * Mẫu (pattern) là biểu thức chính quy không phân biệt hoa thường, dùng được cả trên PostgreSQL (~*) lẫn JavaScript.
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-label.mts).
 */

export type ClaimKind = 'drug' | 'needs_evidence' | 'needs_active' | 'free_from' | 'named_ingredient'
export type ClaimRule = {
  id: string
  kind: ClaimKind
  pattern: string | null
  severity: 'error' | 'warn'
  message_vi: string
  fix_vi: string | null
  needs_functions: string[]
  needs_ingredient_ids: string[]
  min_pct: number | null
}
export type ClaimItem = {
  name: string
  /** tên khác để dò trong lời quảng cáo (tên tiếng Việt, tên thường gọi) */
  aliases?: string[]
  pct: number | null
  functions: string[]
  ingredientId?: string | null
  typicalMin?: number | null
}
export type ClaimHit = {
  ruleId: string
  level: 'error' | 'warn' | 'ok'
  phrase: string
  text: string
  fix: string | null
}

export const CLAIM_RULE_SELECT = 'id, kind, pattern, severity, message_vi, fix_vi, needs_functions, needs_ingredient_ids, min_pct'
export const MAX_CLAIM = 500

const fold = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim()

const fmt = (n: number) => (Math.round(n * 100) / 100).toLocaleString('vi-VN')

function compile(p: string): RegExp | null {
  try {
    return new RegExp(p, 'iu')
  } catch {
    return null
  }
}

/** Đối chiếu lời quảng cáo với bộ quy tắc và thành phần công thức. Lỗi xếp trước, rồi cảnh báo, rồi các mục đạt. */
export function checkClaims(text: string, rules: ClaimRule[], items: ClaimItem[]): ClaimHit[] {
  const t = (text ?? '').normalize('NFC').slice(0, MAX_CLAIM)
  if (!t.trim()) return []
  const out: ClaimHit[] = []
  const hasFn = (fns: string[]) => items.filter((i) => i.functions.some((f) => fns.includes(f)))
  const hasId = (ids: string[]) => items.filter((i) => i.ingredientId && ids.includes(i.ingredientId))

  for (const r of rules) {
    if (r.kind === 'named_ingredient') {
      const ft = ` ${fold(t)} `
      const trigger = r.pattern ? compile(r.pattern)?.test(t) ?? false : true
      if (!trigger) continue
      for (const it of items) {
        const names = [it.name, ...(it.aliases ?? [])].map(fold).filter((n) => n.length >= 4)
        const hit = names.find((n) => ft.includes(` ${n} `))
        if (!hit || it.pct == null) continue
        const floor = it.typicalMin ?? r.min_pct ?? 0.1
        if (it.pct < floor)
          out.push({
            ruleId: r.id,
            level: r.severity,
            phrase: it.name,
            text: `${r.message_vi} ${it.name} chỉ khoảng ${fmt(it.pct)}%, thấp hơn mức thường dùng ${fmt(floor)}%.`,
            fix: r.fix_vi,
          })
      }
      continue
    }
    const re = r.pattern ? compile(r.pattern) : null
    const m = re ? t.match(re) : null
    if (!m) continue
    const phrase = m[0]
    if (r.kind === 'drug' || r.kind === 'needs_evidence') {
      out.push({ ruleId: r.id, level: r.severity, phrase, text: r.message_vi, fix: r.fix_vi })
    } else if (r.kind === 'needs_active') {
      const support = [...hasFn(r.needs_functions), ...hasId(r.needs_ingredient_ids)]
      if (support.length)
        out.push({ ruleId: r.id, level: 'ok', phrase, text: `Có nguyên liệu hỗ trợ: ${[...new Set(support.map((s) => s.name))].slice(0, 4).join(', ')}.`, fix: null })
      else out.push({ ruleId: r.id, level: r.severity, phrase, text: r.message_vi, fix: r.fix_vi })
    } else if (r.kind === 'free_from') {
      const bad = hasFn(r.needs_functions)
      if (bad.length)
        out.push({ ruleId: r.id, level: r.severity, phrase, text: `${r.message_vi} Công thức có: ${bad.map((b) => b.name).slice(0, 4).join(', ')}.`, fix: r.fix_vi })
    }
  }
  const order = { error: 0, warn: 1, ok: 2 }
  return out.sort((a, b) => order[a.level] - order[b.level])
}

/** Có lỗi chặn (lời chữa bệnh…) hay không: dùng để chặn in nhãn / hồ sơ PIF. */
export const claimBlocks = (hits: ClaimHit[]) => hits.some((h) => h.level === 'error')
