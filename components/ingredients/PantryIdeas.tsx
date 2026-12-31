import Icon from '@/components/Icon'
import Link from '@/components/Link'
import NavPending from '@/components/NavPending'
import { loadRules } from '@/lib/design-load'
import { OPEN_AREAS } from '@/lib/design'
import { daysLeft } from '@/lib/ingredients'
import { loadLabData } from '@/lib/lab-load'
import { legalRules } from '@/lib/lab-warnings'
import { pantryIdeas, type PantryProduct, type Stock } from '@/lib/pantry-grow'
import { scoreTier } from '@/lib/skin'
import type { ProfileInput } from '@/lib/skin-research'
import { getViewer } from '@/lib/supabase/server'

const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 })
const list = (xs: { name: string; pct: number }[]) => xs.map((x) => `${x.name} ${vn(x.pct)}%`).join(', ')
type Skin = ProfileInput & { id: string; name: string }

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="panel pantry-ideas mb-m" id="goi-y-tu" aria-labelledby="goi-y-tu-h">
      <h2 id="goi-y-tu-h" className="pantry-tray-h"><Icon name="auto_awesome" /> Gợi ý sản phẩm từ tủ</h2>
      {children}
    </section>
  )
}
export const PantryIdeasWait = () => <Shell><p className="small muted m-0" role="status">Đang dựng công thức từ những gì bạn có…</p></Shell>

function Product({ p }: { p: PantryProduct }) {
  return (
    <li className="card idea">
      <h3>{p.name}</h3>
      <p className="m-0">{p.score !== null && <span className={`chip fit-${scoreTier(p.score)}`} title="Điểm hợp da, thang 100">Hợp da {p.score}/100</span>}</p>
      <dl className="grow-list small">
        {p.helps.length > 0 && <><dt>Hỗ trợ</dt><dd>{p.helps.join(', ').toLowerCase()}</dd></>}
        <dt>Hoạt chất</dt><dd>{p.actives.length ? list(p.actives) : 'Không có hoạt chất riêng'}</dd>
        <dt>Cách dùng</dt><dd>{p.usage[0].text}</dd>
        {p.maxG !== null && <><dt>Đủ làm</dt><dd>Khoảng {vn(p.maxG)} g{p.short && `, ${p.short} sẽ hết trước`}</dd></>}
      </dl>
      <div className="small">
        <details>
          <summary>Công thức {p.rows.length} chất</summary>
          <ul className="fix-left">{p.rows.map((r) => <li key={r.id}>{r.name} <span className="mono">{vn(r.pct)}%</span></li>)}</ul>
        </details>
        {p.notes.length > 0 && <ul className="grow-checks">{p.notes.map((x) => <li key={x}><Icon name="warning" /><span>{x}</span></li>)}</ul>}
      </div>
      <Link className="btn secondary small" href={`/lab?${p.query}`} prefetch={false}><Icon name="science" /> Mở trong Phòng pha chế</Link>
    </li>
  )
}

