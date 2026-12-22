import Link from 'next/link'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import { CATALOG_FN_VI, normalize } from '@/lib/analyze'
import { ING_FUNCTION } from '@/lib/ingredients'
import { readAll } from '@/lib/read-all'
import { plainPattern, plainPatterns } from '@/lib/search'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Danh mục INCI',
  description: 'Tra cứu tên INCI mà trang Phân tích thành phần mỹ phẩm nhận diện được: chức năng, chất cấm, chất bị hạn chế, chất gây dị ứng hương liệu.',
}

const PER_PAGE = 50
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

type SP = { q?: string; chu?: string; trang?: string }
type Row = {
  name: string
  vi: string | null
  href: string
  source: 'library' | 'catalog'
  functions: string[]
  flag: { cls: 'fail' | 'warn' | 'info'; text: string } | null
}
type LibRow = { id: string; inci_name: string; name_vi: string; functions: string[]; typical_use_max: number | null }
type CatRow = { inci_key: string; inci_name: string; functions: string[]; is_fragrance_allergen: boolean }

/** Cờ quy định EU của chất trong danh mục, theo các mục phụ lục đã liên kết (cùng dữ liệu trang phân tích dùng). */
function catalogFlag(c: CatRow, annexes: Set<string> | undefined): Row['flag'] {
  if (annexes?.has('II')) return { cls: annexes.size > 1 ? 'warn' : 'fail', text: annexes.size > 1 ? 'Cấm có điều kiện (Phụ lục II)' : 'Cấm (EU Phụ lục II)' }
  if (annexes?.has('III')) return { cls: 'warn', text: 'Hạn chế (Phụ lục III)' }
  if (c.is_fragrance_allergen) return { cls: 'warn', text: 'Dị ứng hương liệu' }
  const pos = ['IV', 'V', 'VI'].find((a) => annexes?.has(a))
  return pos ? { cls: 'info', text: `Danh mục cho phép (Phụ lục ${pos})` } : null
}

