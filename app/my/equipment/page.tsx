import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { EQUIP_CATEGORY, EQUIP_CATEGORY_ORDER, EQUIP_GUIDE } from '@/lib/equipment-guide'
import EquipIcon from '@/components/make/EquipIcon'
import { addEquipmentNames, deleteCustomEquipment, saveMyEquipment } from './actions'
import IngredientNamesBox from '@/components/IngredientNamesBox'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Bộ dụng cụ của tôi' }

type Eq = { id: string; name_vi: string; category: string | null }
type Rec = { slug: string; title_vi: string; needs: string[] }

export default async function MyEquipmentPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/equipment')
  const [{ data: eq }, { data: mine }, { data: recs }, { data: customData }] = await Promise.all([
    supabase.from('equipment').select('id, name_vi, category'),
    supabase.from('user_equipment').select('equipment_id'),
    supabase.from('recipes').select('slug, title_vi, recipe_equipment(equipment_id)').eq('status', 'published').in('visibility', ['public', 'premium']).order('title_vi'),
    supabase.from('user_custom_equipment').select('id, name').order('name'),
  ])
  const custom = (customData ?? []) as { id: number; name: string }[]
  const list = (eq ?? []) as Eq[]
  const name = new Map(list.map((e) => [e.id, e.name_vi]))
  const have = new Set((mine ?? []).map((r) => r.equipment_id as string))
  const recipes: Rec[] = ((recs ?? []) as unknown as { slug: string; title_vi: string; recipe_equipment: { equipment_id: string }[] }[])
    .map((r) => ({ slug: r.slug, title_vi: r.title_vi, needs: r.recipe_equipment.map((x) => x.equipment_id) }))
    .filter((r) => r.needs.length > 0)
  const ready = recipes.filter((r) => r.needs.every((x) => have.has(x)))
  const missingOne = recipes.filter((r) => r.needs.filter((x) => !have.has(x)).length === 1)
  // Dụng cụ nên mua tiếp: mở khoá nhiều công thức nhất
  const unlock = new Map<string, number>()
  for (const r of missingOne) { const m = r.needs.find((x) => !have.has(x))!; unlock.set(m, (unlock.get(m) ?? 0) + 1) }
  const next = [...unlock.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
  const essentials = list.filter((e) => EQUIP_GUIDE[e.id]?.essential === 'all')
  const missingEssential = essentials.filter((e) => !have.has(e.id))

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Bộ dụng cụ</span></nav>
      <header className="page-head">
        <div className="head-row">
          <h1 className="m-0">Bộ dụng cụ của tôi</h1>
          <a className="btn pill" href="#them-dung-cu"><Icon name="add_circle" /> Thêm dụng cụ</a>
        </div>
        <p className="lead">
          Đánh dấu dụng cụ bạn đang có. Trang công thức sẽ báo còn thiếu gì, chế độ làm từng bước đánh dấu sẵn dụng cụ có sẵn, và bên dưới
          là các công thức bạn làm được ngay. Danh sách này chỉ bạn thấy.
        </p>
      </header>

      <Flash />
      <section className="card panel mb-m" id="them-dung-cu" aria-labelledby="them-dung-cu-h">
        <h2 id="them-dung-cu-h" className="aside-title"><Icon name="add_circle" /> Thêm dụng cụ</h2>
        <form action={addEquipmentNames} className="pantry-names">
          <IngredientNamesBox id="equip-names" name="names" rows={3} options={list.map((e) => ({ id: e.id, label: e.name_vi }))}
            label="Gõ hoặc dán tên dụng cụ, mỗi dòng một tên hoặc cách nhau bằng dấu phẩy. Tên có trong danh mục sẽ được đánh dấu; tên khác lưu là dụng cụ tự thêm."
            placeholder={'Cân điện tử, nhiệt kế\nKhuôn silicon, máy đánh trứng mini'} />
          <div className="row wrap-row">
            <button className="btn pill small-btn" type="submit"><Icon name="add_circle" /> Thêm vào bộ dụng cụ</button>
            <Link className="btn secondary pill small-btn" href="/equipment"><Icon name="handyman" /> Chọn từ Dụng cụ và thao tác</Link>
          </div>
        </form>
        {custom.length > 0 && (
          <div className="mt-s">
            <h3 className="small m-0">Dụng cụ tự thêm ({custom.length})</h3>
            <ul className="chip-list">
              {custom.map((c) => (
                <li key={c.id} className="chip">
                  {c.name}
                  <form action={deleteCustomEquipment} className="inline-form">
                    <input type="hidden" name="id" value={c.id} />
                    <button className="icon-btn tiny-btn" type="submit" aria-label={`Xoá ${c.name}`}>×</button>
                  </form>
                </li>
              ))}
            </ul>
            <p className="tiny muted m-0">Dụng cụ tự thêm chỉ để bạn ghi nhớ; gợi ý “làm được ngay” chỉ tính dụng cụ trong danh mục.</p>
          </div>
        )}
      </section>

      <div className="kit-stats">
        <div className="card stat-box"><span className="small muted">Đang có</span><strong className="mono">{have.size}/{list.length}</strong></div>
        <div className="card stat-box"><span className="small muted">Bộ tối thiểu</span><strong className="mono">{essentials.length - missingEssential.length}/{essentials.length}</strong></div>
        <div className="card stat-box"><span className="small muted">Công thức làm được ngay</span><strong className="mono">{ready.length}/{recipes.length}</strong></div>
      </div>
      {missingEssential.length > 0 && (
        <p className="notice small">Bộ tối thiểu còn thiếu: <strong>{missingEssential.map((e) => e.name_vi).join(', ')}</strong>. Nên có trước khi làm công thức đầu tiên.</p>
      )}

      <form action={saveMyEquipment}>
        {EQUIP_CATEGORY_ORDER.map((cat) => {
          const items = list.filter((e) => e.category === cat)
          if (!items.length) return null
          return (
            <section key={cat}>
              <h2 className="h3-size">{EQUIP_CATEGORY[cat]}</h2>
              <ul className="tool-grid">
                {items.map((e) => (
                  <li key={e.id}>
                    <label className="tool kit-tool">
                      <input type="checkbox" name="eq" value={e.id} defaultChecked={have.has(e.id)} />
                      <EquipIcon id={e.id} size={44} />
                      <span className="small"><strong>{e.name_vi}</strong>
                        {EQUIP_GUIDE[e.id]?.essential === 'all' && <span className="tiny muted block">bộ tối thiểu</span>}
                        {unlock.get(e.id) && !have.has(e.id) ? <span className="tiny block accent">mở thêm {unlock.get(e.id)} công thức</span> : null}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
        <div className="row sticky-save">
          <button className="btn" type="submit">Lưu bộ dụng cụ</button>
          <Link className="small" href="/equipment">Cách dùng từng dụng cụ</Link>
        </div>
      </form>

      <section>
        <h2>Làm được ngay ({ready.length})</h2>
        {ready.length ? (
          <ul className="kit-recipes">{ready.map((r) => <li key={r.slug}><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link> <Link className="tiny" href={`/recipes/${r.slug}/make`}>làm từng bước</Link></li>)}</ul>
        ) : <p className="muted small">Chưa có công thức nào đủ dụng cụ. Đánh dấu dụng cụ bạn có rồi bấm lưu.</p>}
      </section>
      {missingOne.length > 0 && (
        <section>
          <h2>Thiếu một dụng cụ ({missingOne.length})</h2>
          {next.length > 0 && <p className="small">Nên sắm tiếp: {next.map(([id, n]) => `${name.get(id) ?? id} (mở ${n} công thức)`).join(', ')}.</p>}
          <ul className="kit-recipes">
            {missingOne.map((r) => {
              const m = r.needs.find((x) => !have.has(x))!
              return (
                <li key={r.slug}><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link> <span className="tiny muted">thiếu {name.get(m) ?? m}</span></li>
              )
            })}
          </ul>
        </section>
      )}
    </>
  )
}
