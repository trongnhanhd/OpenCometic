import type { Metadata } from 'next'
import Link from '@/components/Link'
import { getViewer } from '@/lib/supabase/server'
import { EQUIP_CATEGORY, EQUIP_CATEGORY_ORDER, EQUIP_GUIDE, TECHNIQUES } from '@/lib/equipment-guide'
import EquipIcon from '@/components/make/EquipIcon'
import LabBasics from '@/components/make/LabBasics'
import RecipeTabs from '@/components/recipes/RecipeTabs'
import Icon from '@/components/Icon'
import { BuyButtons, BuyNote } from '@/components/BuyLinks'
import { loadBuyLinks } from '@/lib/buy-links-load'
import Flash from '@/components/Flash'
import { toggleEquipmentItem } from '@/app/my/equipment/actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Dụng cụ và Thao tác Pha chế Chuẩn R&D',
  description: '5 dụng cụ thiết yếu khi tự làm mỹ phẩm và kỹ thuật pha chế theo thứ tự Pha A, B, C: phân tán, gia nhiệt 70–75 °C, nhũ hoá, thêm pha nguội dưới 40 °C, đo pH.',
  alternates: { canonical: '/equipment' },
}

const T_MIN = 20
const T_MAX = 90
const at = (c: number) => `${((c - T_MIN) / (T_MAX - T_MIN)) * 100}%`

