import type { Metadata } from 'next'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import PrintButton from '@/app/recipes/[slug]/print/PrintButton'
import Icon from '@/components/Icon'
import ConflictList from '@/components/match/ConflictList'
import { rangeOf } from '@/components/match/RankCards'
import { profileInsights, traitNeeds, type Match } from '@/lib/ingredient-match'
import { CONCERN, SKIN_TYPE, label } from '@/lib/labels'
import { loadSkin, skinQuery, type SkinParams } from '@/lib/skin-match-load'
import { RANK_GROUPS, recommendRecipes } from '@/lib/skin-rank'
import { skinConflicts } from '@/lib/skin-research'
import { SITE_URL } from '@/lib/supabase/env'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Bản đồ nguyên liệu cho làn da của bạn', robots: { index: false } }

/** Ba nhóm đầu quyết định công thức nên lấy nhiều hơn */
const perGroup = (n: number) => (n < 3 ? 8 : 5)
const GROUPS = ['hoat-chat', 'duong-am', 'dau-nen', 'chiet-xuat', 'lam-sach', 'nhu-hoa']
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const rate = (n: number | null) => (n == null ? '–' : `${n}/5`)

function Table({ items }: { items: Match[] }) {
  return (
    <table className="small skin-map-table">
      <thead><tr><th>Nguyên liệu</th><th className="num">Điểm</th><th className="num">Bít tắc</th><th className="num">Kích ứng</th><th className="num">Thường dùng</th><th>Lý do</th></tr></thead>
      <tbody>
        {items.map((m) => (
          <tr key={m.ing.id}>
            <td><strong>{m.ing.name_vi}</strong> <span className="tiny muted">{m.ing.inci}</span></td>
            <td className="num"><strong>{m.score}</strong></td>
            <td className="num">{m.comedoBasis === 'estimate' ? '~' : ''}{rate(m.comedogenic)}</td><td className="num">{rate(m.irritation)}</td><td className="num">{rangeOf(m.ing)}</td>
            <td>{[m.reason, ...m.cons, ...m.pros].join('. ')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Bản đồ nguyên liệu cá nhân hoá, dàn trang để in hoặc lưu PDF từ trình duyệt. Chỉ cho gói Pro */
export default async function SkinMapPage({ searchParams }: { searchParams: Promise<SkinParams> }) {
  const sp = await searchParams
  const { supabase, isPremium, data, saved, p, rank, avoiding } = await loadSkin(sp)
  const q = skinQuery(sp)
  const back = `/skin-match${q.size ? `?${q}` : ''}`
  if (!p) redirect('/skin-match')
  if (!isPremium) redirect(`${back}#cong-cu-pro`)

  const groups = RANK_GROUPS.filter((g) => GROUPS.includes(g.code)).sort((a, b) => GROUPS.indexOf(a.code) - GROUPS.indexOf(b.code))
  const [recipes, worst, ...best] = await Promise.all([recommendRecipes(supabase, p), rank(null, 12, true), ...groups.map((g) => rank(g.filter, 16))])
  const needs = traitNeeds(data, p)
  const names = (list: typeof needs) => list.map((n) => lower(n.label)).join('; ')
  const insight = profileInsights(p)
  const failed = !worst || best.some((b) => !b)
  return (
    <article className="skin-map">
      <div className="no-print row skin-map-bar">
        <Link className="btn secondary pill" href={back}><Icon name="arrow_back" /> Quay lại</Link>
        <PrintButton />
        <span className="small muted">Trong hộp thoại in, chọn “Lưu dưới dạng PDF”.</span>
      </div>
      {failed && <p className="notice err small no-print">Một phần dữ liệu chưa tải được. Hãy tải lại trang trước khi in.</p>}
      <header>
        <h1>Bản đồ nguyên liệu{saved ? `: ${saved.name}` : ''}</h1>
        <p><strong>{label(SKIN_TYPE, p.skin_type)}</strong>{p.concerns.length > 0 && <> · Mục tiêu: {p.concerns.map((c) => lower(label(CONCERN, c))).join(', ')}</>}{avoiding.length > 0 && <> · Cần tránh: {avoiding.map(lower).join(', ')}</>}</p>
        <p className="small"><strong>Nền nên chọn:</strong> {insight.base}. <strong>Da cần:</strong> {names(needs.filter((n) => n.weight > 0).slice(0, 5))}. <strong>Nên hạn chế:</strong> {names(needs.filter((n) => n.weight < 0).slice(-5).reverse())}.</p>
      </header>
      {groups.map((g, i) => !!best[i]?.items.length && (
        <section key={g.code}><h2>{g.name}</h2><Table items={best[i]!.items.slice(0, perGroup(i))} /></section>
      ))}
      {!!worst?.items.length && <section><h2>Nên tránh</h2><Table items={worst.items} /></section>}
      <section><h2>Xung đột hoạt chất</h2><ConflictList c={skinConflicts(p)} /></section>
      {!!recipes?.length && (
        <section>
          <h2>Công thức hợp nhất</h2>
          <ol className="small">{recipes.map((r) => <li key={r.recipe_id}><strong>{r.title_vi}</strong> ({r.match_score}/100): {SITE_URL.replace(/^https?:\/\//, '')}/recipes/{r.slug}</li>)}</ol>
        </section>
      )}
      <p className="tiny muted">OpenCosmetic, {new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}. Dấu “–” là chưa có số liệu. Gợi ý tham khảo cho người tự làm mỹ phẩm, không phải chẩn đoán. Thử trên vùng da nhỏ trước khi dùng.</p>
    </article>
  )
}