/** Sản phẩm hợp hồ sơ da nhất làm được chỉ bằng những gì đang có trong tủ, tính ngay trên máy chủ (lib/pantry-grow.ts). `href`: địa chỉ của trang khi đổi hồ sơ da */
export default async function PantryIdeas({ profileId, href }: { profileId?: string; href: (profileId: string) => string }) {
  const { supabase, user } = await getViewer()
  if (!user) return null
  const [pantry, sources, skins, data, rules] = await Promise.all([
    supabase.from('my_pantry').select('ingredient_id, amount_g, expires_on'),
    supabase.from('my_ingredient_sources').select('ingredient_id').eq('stage', 'in_use').not('ingredient_id', 'is', null),
    supabase.from('skin_profiles').select('id, name, skin_type, sensitivity, concerns, preferences, avoid_ingredients, allergies, pregnant_or_nursing, age_group, climate_zone, sun_exposure')
      .order('is_default', { ascending: false }).order('updated_at', { ascending: false }),
    loadLabData(),
    loadRules().catch((e) => { console.error(e); return null }),
  ])
  if (pantry.error || skins.error || !data.ingredients.length || !rules) return <Shell><p className="small m-0">Chưa dựng được gợi ý. Tải lại trang rồi thử lại.</p></Shell>
  const profiles = (skins.data as Skin[]).map((p) => ({ ...p, concerns: p.concerns ?? [], preferences: p.preferences ?? [], avoid_ingredients: p.avoid_ingredients ?? [] }))
  const skin = profiles.find((p) => p.id === profileId) ?? profiles[0]
  if (!skin) return (
    <Shell>
      <p className="small muted m-0">Tạo hồ sơ da để trang biết da bạn cần gì, rồi dựng công thức chỉ từ những thứ đang có trong tủ.</p>
      <p className="m-0"><Link className="btn secondary small" href="/my/skin"><Icon name="face" /> Tạo hồ sơ da</Link></p>
    </Shell>
  )

  const rowsOf = pantry.data as { ingredient_id: string; amount_g: number | null; expires_on: string | null }[]
  const old = new Set(rowsOf.filter((r) => (daysLeft(r.expires_on) ?? 0) < 0).map((r) => r.ingredient_id))
  const known = new Set(rowsOf.map((r) => r.ingredient_id))
  const stock: Stock[] = [
    ...rowsOf.filter((r) => !old.has(r.ingredient_id)).map((r) => ({ id: r.ingredient_id, g: r.amount_g === null ? null : Number(r.amount_g) })),
    ...((sources.data ?? []) as { ingredient_id: string }[]).filter((r) => !known.has(r.ingredient_id)).map((r) => ({ id: r.ingredient_id, g: null })),
  ]
  const x = pantryIdeas({ profile: skin, profileId: skin.id, data, rules: legalRules({ extra: {}, limits: rules.limits, areas: rules.areas, covers: rules.covers }, OPEN_AREAS), stock })
  return (
    <Shell>
      <p className="small muted m-0">
        Dựng từ {x.used} nguyên liệu bạn có và hồ sơ “{skin.name}”: {x.about}. Nước cất coi như đã có{old.size > 0 && `, ${old.size} chất hết hạn thì không dùng`}.
      </p>
      {profiles.length > 1 && (
        <nav className="chips" aria-label="Hồ sơ da dùng để gợi ý">
          {profiles.map((p) => <Link key={p.id} className={`chip${p === skin ? ' active' : ''}`} href={href(p.id)} scroll={false} prefetch={false} aria-current={p === skin || undefined}>{p.name}<NavPending /></Link>)}
        </nav>
      )}
      {x.products.length > 0
        ? <ul className="idea-list">{x.products.map((p) => <Product key={p.form} p={p} />)}</ul>
        : <p className="m-0">Tủ chưa đủ để làm trọn một sản phẩm hợp hồ sơ này.{x.lacks.length > 0 && ' Thêm một trong các loại dưới đây là làm được nhiều hơn.'}</p>}
      {(x.lacks.length > 0 || x.wants.length > 0) && (
        <div className="small">
          <h3 className="aside-title"><Icon name="add_circle" /> Nên thêm vào tủ</h3>
          <ul className="fix-left">
            {x.wants.map((w) => <li key={w.concern}><Link href={`/ingredients/${w.id}`} prefetch={false}>{w.name}</Link>: tủ chưa có hoạt chất cho {w.concern.toLowerCase()}</li>)}
            {x.lacks.map((l) => <li key={l.name}><Link href={`/ingredients?fn=${l.fn}#thu-vien`} prefetch={false}>{l.name[0].toUpperCase() + l.name.slice(1)}</Link>: để làm {l.forms.join(', ').toLowerCase()}</li>)}
          </ul>
        </div>
      )}
      {x.products.length > 0 && <p className="small muted m-0">Kết quả tính trên giấy, hãy pha mẻ nhỏ và thử ở mặt trong cánh tay trước.</p>}
    </Shell>
  )
}