export default async function EquipmentPage() {
  const { supabase, user } = await getViewer()
  const [{ data: eq }, { data: uses }, { data: mineData }, buyLinks] = await Promise.all([
    supabase.from('equipment').select('id, name_vi, category, note'),
    supabase.from('recipe_equipment').select('equipment_id'),
    user ? supabase.from('user_equipment').select('equipment_id') : Promise.resolve({ data: [] }),
    loadBuyLinks('equipment'),
  ])
  const have = new Set(((mineData ?? []) as { equipment_id: string }[]).map((r) => r.equipment_id))
  const count = new Map<string, number>()
  for (const u of uses ?? []) count.set(u.equipment_id, (count.get(u.equipment_id) ?? 0) + 1)
  const list = (eq ?? []) as { id: string; name_vi: string; category: string | null; note: string | null }[]
  const name = new Map(list.map((e) => [e.id, e.name_vi]))
  const essentials = list.filter((e) => EQUIP_GUIDE[e.id]?.essential)
  const missingEssentials = essentials.filter((e) => !have.has(e.id))
  const toggle = (e: { id: string; name_vi: string }) => user ? (
    <form action={toggleEquipmentItem} className="lib-add equip-own">
      <input type="hidden" name="equipment_id" value={e.id} />
      <input type="hidden" name="op" value={have.has(e.id) ? 'remove' : 'add'} />
      <input type="hidden" name="back" value={`/equipment#${e.id}`} />
      <button type="submit" className={`btn secondary small hold-xl${have.has(e.id) ? ' on' : ''}`}
        aria-label={have.has(e.id) ? `Bỏ ${e.name_vi} khỏi bộ dụng cụ` : `Thêm ${e.name_vi} vào bộ dụng cụ`}>
        {have.has(e.id) ? <><Icon name="check" /> Có trong bộ dụng cụ</> : <><Icon name="add" /> Thêm vào bộ dụng cụ</>}
      </button>
    </form>
  ) : null

  const toolsTab = (
    <>
      <section id="bo-toi-thieu">
        <h2>Bộ dụng cụ tối thiểu của bạn</h2>
        <p className="small muted">Gồm cả đồ bảo hộ, cồn và chai lọ. <Link href="/my/equipment">Đánh dấu dụng cụ bạn đang có</Link> để biết công thức nào làm được ngay.</p>
        {user && missingEssentials.length > 0 && (
          <form action={toggleEquipmentItem} className="mb-s">
            {missingEssentials.map((e) => <input key={e.id} type="hidden" name="equipment_id" value={e.id} />)}
            <input type="hidden" name="op" value="add" />
            <input type="hidden" name="back" value="/equipment" />
            <button type="submit" className="btn small"><Icon name="add_circle" /> Thêm {missingEssentials.length} dụng cụ còn thiếu vào bộ dụng cụ</button>
          </form>
        )}
        {user && essentials.length > 0 && missingEssentials.length === 0 && <p className="small"><Icon name="check_circle" /> Bạn đã có đủ bộ dụng cụ tối thiểu.</p>}
        <ul className="tool-grid">
          {essentials.map((e) => (
            <li key={e.id}><a className="tool" href={`#${e.id}`}><EquipIcon id={e.id} size={44} /><span className="small"><strong>{e.name_vi}</strong>{EQUIP_GUIDE[e.id].essential === 'water' && <span className="tiny muted block">khi có nước</span>}</span></a></li>
          ))}
        </ul>
      </section>

      <h2>Cách dùng từng dụng cụ</h2>
      {Object.keys(buyLinks).length > 0 && <div className="mb-s"><BuyNote /></div>}
      <div className="equip-cards">
        {EQUIP_CATEGORY_ORDER.flatMap((cat) => list.filter((e) => e.category === cat)).map((e) => {
          const g = EQUIP_GUIDE[e.id]
          return (
            <article key={e.id} id={e.id} className="card equip-card">
              <div className="equip-head">
                <EquipIcon id={e.id} size={56} title={e.name_vi} />
                <div>
                  <h3 className="m-0">{e.name_vi}</h3>
                  <div className="tiny muted">{EQUIP_CATEGORY[e.category!]} · {count.get(e.id) ? `dùng trong ${count.get(e.id)} công thức` : 'chưa có công thức nào ghi'}{g?.essential && ' · nên có'}</div>
                </div>
              </div>
              {toggle(e)}
              <BuyButtons kind="equipment" id={e.id} name={e.name_vi} links={buyLinks[e.id]} source="other" />
              {e.note && <p className="small m-xs">{e.note}</p>}
              {g && (
                <>
                  <div className="small"><strong>Cách dùng</strong></div>
                  <ol className="small tight-list">{g.use.map((u) => <li key={u}>{u}</li>)}</ol>
                  <div className="small"><strong className="warn-text">Lỗi hay gặp</strong></div>
                  <ul className="small tight-list">{g.mistakes.map((u) => <li key={u}>{u}</li>)}</ul>
                  {g.buy && <p className="tiny muted m-0">Nên mua: {g.buy}</p>}
                </>
              )}
            </article>
          )
        })}
      </div>
    </>
  )
  const techTab = (
    <>
      <section>
        <h2>Cách làm từng thao tác</h2>
        <p className="small muted">Bấm vào từng thao tác để xem cách làm. Công thức không đun bỏ qua bước đun và nhũ hoá; công thức không có nước bỏ qua đo pH.</p>
        <ol className="tech-strip">
          {TECHNIQUES.map((t, i) => (
            <li key={t.id}>
              <a href={`#${t.id}`}>
                <span className="tech-n">{i + 1}</span>
                <EquipIcon id={t.id} size={40} />
                <span className="small">{t.name}</span>
                {t.temp && <span className="tiny muted">{t.temp[0]}–{t.temp[1]} °C</span>}
              </a>
            </li>
          ))}
        </ol>
      </section>
      <div className="tech-cards">
        {TECHNIQUES.map((t, i) => (
          <article key={t.id} id={t.id} className="card tech-card">
            <div className="equip-head">
              <EquipIcon id={t.id} size={64} title={t.name} />
              <div>
                <div className="tiny muted">Thao tác {i + 1}</div>
                <h3 className="m-0">{t.name}</h3>
                <div className="small muted">{t.when}</div>
              </div>
            </div>
            {t.temp && (
              <div className="gauge" role="img" aria-label={`Nhiệt độ ${t.temp[0]}–${t.temp[1]} °C`}>
                <div className="gauge-track">
                  <span className={`gauge-band${t.temp[1] <= 45 ? ' cool' : ''}`} style={{ left: at(t.temp[0]), width: `calc(${at(t.temp[1])} - ${at(t.temp[0])})` }} />
                  <span className="gauge-40" style={{ left: at(40) }} />
                </div>
                <div className="gauge-ticks tiny">{[20, 40, 60, 80].map((c) => <span key={c} style={{ left: at(c) }}>{c}°</span>)}</div>
              </div>
            )}
            <ol className="tech-steps small">{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            {t.equipment.length > 0 && (
              <div className="make-tools">
                {t.equipment.map((id) => <a key={id} className="make-tool" href={`#${id}`}><EquipIcon id={id} size={32} /><span className="tiny">{name.get(id) ?? id}</span></a>)}
              </div>
            )}
            <div className="make-tip small"><strong>Tránh:</strong> {t.mistakes.join(' ')}</div>
          </article>
        ))}
      </div>
    </>
  )

  return (
    <>
      <header className="page-head">
        <h1>Dụng cụ và Thao tác Pha chế Chuẩn R&amp;D</h1>
        <p className="lead">
          Bạn không cần đầu tư hàng chục triệu đồng cho thiết bị phòng thí nghiệm ngay từ đầu, nhưng cần trang bị đúng các dụng cụ cơ bản dưới đây
          để đảm bảo độ chính xác của công thức.
        </p>
      </header>
      <Flash />

      <RecipeTabs label="Dụng cụ và thao tác" fromTop tabs={[
        { key: 'co-ban', label: 'Cơ bản', content: <LabBasics /> },
        { key: 'dung-cu', label: 'Từng dụng cụ', badge: <span className="count-pill">{list.length}</span>, content: toolsTab },
        { key: 'thao-tac', label: 'Từng thao tác', badge: <span className="count-pill">{TECHNIQUES.length}</span>, content: techTab },
      ]} />
    </>
  )
}
