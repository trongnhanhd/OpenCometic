import { Fragment } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import AutoSubmitSearch from '@/components/AutoSubmitSearch'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import ProductFields, { type LabelRow } from '@/components/products/ProductFields'
import { byUrgency, flagsOf, fullDay, isDay, KHO, leftText, PRODUCT_KIND, PRODUCT_SELECT, bestBy, type MyProduct } from '@/lib/my-products'
import { vnToday } from '@/lib/reminders'
import { foldVi } from '@/lib/search'
import { getViewer } from '@/lib/supabase/server'
import { dropProduct, openProduct, saveProduct, setProductMail, stepProduct } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Kho mỹ phẩm', robots: { index: false } }

const VIEWS = { truoc: 'Cần dùng trước', sap: 'Sắp hết', het: 'Đã dùng hết' } as const
type View = keyof typeof VIEWS

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  if (!user) redirect(`/login?next=${encodeURIComponent(`${KHO}${Object.keys(sp).length ? `?${new URLSearchParams(sp as Record<string, string>)}` : ''}`)}`)
  const [{ data }, { data: labelData }, { count: mailOn }, { count: muted }] = await Promise.all([
    supabase.from('my_products').select(PRODUCT_SELECT).order('id').limit(500),
    supabase.from('label_analyses').select('id, label_text').order('created_at', { ascending: false }).limit(50),
    supabase.from('product_mail_optins').select('user_id', { count: 'exact', head: true }),
    supabase.from('reminder_email_optouts').select('user_id', { count: 'exact', head: true }).eq('user_id', user.id),
  ])
  const today = vnToday()
  const labels = (labelData ?? []) as LabelRow[]
  const all = ((data ?? []) as MyProduct[]).sort(byUrgency).map((p) => ({ ...p, f: flagsOf(p, today) }))
  const over = all.filter((p) => p.f.over)
  const soon = all.filter((p) => p.f.soon)
  const pick: Record<View, typeof all> = { truoc: [...over, ...soon], sap: all.filter((p) => p.f.low), het: all.filter((p) => p.f.out) }
  const view = sp.loc && Object.hasOwn(VIEWS, sp.loc) && pick[sp.loc as View].length ? (sp.loc as View) : null
  const q = (sp.q ?? '').trim().slice(0, 80)
  const rows = (view ? pick[view] : all).filter((p) => !q || foldVi(`${p.name} ${PRODUCT_KIND[p.kind]} ${p.note ?? ''}`).includes(foldVi(q)))

  // Chỉ dựng biểu mẫu cho món đang sửa: kho 500 món mà món nào cũng kèm biểu mẫu thì trang rất nặng
  const editing = all.find((p) => String(p.id) === sp.sua)?.id
  const here = (o: { loc?: string; sua?: string }) => {
    const u = new URLSearchParams(Object.entries({ loc: view ?? undefined, q: q || undefined, ...o }).filter((x): x is [string, string] => !!x[1]))
    return `${KHO}${u.size ? `?${u}` : ''}`
  }

  // Điền sẵn từ ô tính hạn ở trang giới thiệu, hoặc từ báo cáo phân tích nhãn
  const label = labels.find((l) => String(l.id) === sp.nhan)
  const months = Number(sp.pao)
  const draft = {
    name: (sp.ten ?? '').slice(0, 120), analysis_id: label?.id ?? null, opened_on: isDay(sp.mo ?? '') ? sp.mo! : null, expires_on: isDay(sp.hsd ?? '') ? sp.hsd! : null,
    pao_months: Number.isInteger(months) && months >= 1 && months <= 60 ? months : null,
  }
  const filled = !!(draft.name || draft.analysis_id || draft.opened_on || draft.expires_on)

  return (
    <>
      <header className="page-head">
        <h1>Kho mỹ phẩm</h1>
        <p className="lead">Ghi các lọ đang có để biết lọ nào cần dùng trước, lọ nào sắp hết. Chỉ bạn thấy kho này.</p>
      </header>
      <Flash />

      {over.length + soon.length > 0 && (
        <div className="status-card mb-m">
          <Icon name="schedule" />
          <p className="m-0">
            {over.length > 0 && <><strong>Đã quá hạn:</strong> {over.slice(0, 4).map((p) => p.name).join(', ')}{over.length > 4 && ` và ${over.length - 4} món nữa`}. </>}
            {soon.length > 0 && <><strong>Dùng trong 30 ngày tới:</strong> {soon.slice(0, 4).map((p) => `${p.name} (${leftText(p.f.left!)})`).join(', ')}{soon.length > 4 && ` và ${soon.length - 4} món nữa`}.</>}
          </p>
        </div>
      )}

      <details className="card panel mb-m product-add" id="them" open={all.length === 0 || filled}>
        <summary><Icon name="add_circle" /> Thêm sản phẩm</summary>
        {label && <p className="small m-0">Đang gắn với nhãn bạn vừa phân tích. Đặt tên cho sản phẩm rồi bấm Thêm vào kho.</p>}
        <form action={saveProduct} className="stack" key={all.length}>
          <ProductFields value={draft} labels={labels} more={!!label} />
          <div><button className="btn pill" type="submit"><Icon name="add" /> Thêm vào kho</button></div>
        </form>
      </details>

      {all.length > 0 && (
        <section className="mb-l" aria-labelledby="dang-co">
          <div className="section-head"><h2 id="dang-co">Đang có</h2><span className="count-pill">{all.length - pick.het.length}</span></div>
          {all.length > 5 && (
            <form className="product-find" action={KHO} role="search">
              {view && <input type="hidden" name="loc" value={view} />}
              <AutoSubmitSearch className="search-pill" name="q" value={q} placeholder="Tìm trong kho" aria-label="Tìm trong kho" />
            </form>
          )}
          {(Object.keys(VIEWS) as View[]).some((v) => pick[v].length > 0) && (
            <nav className="chips" aria-label="Lọc kho">
              <Link className={`chip${view ? '' : ' active'}`} href={here({ loc: undefined })} aria-current={view ? undefined : 'true'} scroll={false}>Tất cả ({all.length})</Link>
              {(Object.keys(VIEWS) as View[]).filter((v) => pick[v].length > 0).map((v) => (
                <Link key={v} className={`chip${view === v ? ' active' : ''}`} href={here({ loc: v })} aria-current={view === v ? 'true' : undefined} scroll={false}>{VIEWS[v]} ({pick[v].length})</Link>
              ))}
            </nav>
          )}
          {rows.length === 0 && <p className="muted">Không có món nào khớp “{q}”.</p>}
          {rows.length > 0 && (
            <div className="table-wrap data-table">
              <table className="pantry-table product-table">
                <thead><tr><th>Sản phẩm</th><th>Số lượng</th><th>Nên dùng trước</th><th><span className="sr-only">Sửa</span></th></tr></thead>
                <tbody>
                  {rows.map((p) => {
                    const by = bestBy(p)
                    return (
                      <Fragment key={p.id}>
                      <tr className={p.f.over ? 'is-expired' : undefined}>
                        <td>
                          <span className="row-title">{p.name}</span>
                          <div className="row-sub">{PRODUCT_KIND[p.kind]}{p.note && ` · ${p.note}`}{p.analysis_id && <> · <Link href={`/giai-ma-nhan?id=${p.analysis_id}#ket-qua`} prefetch={false}>Xem thành phần</Link></>}</div>
                        </td>
                        <td>
                          <form action={stepProduct} className="product-step">
                            <input type="hidden" name="id" value={p.id} />
                            <button type="submit" name="by" value="-1" disabled={p.quantity === 0} aria-label={`Dùng hết một ${p.name}`} title="Dùng hết một món"><Icon name="remove" /></button>
                            <span className={p.f.low ? 'low-stock' : undefined}>{p.quantity === 0 ? 'Hết' : p.quantity}</span>
                            <button type="submit" name="by" value="1" aria-label={`Nhập thêm một ${p.name}`} title="Nhập thêm một món"><Icon name="add" /></button>
                          </form>
                          {p.f.low && !p.f.out && <div className="row-sub price-up">sắp hết</div>}
                        </td>
                        <td className="small">
                          {by && !p.f.out ? (
                            <>
                              {fullDay(by.day)}
                              <div className={`row-sub${p.f.over ? ' price-up' : p.f.soon ? ' warn-text' : ''}`}>{leftText(p.f.left!)}{by.by === 'opened' && `, mở nắp ${fullDay(p.opened_on!)}`}</div>
                            </>
                          ) : <span className="muted">{p.f.out ? '—' : 'Chưa ghi hạn'}</span>}
                        </td>
                        <td className="price-actions right">
                          <div className="price-actions-inner">
                            {!p.opened_on && p.quantity > 0 && (
                              <form action={openProduct}><input type="hidden" name="id" value={p.id} /><button className="btn secondary pill small-btn" type="submit">Mở nắp hôm nay</button></form>
                            )}
                            <Link className="btn secondary pill small-btn" href={here({ sua: editing === p.id ? undefined : String(p.id) })} scroll={false} aria-label={`${editing === p.id ? 'Đóng ô sửa' : 'Sửa'} ${p.name}`} aria-expanded={editing === p.id}>{editing === p.id ? 'Đóng' : 'Sửa'}</Link>
                          </div>
                        </td>
                      </tr>
                      {editing === p.id && (
                        <tr className="product-edit">
                          <td colSpan={4}>
                            <form action={saveProduct} className="stack">
                              <input type="hidden" name="id" value={p.id} />
                              <ProductFields value={p} labels={labels} more={p.low_at !== null || !!p.note || !!p.analysis_id} />
                              <div className="row wrap-row pantry-actions">
                                <button className="btn pill small-btn" type="submit">Lưu</button>
                                <button className="link-btn small" type="submit" formAction={dropProduct} formNoValidate>Bỏ khỏi kho</button>
                              </div>
                            </form>
                          </td>
                        </tr>
                      )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="small muted">Nút trừ là đã dùng hết một món: ngày mở nắp được bỏ trống cho món kế tiếp.</p>
        </section>
      )}

      <section className="card account-section" id="nhac-han" aria-labelledby="h-nhac-han">
        <h2 id="h-nhac-han"><Icon name="notifications" /> Nhắc hạn</h2>
        <p className="small muted">
          Có món quá hạn hoặc còn dưới 30 ngày thì trang nhắc mỗi tuần một lần ở mục Thông báo. Bạn có thể nhận thêm qua email.
          {!!muted && <> Bạn đang tắt mọi thư nhắc ở trang <Link href="/my/account#thu-nhac">Tài khoản</Link>, bật lại ở đó thì mới có thư.</>}
        </p>
        <form action={setProductMail} className="row-actions">
          <span className={`chip${mailOn && !muted ? ' mint' : ''}`}>{mailOn && !muted ? 'Đang gửi email' : 'Không gửi email'}</span>
          <button className="btn secondary pill" type="submit" name="on" value={mailOn ? '0' : '1'}>{mailOn ? 'Tắt thư nhắc' : 'Nhận thư nhắc'}</button>
        </form>
      </section>
      <p className="small muted">Hạn dùng là mốc để kiểm tra, không thay cho mũi và mắt của bạn. Lọ đổi mùi, đổi màu hoặc tách lớp thì ngừng dùng dù còn hạn.</p>
    </>
  )
}
