import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import { plainPattern } from '@/lib/search'
import Icon, { type IconName } from '@/components/Icon'
import AutoSubmitSelect from '@/components/AutoSubmitSelect'
import DevFlow from '@/components/DevFlow'
import { PRICE_STAT_SELECT, cheapestByIngredient, per100g, type PriceStat } from '@/lib/suppliers'
import { ING_FUNCTION, ING_PHASE, avg, doseRange, fnLabel, type LibraryIngredient, type ReviewStats } from '@/lib/ingredients'
import { togglePantryItem } from '@/app/my/pantry/actions'
import Flash from '@/components/Flash'
import { TRAY_MAX, draftFromTray, labParam, parseTray, toggleTray, trayString } from '@/lib/tray'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Thư viện nguyên liệu',
  description: 'Nguyên liệu mỹ phẩm dùng trong công thức OpenCosmetic: chức năng, liều thường dùng, giới hạn pháp lý, cảnh báo và đánh giá của thành viên. Nhặt nguyên liệu vào khay để dựng công thức, ghi sổ nguồn nguyên liệu riêng.',
}

type SP = { q?: string; fn?: string; sold?: string; sort?: string; mine?: string; ban?: string; page?: string; tray?: string | string[] }
const SORTS: Record<string, string> = { name: 'Tên A–Z', price: 'Giá thấp trước', rating: 'Đánh giá cao trước', sellers: 'Nhiều nơi bán' }
const PER_PAGE = 40
// Năm nhóm lớn để duyệt thư viện thay vì cuộn hàng nghìn dòng
const GROUPS: { name: string; icon: IconName; fns: string[] }[] = [
  { name: 'Nền và kết cấu', icon: 'water_drop', fns: ['emollient', 'butter', 'wax', 'humectant', 'thickener', 'solvent'] },
  { name: 'Nhũ hoá và làm sạch', icon: 'science', fns: ['emulsifier', 'co_emulsifier', 'surfactant'] },
  { name: 'Hoạt chất và dưỡng', icon: 'auto_awesome', fns: ['active', 'antioxidant', 'exfoliant', 'conditioning', 'botanical_extract'] },
  { name: 'Bảo quản và ổn định', icon: 'verified', fns: ['preservative', 'preservative_booster', 'ph_adjuster'] },
  { name: 'Hương và màu', icon: 'spa', fns: ['fragrance', 'colorant'] },
]
const PHASE_SHORT: Record<string, string> = { water: 'Nước', oil: 'Dầu', cool_down: 'Nguội', solid: 'Rắn' }
const isBanned = (i: { typical_use_max: number | null }) => i.typical_use_max !== null && Number(i.typical_use_max) === 0