export default async function InciCatalogPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase } = await getViewer()
  const q = (sp.q ?? '').trim().slice(0, 80)
  const letter = !q && sp.chu && (LETTERS.includes(sp.chu) || sp.chu === '#') ? sp.chu : ''
  const qPlain = q ? plainPattern(q) : ''
  const qKey = normalize(q)

  const [lib, cat, links] = await Promise.all([
    readAll<LibRow>((a, b) => {
      let query = supabase.from('ingredients').select('id, inci_name, name_vi, functions, typical_use_max').eq('status', 'approved').order('id')
      if (q) query = query.ilikeAnyOf('search_plain', plainPatterns(q))
      else if (letter && letter !== '#') query = query.ilike('inci_name', `${letter}%`)
      return query.range(a, b)
    }),
    readAll<CatRow>((a, b) => {
      let query = supabase.from('inci_catalog').select('inci_key, inci_name, functions, is_fragrance_allergen').order('inci_key')
      // tìm theo khoá đã chuẩn hoá (bỏ dấu cách, gạch nối…) để "peg 40" khớp "PEG-40 …"
      if (q) query = qKey ? query.like('inci_key', `%${qKey}%`) : query.ilike('inci_name', qPlain)
      else if (letter && letter !== '#') query = query.ilike('inci_name', `${letter}%`)
      return query.range(a, b)
    }),
    readAll<{ inci_key: string; annex: string }>((a, b) => supabase.from('inci_catalog_eu_links').select('inci_key, annex').order('inci_key').order('annex').order('ref').range(a, b)),
  ])
  const annexOf = new Map<string, Set<string>>()
  for (const l of links.data) {
    if (!annexOf.has(l.inci_key)) annexOf.set(l.inci_key, new Set())
    annexOf.get(l.inci_key)!.add(l.annex)
  }

  // Gộp: chất có trong thư viện đứng thay cho tên trùng trong danh mục
  const seen = new Set<string>()
  const rows: Row[] = []
  for (const i of lib.data) {
    seen.add(normalize(i.inci_name))
    rows.push({
      name: i.inci_name,
      vi: i.name_vi,
      href: `/ingredients/${i.id}`,
      source: 'library',
      functions: i.functions.map((f) => ING_FUNCTION[f] ?? f),
      flag: i.typical_use_max !== null && Number(i.typical_use_max) === 0 ? { cls: 'fail', text: 'Không dùng được' } : null,
    })
  }
  for (const c of cat.data) {
    if (seen.has(c.inci_key) || seen.has(normalize(c.inci_name))) continue
    rows.push({
      name: c.inci_name,
      vi: null,
      href: `/giai-ma-nhan/inci/${c.inci_key}`,
      source: 'catalog',
      functions: c.functions.map((f) => CATALOG_FN_VI[f] ?? f),
      flag: catalogFlag(c, annexOf.get(c.inci_key)),
    })
  }
  const list = (letter === '#' ? rows.filter((r) => !/^[A-Za-z]/.test(r.name)) : rows).sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true }),
  )

  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const page = Math.min(Math.max(1, Number(sp.trang) || 1), pages)
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const href = (p: { q?: string; chu?: string; trang?: number }) => {
    const u = new URLSearchParams()
    if (p.q) u.set('q', p.q)
    if (p.chu) u.set('chu', p.chu)
    if (p.trang && p.trang > 1) u.set('trang', String(p.trang))
    const s = u.toString()
    return `/giai-ma-nhan/danh-muc${s ? `?${s}` : ''}#danh-sach`
  }
  const at = (n: number) => href({ q, chu: letter, trang: n })
  // Dãy số trang gọn: đầu, cuối và 2 trang quanh trang hiện tại
  const nums = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/giai-ma-nhan">Phân tích thành phần mỹ phẩm</Link><span aria-hidden="true">/</span><span>Danh mục INCI</span>
      </nav>
      <header className="page-head">
        <span className="chip doc-eyebrow"><Icon name="biotech" /> Nguyên liệu</span>
        <h1>Danh mục INCI</h1>
        <p className="lead">
          Các tên INCI mà trang Phân tích thành phần mỹ phẩm nhận diện được: nguyên liệu trong thư viện và các chất trong danh mục CosIng của EU. Bấm tên một
          chất để mở bảng thông tin.
        </p>
      </header>

      <form method="get" action="/giai-ma-nhan/danh-muc#danh-sach" className="filter-panel card">
        <div className="row wrap-row">
          <input className="search-pill" name="q" defaultValue={q} placeholder="Tìm tên INCI hoặc tên tiếng Việt, ví dụ niacinamide, rau má" aria-label="Tìm chất" />
          <button className="btn pill" type="submit"><Icon name="search" /> Tìm</button>
          {(q || letter) && <Link className="btn secondary pill" href="/giai-ma-nhan/danh-muc">Xoá lọc</Link>}
        </div>
        <div className="chips letter-chips" aria-label="Lọc theo chữ cái đầu">
          <Link className={`chip${!letter && !q ? ' active' : ''}`} href={href({})}>Tất cả</Link>
          {LETTERS.map((l) => <Link key={l} className={`chip${letter === l ? ' active' : ''}`} href={href({ chu: l })}>{l}</Link>)}
          <Link className={`chip${letter === '#' ? ' active' : ''}`} href={href({ chu: '#' })} title="Tên bắt đầu bằng số hoặc ký hiệu">0–9</Link>
        </div>
      </form>

      <div className="section-head" id="danh-sach">
        <h2>{q ? `Kết quả cho “${q}”` : letter ? `Chữ ${letter === '#' ? '0–9' : letter}` : 'Tất cả'}</h2>
        <span className="count-pill">{list.length.toLocaleString('vi-VN')} chất</span>
      </div>

      {list.length === 0 ? (
        <p className="card tonal small">Không thấy chất nào. Thử tên INCI khác, bỏ dấu gạch nối, hoặc tìm theo tên tiếng Việt.</p>
      ) : (
        <div className="table-wrap data-table">
          <table className="small inci-list">
            <thead>
              <tr>
                <th>Tên INCI</th>
                <th>Chức năng</th>
                <th>Lưu ý</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.href}>
                  <td>
                    <Link className="ing-name-link" href={r.href}><strong>{r.name}</strong></Link>
                    <div className="muted">{r.vi ?? 'Danh mục CosIng (EU)'}</div>
                  </td>
                  <td>
                    {r.functions.slice(0, 2).join(', ') || <span className="muted">–</span>}
                    {r.functions.length > 2 && <span className="muted"> +{r.functions.length - 2}</span>}
                  </td>
                  <td>
                    {r.flag ? <span className={`verdict ${r.flag.cls}`}>{r.flag.text}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav className="pager" aria-label="Phân trang">
          {page > 1 ? <Link className="btn secondary pill small-btn" href={at(page - 1)}>‹ Trước</Link> : <span />}
          <span className="small muted">
            Trang <strong>{page}</strong>/{pages} · {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, list.length)} trong {list.length.toLocaleString('vi-VN')}
            <span className="pager-pages">
              {nums.map((n, i) => (
                <span key={n}>
                  {i > 0 && n - nums[i - 1] > 1 && <span className="muted">…</span>}
                  {n === page ? <strong className="chip active">{n}</strong> : <Link className="chip" href={at(n)}>{n}</Link>}
                </span>
              ))}
            </span>
          </span>
          {page < pages ? <Link className="btn secondary pill small-btn" href={at(page + 1)}>Sau ›</Link> : <span />}
        </nav>
      )}
      <p className="muted small">
        Nguồn danh mục: CosIng (Uỷ ban châu Âu) qua{' '}
        <a href="https://github.com/openfoodfacts/openfoodfacts-server" target="_blank" rel="noopener noreferrer">Open Food Facts</a>. Chất trong
        thư viện có thêm liều dùng, giới hạn theo 6 khu vực và cảnh báo biên tập.
      </p>
    </>
  )
}
