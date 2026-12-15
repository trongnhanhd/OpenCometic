/**
 * "Việc đang dở" trong vòng nghiên cứu: Ý tưởng → Pha → Công thức → Làm và thử → so nguồn → cải tiến.
 * Gom từ sổ nguồn, nhật ký mẻ, nguồn của mẻ và tủ nguyên liệu thành danh sách việc nên làm tiếp, xếp theo mức gấp.
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-research-todo.mts).
 */

export type TodoSource = { id: number; name: string; stage: string; ingredient_id: string | null }
export type TodoMake = { id: number; made_on: string; recipe: { slug: string; title_vi: string } | null }
export type TodoCheck = { make_id: number; week: number; separated: boolean; mold: boolean; smell_changed: boolean; color_changed: boolean }
export type TodoUse = { make_id: number; source_id: number | null }
export type TodoPantry = { ingredient_id: string; name: string; expires_on: string | null }

export type Todo = { key: string; level: 'urgent' | 'next' | 'idea'; text: string; href: string; action: string }

const WEEKS = [1, 4, 12]
const DAY = 86400000
const days = (from: string, today: Date) => Math.floor((today.getTime() - new Date(`${from}T00:00:00Z`).getTime()) / DAY)
const vnDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })
const title = (m: TodoMake) => `${m.recipe?.title_vi ?? 'Mẻ'} (${vnDay(m.made_on)})`

export function researchTodos(
  d: { sources: TodoSource[]; makes: TodoMake[]; checks: TodoCheck[]; uses: TodoUse[]; pantry: TodoPantry[] },
  today = new Date(),
): Todo[] {
  const out: Todo[] = []
  const checksOf = (id: number) => d.checks.filter((c) => c.make_id === id)
  const bad = (id: number) => checksOf(id).some((c) => c.mold || c.separated)

  // 1. Mẻ tới hạn kiểm tra tuần 1, 4, 12
  for (const m of d.makes) {
    const n = days(m.made_on, today)
    const due = WEEKS.filter((w) => n >= w * 7 && !checksOf(m.id).some((c) => c.week === w))
    if (due.length) out.push({ key: `due-${m.id}`, level: 'urgent', text: `${title(m)}: tới hạn ghi nhật ký tuần ${due.join(', ')}`, href: `/my/batches/${m.id}#nhat-ky`, action: 'Ghi nhật ký' })
  }

  // 2. Mẻ hỏng (mốc, tách lớp) mà chưa làm lại công thức đó sau ngày hỏng → cải tiến
  for (const m of d.makes) {
    if (!m.recipe || !bad(m.id)) continue
    const redone = d.makes.some((x) => x.id !== m.id && x.recipe?.slug === m.recipe!.slug && x.made_on > m.made_on)
    if (!redone) out.push({ key: `fix-${m.id}`, level: 'urgent', text: `${title(m)} bị ${checksOf(m.id).some((c) => c.mold) ? 'mốc' : 'tách lớp'}: sửa công thức rồi làm lại`, href: `/lab?recipe=${encodeURIComponent(m.recipe.slug)}`, action: 'Sửa trong phòng pha chế' })
  }

  // 3. Nguyên liệu trong tủ đã hết hạn
  const expired = d.pantry.filter((p) => p.expires_on && days(p.expires_on, today) > 0)
  if (expired.length) out.push({ key: 'expired', level: 'urgent', text: `Tủ có ${expired.length} nguyên liệu quá hạn: ${expired.slice(0, 3).map((p) => p.name).join(', ')}${expired.length > 3 ? '…' : ''}`, href: '/my/pantry#chi-tiet', action: 'Xem tủ' })

  // 4. Mẻ trong 90 ngày chưa ghi nguồn nguyên liệu
  const noSrc = d.makes.filter((m) => m.recipe && days(m.made_on, today) <= 90 && !d.uses.some((u) => u.make_id === m.id))
  for (const m of noSrc.slice(0, 3))
    out.push({ key: `src-${m.id}`, level: 'next', text: `${title(m)}: chưa ghi nguyên liệu lấy từ nguồn nào`, href: `/my/batches/${m.id}#nguon-nguyen-lieu`, action: 'Ghi nguồn' })

  // 5. Nguồn đang thử đã ổn qua tuần 4 ở mọi mẻ dùng nó → chuyển sang "đang dùng"
  for (const s of d.sources.filter((x) => x.stage === 'testing')) {
    const ms = d.uses.filter((u) => u.source_id === s.id).map((u) => u.make_id)
    if (ms.length && ms.every((id) => !bad(id) && checksOf(id).some((c) => c.week >= 4)))
      out.push({ key: `promote-${s.id}`, level: 'next', text: `“${s.name}” ổn qua tuần 4 ở ${ms.length} mẻ: có thể chuyển sang Đang dùng`, href: `/my/sources#nguon-${s.id}`, action: 'Cập nhật' })
  }

  // 6. Nguồn đang tìm hiểu chưa có mẻ nào → mua thử hoặc làm mẻ đầu
  for (const s of d.sources.filter((x) => x.stage === 'researching' && !d.uses.some((u) => u.source_id === x.id)).slice(0, 3)) {
    const href = s.ingredient_id
      ? `/shopping?d=${encodeURIComponent(`${s.ingredient_id.replace(/^ing_/, '')}:100`)}&dg=30&dn=${encodeURIComponent(`Mua thử: ${s.name}`)}&own=0`
      : `/my/sources#nguon-${s.id}`
    out.push({ key: `try-${s.id}`, level: 'idea', text: `“${s.name}” đang tìm hiểu, chưa thử mẻ nào`, href, action: s.ingredient_id ? 'Mua thử' : 'Nối với thư viện' })
  }

  const rank = { urgent: 0, next: 1, idea: 2 }
  return out.sort((a, b) => rank[a.level] - rank[b.level])
}
