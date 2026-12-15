import type { Metadata } from 'next'
import Link from 'next/link'
import { trayString } from '@/lib/tray'
import { Fragment, type ReactNode } from 'react'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import { ING_ORIGIN, ING_PHASE, avg, doseRange, fnLabel, type LibraryIngredient, type ReviewStats } from '@/lib/ingredients'
import { PRICE_STAT_SELECT, cheapestByIngredient, per100g, type PriceStat } from '@/lib/suppliers'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'So sánh nguyên liệu',
  description: 'Đặt 2–4 nguyên liệu mỹ phẩm cạnh nhau: chức năng, liều dùng, pha, giới hạn pháp lý, chỉ số bít tắc, cảnh báo, đánh giá và giá.',
}

const MAX = 4
type Limit = { ingredient_id: string; jurisdiction: string; product_type: string | null; max_pct: number | null }
type Warn = { target_id: string; severity: string; status: string }

export default async function CompareIngredientsPage({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  const sp = await searchParams
  const raw = Array.isArray(sp.id) ? sp.id : sp.id ? [sp.id] : []
  const ids = [...new Set(raw.filter((x) => /^[\w-]{1,80}$/.test(x)))].slice(0, MAX)
  const { supabase } = await getViewer()

  const { data: optData } = await supabase.from('ingredients').select('id, name_vi').eq('status', 'approved').order('name_vi')
  const options = (optData ?? []) as { id: string; name_vi: string }[]

  const [{ data: ingData }, { data: limitData }, { data: regionData }, { data: traitData }, { data: warnData }, { data: statData }, { data: priceData }, { data: sellerData }, { data: usedData }] = ids.length
    ? await Promise.all([
        supabase.from('ingredients').select('id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids').in('id', ids).eq('status', 'approved'),
        supabase.from('regulatory_limits').select('ingredient_id, jurisdiction, product_type, max_pct').in('ingredient_id', ids),
        supabase.from('legal_regions').select('code, name_vi'),
        supabase.from('ingredient_skin_traits').select('ingredient_id, traits, comedogenic').in('ingredient_id', ids),
        supabase.from('safety_warnings').select('target_id, severity, status').eq('scope', 'ingredient').in('target_id', ids),
        supabase.from('ingredient_review_stats').select('ingredient_id, review_count, avg_stars, avg_quality, avg_ease, avg_scent').in('ingredient_id', ids),
        supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).in('ingredient_id', ids),
        supabase.from('supplier_ingredients').select('ingredient_id').in('ingredient_id', ids),
        supabase.from('recipe_items').select('ingredient_id, recipe:recipes(slug, status, visibility)').in('ingredient_id', ids).limit(1000),
      ])
    : Array.from({ length: 9 }, () => ({ data: [] as unknown[] }))

  const byId = new Map(((ingData ?? []) as LibraryIngredient[]).map((i) => [i.id, i]))
  const cols = ids.map((id) => byId.get(id)).filter((x): x is LibraryIngredient => !!x)
  const region = new Map(((regionData ?? []) as { code: string; name_vi: string }[]).map((r) => [r.code, r.name_vi]))
  const limits = (limitData ?? []) as Limit[]
  const traits = new Map(((traitData ?? []) as { ingredient_id: string; traits: string[]; comedogenic: number | null }[]).map((t) => [t.ingredient_id, t]))
  const warns = ((warnData ?? []) as Warn[]).filter((w) => w.status === 'approved')
  const stats = new Map(((statData ?? []) as ReviewStats[]).map((s) => [s.ingredient_id, s]))
  const cheapest = cheapestByIngredient((priceData ?? []) as PriceStat[])
  const sellers = new Map<string, number>()
  for (const r of (sellerData ?? []) as { ingredient_id: string }[]) sellers.set(r.ingredient_id, (sellers.get(r.ingredient_id) ?? 0) + 1)
  const used = new Map<string, Set<string>>()
  for (const u of (usedData ?? []) as unknown as { ingredient_id: string; recipe: { slug: string; status: string; visibility: string } | null }[]) {
    if (!u.recipe || u.recipe.status !== 'published' || u.recipe.visibility === 'exclusive') continue
    const s = used.get(u.ingredient_id) ?? new Set<string>()
    s.add(u.recipe.slug)
    used.set(u.ingredient_id, s)
  }

  // Giá trị nổi bật: rẻ nhất, đánh giá cao nhất, bít tắc thấp nhất
  const pick = (vals: (number | null | undefined)[], better: 'min' | 'max') => {
    const xs = vals.filter((v): v is number => v != null)
    if (xs.length < 2) return null
    return better === 'min' ? Math.min(...xs) : Math.max(...xs)
  }
  const bestPrice = pick(cols.map((c) => cheapest.get(c.id)?.vndPerG), 'min')
  const bestStars = pick(cols.map((c) => (stats.get(c.id)?.review_count ? Number(stats.get(c.id)!.avg_stars) : null)), 'max')
  const bestComedo = pick(cols.map((c) => traits.get(c.id)?.comedogenic), 'min')
  const sharedFns = cols.length > 1 ? cols[0].functions.filter((f) => cols.every((c) => c.functions.includes(f))) : []

  const dash = <span className="muted">—</span>
  const rows: { label: string; cell: (i: LibraryIngredient) => ReactNode }[] = [
    { label: 'Tên INCI', cell: (i) => <span className="mono small">{i.inci_name}</span> },
    { label: 'Chức năng', cell: (i) => (i.functions.length ? <span className="chips">{i.functions.map((f) => <span key={f} className={`chip${sharedFns.includes(f) ? ' mint' : ''}`}>{fnLabel(f)}</span>)}</span> : dash) },
    { label: 'Liều thường dùng', cell: (i) => <span className="mono">{doseRange(i.typical_use_min, i.typical_use_max) || '—'}</span> },
    { label: 'Pha thêm vào', cell: (i) => (i.phase_hint ? ING_PHASE[i.phase_hint] ?? i.phase_hint : dash) },
    { label: 'Nguồn gốc', cell: (i) => (i.origin ? ING_ORIGIN[i.origin] ?? i.origin : dash) },
    { label: 'Thuần chay', cell: (i) => (i.is_vegan ? <span className="chip mint">Có</span> : <span className="chip">Không</span>) },
    { label: 'Chất gây dị ứng', cell: (i) => (i.allergens.length ? <span className="small">{i.allergens.join(', ')}</span> : <span className="small muted">Không ghi nhận</span>) },
    {
      label: 'Giới hạn pháp lý',
      cell: (i) => {
        const ls = limits.filter((l) => l.ingredient_id === i.id)
        if (!ls.length) return <span className="small muted">Không có giới hạn riêng</span>
        return (
          <ul className="tight-list small m-0">
            {ls.slice(0, 4).map((l, k) => (
              <li key={k}>
                {region.get(l.jurisdiction) ?? l.jurisdiction}: {l.max_pct != null ? <span className="mono">≤ {l.max_pct}%</span> : 'có quy định'}
                {l.product_type && l.product_type !== 'all' ? <span className="muted"> ({l.product_type === 'leave_on' ? 'lưu trên da' : 'rửa trôi'})</span> : null}
              </li>
            ))}
            {ls.length > 4 && <li className="muted">và {ls.length - 4} quy định khác</li>}
          </ul>
        )
      },
    },
    {
      label: 'Chỉ số bít tắc',
      cell: (i) => {
        const c = traits.get(i.id)?.comedogenic
        return c == null ? dash : <span className={`mono${c === bestComedo ? ' cmp-best' : ''}`}>{c}/5</span>
      },
    },
    {
      label: 'Cảnh báo an toàn',
      cell: (i) => {
        const w = warns.filter((x) => x.target_id === i.id)
        if (!w.length) return <span className="small muted">Không có</span>
        const danger = w.filter((x) => x.severity === 'danger').length
        return <span className={`chip${danger ? ' danger' : ''}`}>{w.length} cảnh báo{danger ? `, ${danger} nguy hiểm` : ''}</span>
      },
    },
    {
      label: 'Đánh giá',
      cell: (i) => {
        const s = stats.get(i.id)
        if (!s?.review_count) return <span className="small muted">Chưa có</span>
        return <span className={`mono${Number(s.avg_stars) === bestStars ? ' cmp-best' : ''}`}>★ {avg(s.avg_stars)} <span className="muted">({s.review_count})</span></span>
      },
    },
    {
      label: 'Giá rẻ nhất / 100 g',
      cell: (i) => {
        const c = cheapest.get(i.id)
        const n = sellers.get(i.id) ?? 0
        if (!c) return <span className="small muted">{n ? `${n} nơi bán, chưa có giá` : 'Chưa có nơi bán'}</span>
        return (
          <>
            <span className={`mono${c.vndPerG === bestPrice ? ' cmp-best' : ''}`}>{per100g(c.vndPerG)}</span>
            <div className="row-sub">{n} nơi bán · <Link href={`/ingredients/${i.id}#noi-mua`}>xem</Link></div>
          </>
        )
      },
    },
    { label: 'Dùng trong công thức', cell: (i) => <span className="mono">{used.get(i.id)?.size ?? 0}</span> },
  ]

  const without = (id: string) => {
    const u = new URLSearchParams()
    for (const c of cols) if (c.id !== id) u.append('id', c.id)
    return `/ingredients/compare${u.size ? `?${u}` : ''}`
  }

  return (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/ingredients">Nguyên liệu</Link><span aria-hidden="true">/</span><span>So sánh</span>
      </nav>
      <header className="page-head">
        <h1>So sánh nguyên liệu</h1>
        <p className="lead">
          Đặt tối đa {MAX} nguyên liệu cạnh nhau để chọn thứ phù hợp hoặc tìm nguyên liệu thay thế. Ô tô xanh là giá trị tốt nhất trong nhóm; chức
          năng tô xanh là chức năng chung của tất cả.
        </p>
      </header>

      <form method="get" action="/ingredients/compare" className="card cmp-picker">
        {Array.from({ length: MAX }, (_, k) => (
          <label key={k} className="field">
            <span>Nguyên liệu {k + 1}</span>
            <select name="id" defaultValue={cols[k]?.id ?? ''}>
              <option value="">{k < 2 ? 'Chọn nguyên liệu' : 'Không chọn'}</option>
              {options.map((o) => <option key={o.id} value={o.id}>{o.name_vi}</option>)}
            </select>
          </label>
        ))}
        <button className="btn pill" type="submit"><Icon name="compare_arrows" /> So sánh</button>
      </form>

      {cols.length < 2 ? (
        <div className="empty-state">
          <Icon name="compare_arrows" />
          <p>Chọn ít nhất 2 nguyên liệu để so sánh.</p>
          <p className="small">Gợi ý: <Link href="/ingredients/compare?id=ing_niacinamide&id=ing_sodium_hyaluronate">so Niacinamide với Sodium Hyaluronate</Link> hoặc mở trang một nguyên liệu và bấm “So sánh”.</p>
        </div>
      ) : (
        <div className="table-wrap data-table cmp-table">
          <table>
            <thead>
              <tr>
                <th scope="col"><span className="sr-only">Tiêu chí</span></th>
                {cols.map((c) => (
                  <th key={c.id} scope="col">
                    <Link className="row-title" href={`/ingredients/${c.id}`}>{c.name_vi}</Link>
                    {c.name_en && c.name_en !== c.name_vi && <div className="row-sub">{c.name_en}</div>}
                    <Link className="cmp-remove small" href={without(c.id)} aria-label={`Bỏ ${c.name_vi} khỏi so sánh`}>Bỏ</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <Fragment key={r.label}>
                  <tr>
                    <th scope="row">{r.label}</th>
                    {cols.map((c) => <td key={c.id}>{r.cell(c)}</td>)}
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {cols.length >= 2 && (
        <p className="small muted">
          Muốn biết các nguyên liệu này dùng chung trong một công thức được không? <Link href={`/ingredients/check?${cols.map((c) => `i=${encodeURIComponent(c.id)}`).join('&')}`}>Kiểm tra kết hợp</Link>.
          Hợp rồi thì <Link href={`/ingredients?tray=${trayString(cols.map((c) => c.id).filter((x) => x !== 'ing_aqua'))}#khay`}>cho cả {cols.length} vào khay</Link> để dựng bản nháp.
          Giới hạn pháp lý ở đây là tóm tắt; xem chi tiết và nguồn trên trang từng nguyên liệu.
        </p>
      )}
    </article>
  )
}