export default async function IngredientsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  const q = (sp.q ?? '').trim().slice(0, 100)
  const fn = sp.fn && sp.fn in ING_FUNCTION ? sp.fn : null
  const sold = sp.sold === '1'
  const sort = sp.sort && sp.sort in SORTS ? sp.sort : 'name'
  const mine = !!user && sp.mine === '1'
  const ban = sp.ban === '1'
  const pageNo = Math.max(1, Math.floor(Number(sp.page)) || 1)
  const browsing = !q && !fn && !sold && !mine && !ban
  const tray = parseTray(sp.tray)
  const trayQ = trayString(tray)

  // PostgREST trả tối đa 1000 dòng mỗi lần, nên đọc theo từng khúc để không mất nguyên liệu
  const readAll = async () => {
    const rows: LibraryIngredient[] = []
    for (let from = 0; ; from += 1000) {
      let query = supabase
        .from('ingredients')
        .select('id, name_vi, name_en, inci_name, functions, phase_hint, typical_use_min, typical_use_max, allergens, is_vegan')
        .eq('status', 'approved')
        .order('name_vi')
        .order('id')
      if (q) query = query.ilike('search_plain', plainPattern(q))
      if (fn) query = query.contains('functions', [fn])
      if (ban) query = query.eq('typical_use_max', 0)
      else if (!q) query = query.or('typical_use_max.is.null,typical_use_max.gt.0')
      const { data, error } = await query.range(from, from + 999)
      if (error) return { data: rows, error }
      rows.push(...((data ?? []) as LibraryIngredient[]))
      if ((data ?? []).length < 1000) return { data: rows, error: null }
    }
  }

  const [{ data, error }, { count: bannedCount }, { data: statData }, { data: priceData }, { data: sellerData }, { data: pantryData }, { data: srcData }, { data: trayData }] = await Promise.all([
    readAll(),
    supabase.from('ingredients').select('id', { count: 'exact', head: true }).eq('status', 'approved').eq('typical_use_max', 0),
    supabase.from('ingredient_review_stats').select('ingredient_id, review_count, avg_stars'),
    supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT),
    supabase.from('supplier_ingredients').select('ingredient_id'),
    user ? supabase.from('my_pantry').select('ingredient_id') : Promise.resolve({ data: [] }),
    user ? supabase.from('my_ingredient_sources').select('ingredient_id, stage') : Promise.resolve({ data: [] }),
    // Khay đọc riêng để không bị bộ lọc tìm kiếm làm rơi nguyên liệu đã nhặt
    tray.length
      ? supabase.from('ingredients').select('id, name_vi, functions, phase_hint, typical_use_min, typical_use_max').eq('status', 'approved').in('id', tray)
      : Promise.resolve({ data: [] }),
  ])
  const pantry = new Set(((pantryData ?? []) as { ingredient_id: string }[]).map((r) => r.ingredient_id))
  const mySources = (srcData ?? []) as { ingredient_id: string | null; stage: string }[]
  const sourced = new Set(mySources.filter((r) => r.ingredient_id && r.stage !== 'dropped').map((r) => r.ingredient_id!))
  const trayById = new Map(((trayData ?? []) as Parameters<typeof draftFromTray>[0]).map((i) => [i.id, i]))
  const trayItems = tray.map((id) => trayById.get(id)).filter((x) => x != null)
  const draft = draftFromTray(trayItems)
  const trayName = new Map(trayItems.map((i) => [i.id, i.name_vi]))
  const stats = new Map(((statData ?? []) as ReviewStats[]).map((s) => [s.ingredient_id, s]))
  const cheapest = cheapestByIngredient((priceData ?? []) as PriceStat[])
  const sellers = new Map<string, number>()
  for (const r of (sellerData ?? []) as { ingredient_id: string }[]) sellers.set(r.ingredient_id, (sellers.get(r.ingredient_id) ?? 0) + 1)
  const all = data
  const items = all.filter((i) => (!sold || (sellers.get(i.id) ?? 0) > 0) && (!mine || pantry.has(i.id) || sourced.has(i.id)))
  // Tên bắt đầu bằng chữ lên trước, tên hoá học bắt đầu bằng số (1,2-…) xuống cuối
  if (sort === 'name') {
    const sym = (n: string) => (/^\p{L}/u.test(n) ? 0 : 1)
    items.sort((a, b) => sym(a.name_vi) - sym(b.name_vi))
  }
  const big = Number.MAX_SAFE_INTEGER
  if (sort === 'price') items.sort((a, b) => (cheapest.get(a.id)?.vndPerG ?? big) - (cheapest.get(b.id)?.vndPerG ?? big))
  if (sort === 'rating') items.sort((a, b) => Number(stats.get(b.id)?.avg_stars ?? 0) - Number(stats.get(a.id)?.avg_stars ?? 0))
  if (sort === 'sellers') items.sort((a, b) => (sellers.get(b.id) ?? 0) - (sellers.get(a.id) ?? 0))
  const pages = Math.max(1, Math.ceil(items.length / PER_PAGE))
  const page = Math.min(pageNo, pages)
  const shown = items.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const fnCount = new Map<string, number>()
  if (browsing) for (const i of all) for (const f of i.functions) fnCount.set(f, (fnCount.get(f) ?? 0) + 1)
  const href = (over: Partial<SP>, hash = '') => {
    const u = new URLSearchParams()
    const m = { q: q || undefined, fn: fn ?? undefined, sold: sold ? '1' : undefined, mine: mine ? '1' : undefined, ban: ban ? '1' : undefined, sort: sort === 'name' ? undefined : sort, page: page > 1 ? String(page) : undefined, tray: trayQ || undefined, ...over }
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, String(v))
    const s = u.toString()
    return `/ingredients${s ? `?${s}` : ''}${hash}`
  }
  const trayHref = (ids: string[]) => href({ tray: trayString(ids) || undefined }, '#khay')
  const detailHref = (id: string) => `/ingredients/${id}${trayQ ? `?tray=${encodeURIComponent(trayQ)}` : ''}`
  const labHref = draft.rows.length ? `/lab?pt=leave_on&f=${encodeURIComponent(labParam(draft))}&src=tray` : null
  const compareHref = `/ingredients/compare?${tray.slice(0, 4).map((id) => `id=${encodeURIComponent(id)}`).join('&')}`
  const shopHref = `/shopping?d=${encodeURIComponent(labParam(draft))}&dg=50&dn=${encodeURIComponent('Bản nháp từ khay')}`
  const fmtPct = (n: number) => `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} %`
  const pantryIds = [...pantry].filter((id) => id !== 'ing_aqua').slice(0, TRAY_MAX)

  return (
    <>
    <DevFlow current={1} />
    {tray.length > 0 && (
      <nav className="tray-dock" aria-label="Khay công thức">
        <a href="#khay"><Icon name="science" /> Khay: <strong>{tray.length}</strong> nguyên liệu</a>
        {labHref && <Link className="btn pill small-btn" href={labHref}>Pha thử</Link>}
      </nav>
    )}
    <div className="layout-side">
      <div>
        <header className="page-head">
          <h1>Thư viện nguyên liệu</h1>
          <p className="lead">
            Chọn một nhóm để duyệt, hoặc tìm theo tên. Bấm “+ Khay” để nhặt nguyên liệu dựng công thức{user && <>, “+ Tủ” để ghi vào <Link href="/my/pantry">tủ của bạn</Link></>}.
          </p>
        </header>
        <Flash />


        <div className="filter-panel" id="thu-vien">
          <form method="get" action="/ingredients" className="filter-top">
            {sold && <input type="hidden" name="sold" value="1" />}
            {mine && <input type="hidden" name="mine" value="1" />}
            {trayQ && <input type="hidden" name="tray" value={trayQ} />}
            {sort !== 'name' && <input type="hidden" name="sort" value={sort} />}
            <label className="search-pill">
              <Icon name="search" />
              <input type="search" name="q" defaultValue={q} placeholder="Tìm theo tên tiếng Việt, tiếng Anh hoặc INCI" aria-label="Tìm nguyên liệu" />
            </label>
            <label className="fn-select">
              <Icon name="tune" />
              <AutoSubmitSelect name="fn" defaultValue={fn ?? ''} aria-label="Lọc theo chức năng">
                <option value="">Mọi chức năng</option>
                {Object.entries(ING_FUNCTION).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </AutoSubmitSelect>
            </label>
            <noscript><button className="btn pill small-btn" type="submit">Lọc</button></noscript>
            {!error && <span className="count-pill"><Icon name="biotech" /> {items.length} nguyên liệu</span>}
          </form>
          <div className="chips" role="group" aria-label="Lọc và sắp xếp">
            <Link className={`chip${sold ? ' active' : ''}`} href={href({ sold: sold ? undefined : '1', page: undefined })}>
              <Icon name="storefront" /> Có nơi bán
            </Link>
            {user && (
              <Link className={`chip${mine ? ' active' : ''}`} href={href({ mine: mine ? undefined : '1', page: undefined })}>
                <Icon name="inventory_2" /> Tôi đang có
              </Link>
            )}
            <Link className={`chip${ban ? ' active danger' : ''}`} href={href({ ban: ban ? undefined : '1', fn: undefined, page: undefined })}>
              <Icon name="warning" /> Không dùng được
            </Link>
            <span className="small muted chip-label">Sắp xếp:</span>
            {Object.entries(SORTS).map(([k, v]) => (
              <Link key={k} className={`chip${sort === k ? ' active' : ''}`} href={href({ sort: k === 'name' ? undefined : k, page: undefined })}>{v}</Link>
            ))}
          </div>
          {!browsing && (
            <p className="small muted mt-s">
              {[fn ? `Chức năng: ${fnLabel(fn)}` : '', q ? `khớp “${q}”` : '', sold ? 'có nơi bán' : '', mine ? 'trong tủ hoặc sổ nguồn của tôi' : '', ban ? 'không dùng được trong mỹ phẩm tự làm' : ''].filter(Boolean).join(' · ')} ·{' '}
              <Link href={trayQ ? `/ingredients?tray=${encodeURIComponent(trayQ)}` : '/ingredients'}>Bỏ lọc</Link>
            </p>
          )}
        </div>

        {browsing && !error && (
          <section className="ing-groups" aria-label="Duyệt theo nhóm">
            {GROUPS.map((g) => (
              <div key={g.name} className="ing-group">
                <h2><Icon name={g.icon} /> {g.name}</h2>
                <div className="ing-group-fns">
                  {g.fns.filter((f) => fnCount.get(f)).map((f) => (
                    <Link key={f} href={href({ fn: f, page: undefined })}>{fnLabel(f)} <span className="mono">{fnCount.get(f)}</span></Link>
                  ))}
                </div>
              </div>
            ))}
            {(bannedCount ?? 0) > 0 && (
              <Link className="ing-group ing-group-ban" href={href({ ban: '1', page: undefined })}>
                <h2><Icon name="warning" /> Không dùng được</h2>
                <p className="small"><span className="mono">{bannedCount}</span> chất bị cấm hoặc có độc, ghi lại để cảnh báo khi gặp trên nhãn</p>
              </Link>
            )}
          </section>
        )}

        {error && <p className="error">Không tải được thư viện: {error.message}</p>}
        {!error && items.length === 0 && (
          <div className="empty-state">
            <Icon name="biotech" />
            <p>Không có nguyên liệu nào khớp.</p>
            <p className="small"><Link href="/ingredients/propose">Đề xuất thêm nguyên liệu này</Link></p>
          </div>
        )}

        {items.length > 0 && (
          <>
          {browsing && <h2 className="ing-list-title">Tất cả nguyên liệu dùng được</h2>}
          <div className="table-wrap data-table ing-lib">
            <table>
              <thead>
                <tr><th>Nguyên liệu</th><th className="num">Liều</th><th>Pha</th><th className="num">Giá / 100 g</th><th><span className="sr-only">Tủ nguyên liệu và khay công thức</span></th></tr>
              </thead>
              <tbody>
                {shown.map((i) => {
                  const s = stats.get(i.id)
                  const c = cheapest.get(i.id)
                  const n = sellers.get(i.id) ?? 0
                  const inTray = tray.includes(i.id)
                  return (
                    <tr key={i.id} id={`r-${i.id}`} className={inTray ? 'in-tray' : undefined}>
                      <td>
                        <Link className="row-title" href={detailHref(i.id)}>{i.name_vi}</Link>
                        {isBanned(i) && <span className="chip danger ml-xs">Không dùng</span>}
                        {sourced.has(i.id) && <span className="chip ml-xs">Nguồn riêng</span>}
                        {s?.review_count ? <span className="row-rating mono">★ {avg(s.avg_stars)}</span> : null}
                        <div className="row-sub">
                          {i.inci_name !== i.name_vi && <>{i.inci_name} · </>}
                          {i.functions.slice(0, 2).map(fnLabel).join(', ')}{i.functions.length > 2 ? ` +${i.functions.length - 2}` : ''}
                        </div>
                      </td>
                      <td className="num">{isBanned(i) ? <span className="muted">0 %</span> : doseRange(i.typical_use_min, i.typical_use_max) || <span className="muted">—</span>}</td>
                      <td className="phase-cell" title={i.phase_hint ? ING_PHASE[i.phase_hint] : undefined}>{i.phase_hint ? PHASE_SHORT[i.phase_hint] ?? i.phase_hint : <span className="muted">—</span>}</td>
                      <td className="num">
                        {c ? (
                          <>
                            <span className="mono">từ {per100g(c.vndPerG)}</span>
                            <div className="row-sub">{n} nơi bán</div>
                          </>
                        ) : n > 0 ? (
                          <span className="muted small">{n} nơi bán, chưa có giá</span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td className="tray-cell">
                        {isBanned(i) ? <Link className="small" href={detailHref(i.id)}>Xem cảnh báo</Link> : null}
                        {user && i.id !== 'ing_aqua' && !isBanned(i) && (
                          <form action={togglePantryItem} className="lib-add">
                            <input type="hidden" name="ingredient_id" value={i.id} />
                            <input type="hidden" name="op" value={pantry.has(i.id) ? 'remove' : 'add'} />
                            <input type="hidden" name="back" value={href({}, `#r-${i.id}`)} />
                            <button type="submit" className={`btn pill small-btn${pantry.has(i.id) ? '' : ' secondary'}`}
                              aria-label={pantry.has(i.id) ? `Bỏ ${i.name_vi} khỏi tủ nguyên liệu` : `Thêm ${i.name_vi} vào tủ nguyên liệu`}
                              title={pantry.has(i.id) ? 'Đang có trong tủ. Bấm để bỏ ra.' : 'Thêm vào tủ nguyên liệu của tôi'}>
                              {pantry.has(i.id) ? '✓ Tủ' : '+ Tủ'}
                            </button>
                          </form>
                        )}
                        {i.id !== 'ing_aqua' && !isBanned(i) && (inTray || tray.length < TRAY_MAX) && (
                          <Link
                            className={`btn pill small-btn${inTray ? '' : ' secondary'}`}
                            href={trayHref(toggleTray(tray, i.id))}
                            scroll={false}
                            aria-label={inTray ? `Bỏ ${i.name_vi} khỏi khay` : `Thêm ${i.name_vi} vào khay công thức`}
                          >
                            {inTray ? '✓ Khay' : '+ Khay'}
                          </Link>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <nav className="pager" aria-label="Phân trang">
              {page > 1 ? <Link className="btn secondary pill small-btn" href={href({ page: page > 2 ? String(page - 1) : undefined }, '#thu-vien')}>‹ Trước</Link> : <span />}
              <span className="small muted">Trang <strong>{page}</strong>/{pages} · {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, items.length)} trong {items.length}</span>
              {page < pages ? <Link className="btn secondary pill small-btn" href={href({ page: String(page + 1) }, '#thu-vien')}>Sau ›</Link> : <span />}
            </nav>
          )}
          </>
        )}
        <p className="muted small">
          Liều thường dùng là khoảng tham khảo trong công thức tự làm, không thay cho giới hạn pháp lý.
        </p>
      </div>

      <aside className="side-panel">
        <div className="panel tray-panel" id="khay">
          <div className="panel-head">
            <span className="spark"><Icon name="science" /></span>
            <div>
              <h2>Khay công thức</h2>
              <p className="small muted">{tray.length ? `${tray.length}/${TRAY_MAX} nguyên liệu · tỷ lệ khởi điểm` : 'Nhặt nguyên liệu để dựng bản nháp'}</p>
            </div>
          </div>
          {trayItems.length === 0 ? (
            <>
              <p className="small">
                Bấm <strong>+ Khay</strong> ở nguyên liệu bạn muốn dùng. Khay dựng tỷ lệ khởi điểm theo liều thường dùng, thêm nước nếu cần,
                rồi bạn mở trong Phòng pha chế để chỉnh và xem cảnh báo.
              </p>
              {pantryIds.length > 0 && (
                <Link className="btn secondary pill block" href={trayHref(pantryIds)}><Icon name="inventory_2" /> Bắt đầu từ tủ nguyên liệu</Link>
              )}
            </>
          ) : (
            <>
              <table className="tray-table">
                <tbody>
                  {draft.water > 0 && (
                    <tr><td>Nước cất <span className="muted small">(phần còn lại)</span></td><td className="num mono">{fmtPct(draft.water)}</td><td /></tr>
                  )}
                  {draft.rows.map((r) => (
                    <tr key={r.id}>
                      <td><Link href={detailHref(r.id)}>{trayName.get(r.id) ?? r.id}</Link></td>
                      <td className="num mono">{fmtPct(r.pct)}</td>
                      <td className="right">
                        <Link className="tray-x" href={trayHref(tray.filter((x) => x !== r.id))} scroll={false} aria-label={`Bỏ ${trayName.get(r.id) ?? r.id} khỏi khay`}>
                          <Icon name="close" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {draft.notes.length > 0 && (
                <ul className="tray-notes small">
                  {draft.notes.map((n) => <li key={n.text} className={n.level === 'warn' ? 'warn-text' : 'muted'}>{n.text}</li>)}
                </ul>
              )}
              {labHref && <Link className="btn pill block" href={labHref}><Icon name="science" /> Mở trong Phòng pha chế</Link>}
              <div className="row mt-s">
                {tray.length >= 2 && <Link className="btn secondary pill small-btn" href={compareHref}>So sánh</Link>}
                {labHref && <Link className="btn secondary pill small-btn" href={shopHref}><Icon name="shopping_cart" /> Đi chợ cho bản nháp</Link>}
              </div>
              <p className="small muted mt-s">
                Tỷ lệ chỉ là điểm xuất phát. Khay nằm trong đường dẫn nên bạn có thể lưu hoặc gửi trang này. ·{' '}
                <Link href={href({ tray: undefined })} scroll={false}>Xoá khay</Link>
              </p>
            </>
          )}
        </div>

        <div className="panel">
          <h2 className="aside-title"><Icon name="search" /> Tra cứu thêm</h2>
          <ul className="tool-list tool-list-inline">
            <li><Link href="/giai-ma-nhan"><Icon name="verified" /> Giải mã nhãn: danh mục INCI hơn 2700 chất</Link></li>
            <li><Link href="/suppliers"><Icon name="storefront" /> Nơi mua nguyên liệu</Link></li>
            <li><Link href="/ingredients/compare"><Icon name="compare_arrows" /> So sánh nguyên liệu</Link></li>
            <li><Link href="/shopping"><Icon name="storefront" /> Giỏ đi chợ nhiều công thức</Link></li>
            <li><Link href="/my/sources"><Icon name="spa" /> Sổ nguồn nguyên liệu riêng</Link></li>
            <li><Link href="/my/pantry"><Icon name="inventory_2" /> Tủ nguyên liệu của tôi</Link></li>
            <li><Link href="/ingredients/propose"><Icon name="add_circle" /> Đề xuất nguyên liệu mới</Link></li>
          </ul>
        </div>
      </aside>
    </div>
    </>
  )
}
