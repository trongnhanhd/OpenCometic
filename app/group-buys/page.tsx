import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import AreaPicker from '@/components/AreaPicker'
import { getViewer } from '@/lib/supabase/server'
import { formatVnd } from '@/lib/labels'
import { per100g } from '@/lib/suppliers'
import { REGION, fmtAmount, loadProvinces, myArea } from '@/lib/sharing'
import {
  GB_SELECT, GB_STATUS, GB_STATUS_TONE, gbDay, gbDaysLeft, gbLeft, gbPerG, gbShareVnd, vnDay,
  type GroupBuy, type GroupBuyTotal,
} from '@/lib/groupbuys'
import { createGroupBuy } from './actions'
import TrustBadge from '@/components/TrustBadge'
import { loadTrust } from '@/lib/trust'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Mua chung nguyên liệu',
  description: 'Rủ thành viên cùng tỉnh mua chung gói nguyên liệu lớn từ cửa hàng, chia tiền theo gam: giá tốt hơn, không mua thừa.',
  alternates: { canonical: '/group-buys' },
}

type SP = { tinh?: string; ing?: string; ncc?: string; post?: string; xong?: string }

export default async function GroupBuysPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  const [provinces, area] = await Promise.all([loadProvinces(supabase), myArea(supabase, user?.id)])
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  const tinh = sp.tinh === 'all' ? '' : sp.tinh && provName.has(sp.tinh) ? sp.tinh : area ?? ''
  const supplierFilter = sp.ncc && /^\d+$/.test(sp.ncc) ? Number(sp.ncc) : null
  const showDone = sp.xong === '1'

  let q = supabase.from('group_buys').select(GB_SELECT).in('status', showDone ? ['ordered', 'done'] : ['open', 'full']).order('deadline').limit(200)
  if (tinh) q = q.eq('province', tinh)
  if (sp.ing) q = q.eq('ingredient_id', sp.ing)
  if (supplierFilter) q = q.eq('supplier_id', supplierFilter)
  const [{ data: gbData }, { data: ingData }, { data: supData }, { data: totData }] = await Promise.all([
    q,
    supabase.from('ingredients').select('id, name_vi').eq('status', 'approved').order('name_vi'),
    supabase.from('suppliers').select('id, name, province').eq('status', 'visible').order('name'),
    supabase.from('group_buy_totals').select('group_buy_id, joined_g, members'),
  ])
  const list = (gbData ?? []) as unknown as GroupBuy[]
  const ings = (ingData ?? []) as { id: string; name_vi: string }[]
  const ingName = new Map(ings.map((i) => [i.id, i.name_vi]))
  const sups = (supData ?? []) as { id: number; name: string; province: string | null }[]
  const supName = new Map(sups.map((s) => [s.id, s.name]))
  const trust = await loadTrust(supabase, list.map((g) => g.user_id))
  const totals = new Map(((totData ?? []) as GroupBuyTotal[]).map((t) => [t.group_buy_id, t]))
  const presetIng = sp.post && ingName.has(sp.post) ? sp.post : sp.ing && ingName.has(sp.ing) ? sp.ing : ''
  const presetSup = supplierFilter && supName.has(supplierFilter) ? String(supplierFilter) : ''

  const [{ data: mineData }, { data: joinedData }] = user
    ? await Promise.all([
        supabase.from('group_buys').select(GB_SELECT).eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
        supabase.from('group_buy_joins').select('group_buy_id, amount_g, paid, gb:group_buys(id, status, pack_g, pack_price_vnd, shipping_vnd, ingredient:ingredients(name_vi))').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
      ])
    : [{ data: [] }, { data: [] }]
  const mine = (mineData ?? []) as unknown as GroupBuy[]
  type MyJoin = { group_buy_id: number; amount_g: number; paid: boolean; gb: { id: number; status: string; pack_g: number; pack_price_vnd: number; shipping_vnd: number; ingredient: { name_vi: string } | null } | null }
  const joined = (joinedData ?? []) as unknown as MyJoin[]

  const href = (over: Partial<SP>) => {
    const u = new URLSearchParams()
    const m: Record<string, string | undefined> = { tinh: sp.tinh, ing: sp.ing, ncc: sp.ncc, xong: sp.xong, ...over }
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, v)
    return `/group-buys${u.size ? `?${u}` : ''}`
  }
  const [today, inWeek, maxDay] = [vnDay(0), vnDay(7), vnDay(60)]

  return (
    <div className="layout-side">
      <div>
        <header className="page-head">
          <h1>Mua chung nguyên liệu</h1>
          <p className="lead">
            Gói 1 kg rẻ hơn mỗi gam nhưng một mình dùng không hết. Rủ thành viên cùng tỉnh mua chung một gói từ cửa hàng,
            mỗi người đăng ký số gam cần, tiền gói và phí gửi chia theo gam.
          </p>
        </header>
        <Flash />

        <form method="get" action="/group-buys" className="filter-panel">
          <div className="filter-selects">
            <select name="tinh" defaultValue={tinh || 'all'} aria-label="Tỉnh, thành phố">
              <option value="all">Mọi tỉnh thành</option>
              {Object.keys(REGION).map((r) => (
                <optgroup key={r} label={REGION[r]}>
                  {provinces.filter((p) => p.region === r).map((p) => <option key={p.code} value={p.code}>{p.name_vi}{p.code === area ? ' (khu vực của tôi)' : ''}</option>)}
                </optgroup>
              ))}
            </select>
            <select name="ing" defaultValue={sp.ing ?? ''} aria-label="Nguyên liệu">
              <option value="">Mọi nguyên liệu</option>
              {ings.map((i) => <option key={i.id} value={i.id}>{i.name_vi}</option>)}
            </select>
            <select name="ncc" defaultValue={presetSup} aria-label="Cửa hàng">
              <option value="">Mọi cửa hàng</option>
              {sups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select name="xong" defaultValue={showDone ? '1' : ''} aria-label="Trạng thái">
              <option value="">Đang nhận đăng ký</option>
              <option value="1">Đã đặt hàng, đã chia</option>
            </select>
            <button className="btn" type="submit">Lọc</button>
          </div>
          <p className="small muted m-0 mt-s">
            {list.length} đợt{tinh ? ` ở ${provName.get(tinh)}` : ' trên cả nước'}
            {sp.ing && ingName.has(sp.ing) ? ` · ${ingName.get(sp.ing)}` : ''}
            {supplierFilter && supName.has(supplierFilter) ? ` · ${supName.get(supplierFilter)}` : ''}
            {tinh && <> · <Link href={href({ tinh: 'all' })}>Xem mọi tỉnh thành</Link></>}
          </p>
        </form>

        {list.length === 0 ? (
          <div className="empty-state">
            <Icon name="groups" />
            <p>Chưa có đợt mua chung nào{tinh ? ` ở ${provName.get(tinh)}` : ''}.</p>
            <p className="small">{tinh ? <><Link href={href({ tinh: 'all' })}>Xem các tỉnh khác</Link> hoặc </> : null}<a href="#mo-dot">mở đợt đầu tiên</a> cho nguyên liệu bạn định mua.</p>
          </div>
        ) : (
          <>
            <h2 className="sr-only">Các đợt mua chung</h2>
            <ul className="offer-grid">
              {list.map((g) => {
                const t = totals.get(g.id)
                const joinedG = Number(t?.joined_g ?? g.organizer_g)
                const pct = Math.min(100, Math.round((joinedG / Number(g.pack_g)) * 100))
                const left = gbLeft(g, joinedG)
                return (
                  <li key={g.id} className="card offer-card gb-card">
                    <div className="offer-top">
                      <span className={`chip${GB_STATUS_TONE[g.status] ?? ''}`}>{GB_STATUS[g.status]}</span>
                      <span className="small muted">{provName.get(g.province)}{g.area ? ` · ${g.area}` : ''}</span>
                    </div>
                    <h3 className="m-0"><Link className="title" href={`/group-buys/${g.id}`}>{g.ingredient?.name_vi ?? g.ingredient_id}</Link></h3>
                    <div className="small muted">{fmtAmount(g.pack_g)} · {formatVnd(g.pack_price_vnd)}{g.supplier ? ` · ${g.supplier.name}` : ''}</div>
                    <div className="gb-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Đã đăng ký">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                    <div className="offer-facts">
                      <span className="small">{g.status === 'open' ? `Còn ${fmtAmount(left)}` : `Đủ ${fmtAmount(g.pack_g)}`}</span>
                      <strong className="mono">{per100g(gbPerG(g))}<span className="small muted"> /100 g</span></strong>
                    </div>
                    <div className="offer-foot small">
                      <span className="muted">{g.organizer?.display_name ?? 'Thành viên'}<TrustBadge t={trust.get(g.user_id)} /> · {t?.members ?? 0} người</span>
                      {g.status === 'open' && <span className="muted">Chốt {gbDaysLeft(g.deadline) === 0 ? 'hôm nay' : `sau ${gbDaysLeft(g.deadline)} ngày`}</span>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {user && (mine.length > 0 || joined.length > 0) && (
          <section className="detail-section" aria-labelledby="cua-toi">
            <div className="section-head"><h2 id="cua-toi">Của tôi</h2></div>
            {mine.length > 0 && (
              <div className="table-wrap data-table mb-m">
                <table>
                  <thead><tr><th>Đợt tôi tổ chức</th><th>Hạn chốt</th><th>Trạng thái</th><th className="num">Người</th></tr></thead>
                  <tbody>
                    {mine.map((g) => (
                      <tr key={g.id}>
                        <td><Link className="row-title" href={`/group-buys/${g.id}`}>{g.ingredient?.name_vi}</Link><div className="row-sub">{fmtAmount(g.pack_g)} · {formatVnd(g.pack_price_vnd)}</div></td>
                        <td className="small">{gbDay(g.deadline)}</td>
                        <td><span className={`chip${GB_STATUS_TONE[g.status] ?? ''}`}>{GB_STATUS[g.status]}</span></td>
                        <td className="num">{totals.get(g.id)?.members ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {joined.length > 0 && (
              <ul className="tight-list small">
                {joined.map((j) => (
                  <li key={j.group_buy_id}>
                    Bạn đăng ký <strong>{fmtAmount(j.amount_g)}</strong> <Link href={`/group-buys/${j.group_buy_id}`}>{j.gb?.ingredient?.name_vi ?? `đợt #${j.group_buy_id}`}</Link>
                    {j.gb && <> · khoảng {formatVnd(gbShareVnd(j.gb, Number(j.amount_g)))}</>}
                    {' '}· <strong>{GB_STATUS[j.gb?.status ?? ''] ?? ''}</strong>{j.paid && <span className="muted"> · đã trả tiền</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      <aside className="side-panel">
        {user && (
          <div className="card panel">
            <AreaPicker provinces={provinces} current={area} back="/group-buys" />
            <p className="small muted m-0 mt-s">Chỉ bạn thấy khu vực này. Dùng để ưu tiên đợt mua chung gần bạn.</p>
          </div>
        )}
        <div className="card panel" id="mo-dot">
          <h2 className="aside-title"><Icon name="add_circle" /> Mở đợt mua chung</h2>
          {user ? (
            <form action={createGroupBuy} className="stack">
              <label className="field">
                <span>Nguyên liệu</span>
                <select name="ingredient_id" required defaultValue={presetIng}>
                  <option value="" disabled>Chọn nguyên liệu</option>
                  {ings.map((i) => <option key={i.id} value={i.id}>{i.name_vi}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Mua ở cửa hàng</span>
                <select name="supplier_id" defaultValue={presetSup}>
                  <option value="">Chưa chọn / không có trong danh bạ</option>
                  {sups.map((s) => <option key={s.id} value={s.id}>{s.name}{s.province && provName.has(s.province) ? ` (${provName.get(s.province)})` : ''}</option>)}
                </select>
              </label>
              <div className="form-row">
                <label className="field"><span>Gói (g)</span><input name="pack_g" inputMode="decimal" required placeholder="1000" /></label>
                <label className="field"><span>Giá gói (đ)</span><input name="pack_price_vnd" inputMode="numeric" required placeholder="350000" /></label>
              </div>
              <div className="form-row">
                <label className="field"><span>Phí gửi (đ)</span><input name="shipping_vnd" inputMode="numeric" placeholder="0" /></label>
                <label className="field"><span>Phần của bạn (g)</span><input name="organizer_g" inputMode="decimal" placeholder="0" /></label>
              </div>
              <div className="form-row">
                <label className="field"><span>Mỗi phần tối thiểu (g)</span><input name="min_join_g" inputMode="decimal" placeholder="10" /></label>
                <label className="field"><span>Hạn chốt</span><input type="date" name="deadline" required min={today} max={maxDay} defaultValue={inWeek} /></label>
              </div>
              <div className="form-row">
                <label className="field">
                  <span>Nhận hàng ở</span>
                  <select name="province" required defaultValue={area ?? ''}>
                    <option value="" disabled>Chọn</option>
                    {provinces.map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
                  </select>
                </label>
                <label className="field"><span>Khu vực</span><input name="area" maxLength={80} placeholder="Quận, phường" /></label>
              </div>
              <label className="field"><span>Ghi chú</span><textarea name="note" rows={3} maxLength={800} placeholder="Hãng, cách chiết chia, chai đựng, hẹn nhận ở đâu…" /></label>
              <label className="check-line small">
                <input type="checkbox" name="agree" required />
                <span>Tôi chia đúng giá mua, không lấy lời; chiết vào chai sạch, dán nhãn tên INCI, số lô và hạn dùng.</span>
              </label>
              <p className="small muted m-0">Giá và khối lượng gói không sửa được sau khi mở, để người tham gia yên tâm.</p>
              <button className="btn pill block" type="submit">Mở đợt</button>
            </form>
          ) : (
            <p className="small"><Link href="/login?next=/group-buys%23mo-dot">Đăng nhập</Link> để mở đợt hoặc đăng ký phần.</p>
          )}
        </div>
        <div className="card panel tonal small">
          <h2 className="aside-title"><Icon name="warning" /> Lưu ý</h2>
          <ul className="tight-list m-0">
            <li>Mua chung là chia giá gốc giữa thành viên, không phải kinh doanh.</li>
            <li>Chỉ chuyển tiền khi người tổ chức đã đặt hàng, ưu tiên trả khi nhận.</li>
            <li>Hoạt chất mạnh, chất bảo quản: hỏi số lô và ảnh nhãn gốc.</li>
          </ul>
        </div>
        <p className="small muted">Chỉ cần vài chục gam? Xem <Link href="/sharing">tin chia lẻ</Link> của thành viên.</p>
      </aside>
    </div>
  )
}
