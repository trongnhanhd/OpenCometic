import Form from 'next/form'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import AutoSubmitSearch from '@/components/AutoSubmitSearch'
import BuyLinks from '@/components/admin/BuyLinks'
import ImportForm from '@/components/admin/ImportForm'
import IngredientsManager, { type StockRow } from '@/components/admin/IngredientsManager'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import type { StoredLink } from '@/lib/buy-links'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Giá, tồn kho và link mua' }

type CatalogItem = { item_id: string; name_vi: string; inci_name: string | null; price_vnd: number | null; pack_gram: number | null; stock: number; recipes: number; total: number }
const PER_PAGE = 40
const SHOW = [
  { key: 'dang-dung', label: 'Có công thức dùng' },
  { key: 'chua-gia', label: 'Chưa có giá' },
  { key: 'dang-ban', label: 'Đang bán' },
  { key: 'sap-het', label: 'Sắp hết (dưới 200 g)' },
  { key: 'het', label: 'Hết hàng' },
  { key: 'tat-ca', label: 'Tất cả' },
]
const num = (n: number | null) => (n == null ? null : Number(n))

export default async function AdminStock({ searchParams }: { searchParams: Promise<{ loc?: string; q?: string; trang?: string; nhap?: string; xem?: string; loai?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/kho')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>

  const tab = sp.nhap === '1' ? 'nhap' : sp.xem === 'link' ? 'link' : 'gia'
  const head = (
    <>
      <header className="page-head"><h1>Giá, tồn kho và link mua</h1></header>
      <Flash />
      <nav className="hub-tabs" aria-label="Phần của trang">
        {([['gia', '/admin/kho', 'payments', 'Giá và tồn kho'], ['link', '/admin/kho?xem=link', 'shopping_cart', 'Link mua'], ['nhap', '/admin/kho?nhap=1', 'playlist_add', 'Nhập CSV, Excel']] as const).map(([key, to, icon, name]) => (
          <Link key={key} href={to} className={tab === key ? 'active' : undefined} aria-current={tab === key ? 'page' : undefined}><Icon name={icon} /> {name}</Link>
        ))}
      </nav>
    </>
  )
  if (tab === 'nhap') return <>{head}<ImportForm /></>
  if (tab === 'link') return <>{head}<BuyLinks supabase={supabase} kind={sp.loai === 'dung-cu' ? 'equipment' : 'ingredient'} /></>

  const loc = SHOW.find((s) => s.key === sp.loc)?.key ?? (sp.q ? 'tat-ca' : SHOW[0].key)
  const page = Math.max(1, Math.trunc(Number(sp.trang)) || 1)
  const [{ data, error }, { data: cover }] = await Promise.all([
    supabase.rpc('kit_catalog', { p_kind: 'ingredient', p_show: loc, p_q: sp.q ?? '', p_limit: PER_PAGE, p_offset: (page - 1) * PER_PAGE }),
    supabase.rpc('kit_coverage').maybeSingle(),
  ])
  const items = (data ?? []) as CatalogItem[]
  const { data: linkRows } = await supabase.from('ingredients').select('id, affiliate_links').in('id', items.map((i) => i.item_id))
  const links = new Map(((linkRows ?? []) as { id: string; affiliate_links: StoredLink[] }[]).map((l) => [l.id, l.affiliate_links]))
  const rows: StockRow[] = items.map((i) => ({
    id: i.item_id, name_vi: i.name_vi, inci_name: i.inci_name, recipes: Number(i.recipes),
    price_per_gram: num(i.price_vnd), min_pack_gram: num(i.pack_gram), stock_gram: Number(i.stock), links: links.get(i.item_id) ?? [],
  }))
  const pages = Math.ceil(Number(items[0]?.total ?? 0) / PER_PAGE)
  const c = cover as { sellable: number; total: number } | null
  const href = (o: { loc?: string; trang?: number }) => {
    const p = new URLSearchParams({ loc: o.loc ?? loc })
    if (sp.q) p.set('q', sp.q)
    if (o.trang && o.trang > 1) p.set('trang', String(o.trang))
    return `/admin/kho?${p}`
  }

  return (
    <>
      {head}
      {c && <p><strong>{c.sellable} trong {c.total} công thức</strong> đã đủ giá để bán thành bộ kit. Món được nhiều công thức dùng nhất xếp trước, nên nhập giá từ trên xuống.</p>}
      <Form action="/admin/kho" className="promo-form">
        <label className="field"><span>Tìm tên hoặc INCI</span><AutoSubmitSearch name="q" value={sp.q ?? ''} maxLength={80} /></label>
        <button className="btn secondary pill" type="submit">Tìm</button>
      </Form>
      <nav className="chips mb-m" aria-label="Lọc nguyên liệu">
        {SHOW.map((s) => <Link key={s.key} className={`chip${s.key === loc ? ' active' : ''}`} aria-current={s.key === loc ? 'page' : undefined} href={href({ loc: s.key })}>{s.label}</Link>)}
      </nav>
      {error ? <p className="error">Chưa đọc được danh sách. Tải lại trang để thử lại.</p>
        : rows.length === 0 ? <p className="muted">Không có nguyên liệu nào khớp.</p>
        : <IngredientsManager key={href({ trang: page })} rows={rows} />}
      <div className="promo-acts">
        {page > 1 && <Link className="btn secondary pill" href={href({ trang: page - 1 })}>Trang trước</Link>}
        {page < pages && <Link className="btn secondary pill" href={href({ trang: page + 1 })}>Trang sau ({page}/{pages})</Link>}
      </div>
    </>
  )
}
