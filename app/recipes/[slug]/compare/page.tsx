import type { Metadata } from 'next'
import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { notFound, redirect } from 'next/navigation'
import { needsRules } from '@/lib/rules'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe, type FullRecipe } from '@/lib/recipes'
import { diffFields, diffItems, diffLines } from '@/lib/compare'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'So sánh công thức' }

const pct = (x: number | null) => (x == null ? '–' : `${x.toLocaleString('vi-VN', { maximumFractionDigits: 3 })}%`)
const KIND = { added: 'Thêm', removed: 'Bỏ', changed: 'Đổi', same: '' } as const

export default async function ComparePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ with?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const { supabase, user, isPremium, isStaff, agreed } = await getViewer()
  const after = await loadRecipe(supabase, slug)
  if (!after) notFound()
  if (needsRules(after, { user, agreed })) redirect(`/recipes/${after.slug}#bang-thanh-phan`)
  const otherSlug = typeof sp.with === 'string' && sp.with ? sp.with : after.origin?.slug
  // Không có bản gốc và không chọn công thức nào thì không có gì để so: về trang công thức
  if (!otherSlug) redirect(`/recipes/${after.slug}`)
  const before = await loadRecipe(supabase, otherSlug)

  const back = <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/">Công thức</Link><span aria-hidden="true">/</span><Link href={`/recipes/${after.slug}`}>{after.title_vi}</Link><span aria-hidden="true">/</span><span>So sánh</span></nav>
  if (!before || before.id === after.id) {
    return (
      <article>
        {back}
        <header className="page-head"><h1>So sánh công thức</h1></header>
        <p className="empty-state">
          Không tìm thấy công thức để so sánh, hoặc bạn không có quyền xem công thức đó. Chọn công thức khác trong mục <Link href={`/recipes/${after.slug}#cay-phai-sinh`}>Cây phái sinh</Link>.
        </p>
      </article>
    )
  }

  const lockedOf = (r: FullRecipe) => r.visibility === 'premium' && !isPremium && !isStaff && r.author_id !== user?.id
  const locked = lockedOf(before) || lockedOf(after)
  const items = locked ? [] : diffItems(before, after)
  const fields = diffFields(before, after)
  const steps = locked ? [] : diffLines(before.steps.map((s) => s.text_vi), after.steps.map((s) => s.text_vi))
  const inci = diffLines(before.inci_label, after.inci_label)
  const changedItems = items.filter((i) => i.kind !== 'same')
  const stepChanges = steps.filter((s) => s.kind !== 'same').length
  // So sánh chi tiết thành phần, tỷ lệ, quy trình là công cụ Pro; thông số và nhãn INCI vẫn mở
  const hide = locked || !isPremium
  const name = (r: FullRecipe) => `“${r.title_vi}” (phiên bản ${r.version}, ${r.author_display})`

  return (
    <article className="compare">
      {back}
      <header className="page-head">
      <h1>So sánh công thức</h1>
      <p className="lead">
        Từ <Link href={`/recipes/${before.slug}`}>{name(before)}</Link> sang <Link href={`/recipes/${after.slug}`}>{name(after)}</Link>.{' '}
        <Link className="chip big" href={`/recipes/${before.slug}/compare?with=${after.slug}`}><Icon name="compare_arrows" /> Đảo chiều</Link>
      </p>
      <p className="muted small">
        {hide ? 'Thông số chung và nhãn INCI' : `${changedItems.length} thay đổi thành phần, ${stepChanges} dòng quy trình thêm hoặc bỏ, ${fields.length} thông số khác nhau`}.
        Tỷ lệ gộp theo nguyên liệu trên mọi pha.
      </p>
      <div className="diff-legend small"><span className="diff-added">Thêm</span><span className="diff-removed-chip">Bỏ</span><span className="diff-changed">Đổi tỷ lệ</span></div>
      </header>

      {!locked && hide && (
        <div className="card paywall">
          <strong>{changedItems.length} thay đổi thành phần và {stepChanges} dòng quy trình khác nhau.</strong>
          <p className="small">Bảng so sánh từng nguyên liệu, tỷ lệ trước và sau, pha và quy trình dành cho thành viên Pro. Thông số và nhãn INCI bên dưới vẫn xem được.</p>
          {user ? <Link className="btn pill" href="/nang-cap#goi" data-pro="history" aria-haspopup="dialog">Nâng cấp Pro</Link> : <Link className="btn pill" href={`/login?next=/recipes/${after.slug}/compare?with=${before.slug}`}>Đăng nhập</Link>}
        </div>
      )}

      {locked && (
        <div className="card paywall">
          <strong>Một trong hai là công thức Pro.</strong>
          <p className="small">Thành viên Pro xem được so sánh thành phần, tỷ lệ và quy trình.</p>
          {user ? <Link className="btn pill" href="/nang-cap#goi" data-pro="history" aria-haspopup="dialog">Nâng cấp Pro</Link> : <Link className="btn pill" href={`/login?next=/recipes/${after.slug}/compare?with=${before.slug}`}>Đăng nhập</Link>}
        </div>
      )}

      {!hide && (
        <>
          <div className="section-head"><h2>Thành phần</h2><span className="count-pill">{changedItems.length} thay đổi</span></div>
          {changedItems.length === 0 && <p className="muted">Thành phần và tỷ lệ giống nhau.</p>}
          <div className="table-wrap data-table"><table className="compare-table">
            <thead><tr><th><span className="sr-only">Thay đổi</span></th><th>Nguyên liệu</th><th className="num">Trước</th><th className="num">Sau</th><th className="num">Chênh</th><th>Pha</th></tr></thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.ingredientId} className={`diff-${i.kind}`}>
                  <td className="small">{KIND[i.kind]}</td>
                  <td>{i.name}<div className="muted small">{i.inci}</div></td>
                  <td className="num">{i.qs && i.before != null ? 'vđ' : pct(i.before)}</td>
                  <td className="num">{i.qs && i.after != null ? 'vđ' : pct(i.after)}</td>
                  <td className="num">
                    {!i.qs && i.before != null && i.after != null && i.before !== i.after
                      ? `${i.after > i.before ? '+' : ''}${pct(Math.round((i.after - i.before) * 1000) / 1000)}` : ''}
                  </td>
                  <td className="small">
                    {i.beforePhases.join() === i.afterPhases.join() ? i.afterPhases.join(', ') : `${i.beforePhases.join(', ') || '–'} → ${i.afterPhases.join(', ') || '–'}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <p className="muted small">“vđ”: vừa đủ (phần còn lại để đủ 100%).</p>
        </>
      )}

      <div className="section-head"><h2>Thông số</h2></div>
      {fields.length === 0 ? <p className="muted">Không có thông số nào khác nhau.</p> : (
        <div className="table-wrap data-table"><table className="compare-table">
          <thead><tr><th>Thông số</th><th>Trước</th><th>Sau</th></tr></thead>
          <tbody>{fields.map((f) => <tr key={f.label}><td>{f.label}</td><td>{f.before}</td><td>{f.after}</td></tr>)}</tbody>
        </table></div>
      )}

      {!hide && (
        <>
          <div className="section-head"><h2>Quy trình</h2></div>
          {stepChanges === 0 ? <p className="muted">Quy trình giống nhau.</p> : (
            <ol className="diff-lines">
              {steps.map((s, k) => <li key={k} className={`diff-${s.kind}`}><span className="diff-mark">{s.kind === 'added' ? '+' : s.kind === 'removed' ? '−' : ' '}</span>{s.text}</li>)}
            </ol>
          )}
        </>
      )}

      <div className="section-head"><h2>Nhãn thành phần (INCI)</h2></div>
      {inci.every((l) => l.kind === 'same') ? <p className="muted">Nhãn INCI giống nhau.</p> : (
        <p className="card inci-diff">
          {inci.map((l, k) => (
            <span key={k} className={`diff-${l.kind}`}>{l.kind === 'removed' ? <del>{l.text}</del> : l.kind === 'added' ? <ins>{l.text}</ins> : l.text}{k < inci.length - 1 ? ', ' : ''}</span>
          ))}
        </p>
      )}
    </article>
  )
}
