/**
 * Sinh phần dữ liệu SQL (bộ tên, giới hạn cộng dồn) cho chặn xuất bản từ lib/hazards.ts,
 * để quy tắc trên web và trong cơ sở dữ liệu luôn giống nhau.
 *   npx tsx scripts/gen-hazard-sql.ts > /tmp/hazard-data.sql
 */
import {
  ANTIFUNGAL_NAMES, FORMALDEHYDE_NAMES, FORMALDEHYDE_RELEASERS_NAMES, HYDROQUINONE_NAMES, NITROSATING_NAMES, SUM_RULES, COMBO_RULES, norm,
} from '../lib/hazards'

const q = (s: string) => `'${s.replace(/'/g, "''")}'`
const sets: [string, string[]][] = [
  ['nitrosating', NITROSATING_NAMES],
  ['formaldehyde_releaser', FORMALDEHYDE_RELEASERS_NAMES],
  ['formaldehyde', FORMALDEHYDE_NAMES],
  ['hydroquinone', HYDROQUINONE_NAMES],
  ['antifungal', ANTIFUNGAL_NAMES],
]
const out: string[] = []
out.push('insert into public.hazard_name_sets (set_id, inci_key, inci_name) values')
out.push(sets.flatMap(([id, names]) => names.map((n) => `  (${q(id)}, ${q(norm(n))}, ${q(n)})`)).join(',\n') + '\non conflict do nothing;\n')
out.push('insert into public.hazard_combo_rules (id, level, title_vi, basis) values')
out.push(COMBO_RULES.map((r) => `  (${q(r.id)}, ${q(r.level)}, ${q(r.title)}, ${q(r.basis)})`).join(',\n') + '\non conflict (id) do update set level = excluded.level, title_vi = excluded.title_vi, basis = excluded.basis;\n')
out.push('insert into public.hazard_sum_rules (id, title_vi, unit_vi, fail_leave_on, fail_rinse_off, single_counts, soft_only, limit_text_vi, basis) values')
out.push(
  SUM_RULES.map((r) => {
    const lo = r.limit('leave_on').fail, ro = r.limit('rinse_off').fail
    const num = (n: number) => (Number.isFinite(n) ? String(n) : 'null')
    return `  (${q(r.id)}, ${q(r.title)}, ${q(r.unit)}, ${num(lo)}, ${num(ro)}, ${!!r.singleCounts}, ${!!r.softOnly}, ${q(r.limitText)}, ${q(r.basis)})`
  }).join(',\n') + '\non conflict (id) do nothing;\n',
)
out.push('insert into public.hazard_sum_members (rule_id, inci_key, inci_name, factor) values')
out.push(SUM_RULES.flatMap((r) => Object.entries(r.members).map(([n, f]) => `  (${q(r.id)}, ${q(norm(n))}, ${q(n)}, ${f})`)).join(',\n') + '\non conflict do nothing;\n')
console.log(out.join('\n'))
