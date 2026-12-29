import Link from '@/components/Link'
import { getViewer } from '@/lib/supabase/server'
import Icon, { type IconName } from '@/components/Icon'
import { CATEGORY, DIFFICULTY, REQUEST_STATUS, REQUEST_TYPE, SKIN, formatVnd, label } from '@/lib/labels'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import ProTemplates from '@/components/recipes/ProTemplates'
import DesignForm from '@/components/recipes/DesignForm'
import { loadMySkin, skinMatches } from '@/lib/my-skin'
import type { RawParams } from '@/lib/library-filters'
import { vialShape } from '@/lib/vial'
import MadeLink from '../made/MadeLink'
import SkinMatchBadge from '../skin/SkinMatchBadge'
import Vial from './Vial'

const REQ_CHIP: Record<string, string> = { quoted: 'ai', paid: 'mint', in_progress: 'mint', shipped: 'mint', delivered: 'mint', cancelled: 'danger' }
type Req = { id: string; status: string; request_type: string; product_form: string; price_vnd: number | null; created_at: string; recipe: { slug: string; title_vi: string } | null }

type Row = {
  id: string; slug: string; title_vi: string; description_vi: string | null; category: string; difficulty: string
  skin_types: string[]; benefits_vi: string | null; target_users_vi: string | null
}

const STANDARDS: { group: string; icon: IconName; items: string[] }[] = [
  { group: 'Công thức', icon: 'science', items: ['Tỷ lệ từng thành phần theo pha, ghi rõ vai trò', 'Nhiệt độ từng pha, hạn dùng và cách bảo quản', 'Qua kiểm tra tự động: tổng 100%, chất bảo quản, pH, giới hạn EU/ASEAN'] },
  { group: 'Quy trình', icon: 'verified', items: ['Ít nhất 5 bước mô tả chi tiết', 'Danh sách dụng cụ đầy đủ', 'Tính khối lượng theo mẻ, bản in và file tải về'] },
  { group: 'Công dụng', icon: 'biotech', items: ['Công dụng và hiệu quả mong đợi', 'Cách dùng: liều lượng, tần suất, thời điểm'] },
  { group: 'Đối tượng', icon: 'warning', items: ['Đối tượng và loại da / tóc phù hợp', 'Ai không nên dùng, cách thử phản ứng'] },
]

/**
 * Tab "Công thức Pro" trên trang công thức: công thức do ban biên tập soạn, công thức ý tưởng dành cho gói Pro, nút Đặt thiết kế (mở biểu mẫu khi ?dat=1),
 * yêu cầu thiết kế của tôi và bộ tiêu chuẩn.
 */
