import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { DIFFICULTY, formatVnd, label } from '@/lib/labels'
import { getViewer } from '@/lib/supabase/server'
import { dropRecipePrice, saveMadeSettings, saveRecipePrice, setMadeOpen } from './actions'
import Makers from './Makers'
import PriceTable, { type LevelPrice } from './PriceTable'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đặt làm' }

type Db = Awaited<ReturnType<typeof getViewer>>['supabase']
type Settings = { open: boolean; self: boolean; groups: boolean; group_hours: number; group_pay_hours: number; allow_cod: boolean; lead_days: number; max_gram: number; producer: string | null }
type Own = { recipe_id: string; off: boolean; base_vnd: number | null; step_vnd: number | null; recipe: { slug: string; title_vi: string; difficulty: string } }

async function Prices({ db, prices, maxGram, ct }: { db: Db; prices: LevelPrice[]; maxGram: number; ct?: string }) {
  const [{ data: own }, { data: recipes }] = await Promise.all([
    db.from('made_recipe_prices').select('recipe_id, off, base_vnd, step_vnd, recipe:recipes(slug, title_vi, difficulty)').limit(500),
    db.from('recipes').select('slug, title_vi').eq('status', 'published').order('title_vi').limit(1000),
  ])
  const list = ((own ?? []) as unknown as Own[]).sort((a, b) => a.recipe.title_vi.localeCompare(b.recipe.title_vi, 'vi'))
  const editing = list.find((x) => x.recipe.slug === ct)
  const named = ((recipes ?? []) as { slug: string; title_vi: string }[]).find((r) => r.slug === ct)?.title_vi
  return (
    <>
      <section><h2>Giá theo độ khó</h2><PriceTable key={JSON.stringify(prices)} prices={prices} maxGram={maxGram} /></section>

      <section className="mt-l" id="gia-rieng" aria-labelledby="gia-rieng-h">
        <h2 id="gia-rieng-h">Giá riêng cho từng công thức</h2>
        <form key={ct ?? ''} action={saveRecipePrice} className="promo-form">
          <label className="field"><span>Công thức</span><input name="recipe" list="made-recipes" required autoComplete="off" defaultValue={editing?.recipe.title_vi ?? named ?? ''} placeholder="Gõ tên công thức" /></label>
          <datalist id="made-recipes">{((recipes ?? []) as { slug: string; title_vi: string }[]).map((r) => <option key={r.slug} value={r.title_vi} />)}</datalist>
          <label className="field"><span>50 g đầu (đ)</span><input name="base" type="number" min={1000} max={50000000} step={1000} defaultValue={editing?.base_vnd ?? ''} /></label>
          <label className="field"><span>Mỗi 50 g thêm (đ)</span><input name="step" type="number" min={0} max={50000000} step={1000} defaultValue={editing?.step_vnd ?? ''} /></label>
          <label className="check-line"><input type="checkbox" name="off" defaultChecked={editing?.off} /> Không nhận làm</label>
          <button className="btn pill" type="submit">Lưu</button>
        </form>
        {list.length === 0 ? <p className="small muted">Chưa công thức nào có giá riêng: tất cả dùng bảng giá theo độ khó.</p> : (
          <div className="table-wrap data-table"><table className="small">
            <thead><tr><th>Công thức</th><th>Độ khó</th><th className="num">50 g đầu</th><th className="num">Mỗi 50 g thêm</th><th><span className="sr-only">Việc</span></th></tr></thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.recipe_id}>
                  <td><Link href={`/recipes/${x.recipe.slug}`}>{x.recipe.title_vi}</Link></td>
                  <td>{label(DIFFICULTY, x.recipe.difficulty)}</td>
                  {x.off ? <td colSpan={2}><span className="chip danger">Không nhận làm</span></td> : <><td className="num" data-label="50 g đầu">{formatVnd(x.base_vnd)}</td><td className="num" data-label="Mỗi 50 g thêm">{formatVnd(x.step_vnd)}</td></>}
                  <td><div className="row-actions"><Link className="btn secondary pill small-btn" href={`/admin/dat-lam?ct=${x.recipe.slug}#gia-rieng`}>Sửa</Link><form action={dropRecipePrice}><input type="hidden" name="id" value={x.recipe_id} /><button className="btn secondary pill small-btn" type="submit">Bỏ giá riêng</button></form></div></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  )
}

function SettingsForm({ settings: s }: { settings: Settings }) {
  return (
    <section aria-label="Cài đặt">
      <form action={saveMadeSettings} className="card panel stack">
        <div className="field-grid two">
          <label className="field"><span>Số ngày làm, tính từ lúc nhận tiền (COD: lúc nhận đơn)</span><input name="lead_days" type="number" min={1} max={60} step={1} required defaultValue={s.lead_days} /></label>
          <label className="field"><span>Khối lượng tối đa mỗi sản phẩm (g)</span><input name="max_gram" type="number" min={50} max={5000} step={50} required defaultValue={s.max_gram} /></label>
        </div>
        <label className="field"><span>Nơi OpenCosmetic làm và số giấy chứng nhận, hiện cho khách</span><input name="producer" minLength={2} maxLength={300} defaultValue={s.producer ?? ''} placeholder="Để trống thì không hiện" /></label>
        <label className="check-line"><input type="checkbox" name="self" defaultChecked={s.self} /> <span>OpenCosmetic tự nhận làm. Bỏ tích thì khách phải chọn cửa hàng hoặc chuyên gia đã xác nhận</span></label>
        <label className="check-line"><input type="checkbox" name="groups" defaultChecked={s.groups} /> <span>Cho khách đặt chung: giá cả mẻ chia theo khối lượng mỗi người đặt</span></label>
        <div className="field-grid two">
          <label className="field"><span>Đặt chung: khoá đơn sau (giờ)</span><input name="group_hours" type="number" min={1} max={168} step={1} required defaultValue={s.group_hours} /></label>
          <label className="field"><span>Đặt chung: hạn trả tiền sau khi khoá (giờ)</span><input name="group_pay_hours" type="number" min={1} max={168} step={1} required defaultValue={s.group_pay_hours} /></label>
        </div>
        <label className="check-line"><input type="checkbox" name="allow_cod" defaultChecked={s.allow_cod} /> <span>Cho trả tiền khi nhận hàng (COD), chỉ với đơn OpenCosmetic làm</span></label>
        <p className="small muted m-0">Phí gửi dùng chung với bộ kit, sửa ở <Link href="/admin/bo-kit?muc=cai-dat">Phí gửi, giữ hàng</Link>.</p>
        <div><button className="btn pill" type="submit">Lưu cài đặt</button></div>
      </form>
    </section>
  )
}

const TABS = [
  { key: 'gia', label: 'Giá', icon: 'payments' },
  { key: 'noi-lam', label: 'Nơi làm', icon: 'storefront' },
  { key: 'cai-dat', label: 'Cài đặt', icon: 'tune' },
] as const

export default async function AdminMade({ searchParams }: { searchParams: Promise<{ muc?: string; ct?: string; sua?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/dat-lam')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const [{ data: prices }, { data: settings }, { count: waiting }] = await Promise.all([
    supabase.from('made_prices').select('difficulty, base_vnd, step_vnd'),
    supabase.from('made_settings').select('open, self, groups, group_hours, group_pay_hours, allow_cod, lead_days, max_gram, producer').maybeSingle(),
    supabase.from('made_makers').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ])
  const s = settings as Settings | null
  if (!s || !prices?.length) return <p className="error">Chưa đọc được bảng giá. Tải lại trang để thử lại.</p>
  const tab = TABS.find((t) => t.key === sp.muc)?.key ?? 'gia'
  return (
    <>
      <header className="page-head">
        <h1>Đặt làm</h1>
        <p className="lead">Khách nhờ OpenCosmetic, cửa hàng hoặc chuyên gia bạn đã xác nhận làm sẵn sản phẩm. Đơn nằm ở <Link href="/admin/don-hang?loai=dat-lam">Đơn hàng, mục Đặt làm</Link>, các đợt đang gom ở <Link href="/dat-lam-chung">Đặt làm chung</Link>.</p>
      </header>
      <Flash />
      <section className={`card panel made-switch${s.open ? ' on' : ''}`} aria-labelledby="nhan-don">
        <div>
          <h2 id="nhan-don" className="m-0">{s.open ? 'Đang nhận đơn' : 'Đang tắt nhận đơn'}</h2>
          <p className="small m-0">{s.open ? 'Nút Đặt làm hiện trên mọi công thức đã đăng, công thức Pro, giỏ đi chợ và Phòng pha chế.' : 'Khách chưa thấy nút Đặt làm. Bạn vẫn thấy để đặt thử.'}</p>
        </div>
        {s.open ? (
          <form action={setMadeOpen}><input type="hidden" name="open" value="0" /><button className="btn secondary pill" type="submit">Tắt nhận đơn</button></form>
        ) : (
          <ConfirmForm action={setMadeOpen} ask={{
            title: 'Mở nhận đơn đặt làm?', yes: 'Mở nhận đơn',
            text: 'Bán mỹ phẩm làm sẵn ở Việt Nam cần giấy chứng nhận đủ điều kiện sản xuất mỹ phẩm và số tiếp nhận phiếu công bố cho từng sản phẩm. Bạn có thể tự có giấy tờ hoặc giao cho cơ sở đã có.',
            check: 'Tôi đã có giấy tờ, hoặc đã có cơ sở đủ điều kiện làm giúp',
          }}><input type="hidden" name="open" value="1" /><button className="btn pill" type="submit">Mở nhận đơn</button></ConfirmForm>
        )}
      </section>
      <nav className="chips mt-l mb-l" aria-label="Mục">
        {TABS.map((t) => <Link key={t.key} className={`chip big${t.key === tab ? ' active' : ''}`} aria-current={t.key === tab ? 'page' : undefined} href={`/admin/dat-lam${t.key === 'gia' ? '' : `?muc=${t.key}`}`}><Icon name={t.icon} /> {t.label}{t.key === 'noi-lam' && !!waiting && ` (${waiting} chờ)`}</Link>)}
      </nav>
      {tab === 'gia' ? <Prices db={supabase} prices={prices as LevelPrice[]} maxGram={s.max_gram} ct={sp.ct} /> : tab === 'noi-lam' ? <Makers db={supabase} edit={sp.sua} /> : <SettingsForm settings={s} />}
    </>
  )
}