export default async function ProTab({ params }: { params: RawParams }) {
  const dat = params.dat === '1'
  const hs = params.hs
  const { supabase, user, isPremium } = await getViewer()
  const [{ data }, { data: skinRows }, { data: mine }] = await Promise.all([
    supabase
      .from('recipes')
      .select('id, slug, title_vi, description_vi, category, difficulty, skin_types, benefits_vi, target_users_vi')
      .eq('visibility', 'premium')
      .eq('status', 'published')
      .order('updated_at', { ascending: false }),
    dat && user && isPremium
      ? supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('created_at')
      : Promise.resolve({ data: null }),
    user
      ? supabase.from('custom_requests')
          .select('id, status, request_type, product_form, price_vnd, created_at, recipe:recipes!custom_requests_recipe_id_fkey(slug, title_vi)')
          .eq('member_id', user.id).order('created_at', { ascending: false }).limit(10)
      : Promise.resolve({ data: null }),
  ])
  const list = (data ?? []) as Row[]
  const match = await skinMatches(supabase, list.map((r) => r.id), await loadMySkin())
  const skins = (skinRows ?? []) as SkinProfile[]
  const skin = skins.find((p) => p.id === hs) ?? skins.find((p) => p.is_default) ?? skins[0] ?? null
  const reqs = (mine ?? []) as unknown as Req[]
  return (
    <>
      <div className="pro-bar">
        <p className="muted small m-0">
          Ai cũng xem được tên và tóm tắt. Thành viên Pro xem đủ % từng pha, cách làm, bản in, và đặt thiết kế công thức riêng theo làn da.
        </p>
        <div className="pro-bar-actions">
          {!isPremium && <Link className="btn pill secondary" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Nâng cấp Pro</Link>}
          <Link className={`btn pill${dat ? ' secondary' : ''}`} href={dat ? '/?tab=pro' : '/?tab=pro&dat=1#dat-thiet-ke'} aria-expanded={!!dat}>
            <Icon name="design_services" /> {dat ? 'Đóng biểu mẫu' : 'Đặt thiết kế'}
          </Link>
        </div>
      </div>

      {dat && (!user ? (
        <div className="card paywall" id="dat-thiet-ke"><strong>Đăng nhập để đặt thiết kế công thức riêng.</strong> <Link className="btn pill" href="/login?next=/exclusive">Đăng nhập</Link></div>
      ) : !isPremium ? (
        <div className="card paywall" id="dat-thiet-ke">
          <strong><Icon name="lock" /> Đặt thiết kế dành cho thành viên Pro.</strong>
          <p className="small">Nâng cấp để đặt công thức thiết kế riêng theo hồ sơ da, đồng thời xem đủ công thức Pro và pháp lý từng công thức. Yêu cầu đã gửi trước đây vẫn được xử lý.</p>
          <Link className="btn pill" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Nâng cấp Pro</Link>
        </div>
      ) : (
        <DesignForm skins={skins} skin={skin} />
      ))}

      {reqs.length > 0 && (
        <details className="pro-reqs" open={dat}>
          <summary><Icon name="design_services" /> Yêu cầu thiết kế của tôi <span className="count-pill">{reqs.length}</span></summary>
          <div className="table-wrap data-table"><table className="small">
            <thead><tr><th>Sản phẩm</th><th>Gói</th><th>Trạng thái</th><th className="num">Giá</th><th>Công thức</th><th>Ngày gửi</th></tr></thead>
            <tbody>
              {reqs.map((q) => (
                <tr key={q.id}>
                  <td><Link href={`/exclusive/${q.id}`}><strong>{q.product_form}</strong></Link></td>
                  <td>{label(REQUEST_TYPE, q.request_type)}</td>
                  <td><span className={`chip ${REQ_CHIP[q.status] ?? ''}`}>{label(REQUEST_STATUS, q.status)}</span></td>
                  <td className="num mono-num">{formatVnd(q.price_vnd)}</td>
                  <td>{['shipped', 'delivered'].includes(q.status) && q.recipe ? <Link href={`/recipes/${q.recipe.slug}`}>{q.recipe.title_vi}</Link> : <span className="muted">–</span>}</td>
                  <td className="muted">{new Date(q.created_at).toLocaleDateString('vi-VN')}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </details>
      )}
      {list.length > 0 && (
        <>
          <div className="card-grid">
            {list.map((r) => (
              <article key={r.id} className="recipe-tile">
                {/* Lọ kẻ sọc và nụ sen chưa nở: thành phần, tỷ lệ của công thức Pro chỉ hiện trong trang công thức, theo quyền của người xem */}
                <Link className="tile-pic" data-cat={r.category} href={`/recipes/${r.slug}`} tabIndex={-1} aria-hidden="true">
                  <Vial layers={[]} plants={['nu-sen']} shape={vialShape(r.title_vi, r.category, false)} />
                  <span className="chip ai">Pro{!isPremium && <> <Icon name="lock" /></>}</span>
                </Link>
                <div className="tile-text">
                  <h3><Link className="title" href={`/recipes/${r.slug}`}>{r.title_vi}</Link></h3>
                  <p className="tile-meta">{[label(CATEGORY, r.category), label(DIFFICULTY, r.difficulty), ...r.skin_types.slice(0, 3).map((s) => label(SKIN, s))].join(' · ')}</p>
                  {(r.benefits_vi || r.description_vi) && <p className="tile-desc">{(r.benefits_vi || r.description_vi)!.slice(0, 160)}{(r.benefits_vi || r.description_vi)!.length > 160 ? '…' : ''}</p>}
                  {r.target_users_vi && <p className="tile-meta">Dành cho: {r.target_users_vi.slice(0, 100)}{r.target_users_vi.length > 100 ? '…' : ''}</p>}
                  <SkinMatchBadge match={match.get(r.id)} category={r.category} />
                </div>
                <div className="tile-foot">
                  <MadeLink className="btn secondary small" href={`/recipes/${r.slug}/dat-lam`} name={r.title_vi} />
                </div>
              </article>
            ))}
          </div>
          <details className="pro-std">
            <summary>Tiêu chuẩn của công thức Pro</summary>
            <div className="std-grid">
              {STANDARDS.map((g) => (
                <div key={g.group} className="card panel">
                  <h3 className="aside-title"><Icon name={g.icon} /> {g.group}</h3>
                  <ul className="small rules-list">{g.items.map((it) => <li key={it}>{it}</li>)}</ul>
                </div>
              ))}
            </div>
          </details>
        </>
      )}
      <ProTemplates params={params} locked={!isPremium} />
    </>
  )
}
