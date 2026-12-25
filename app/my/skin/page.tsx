import Link from 'next/link'
import Icon from '@/components/Icon'
import { redirect } from 'next/navigation'
import { PLAN_CAPS } from '@/lib/plans'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import SkinProfileFields, { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import SkinPlan from '@/components/SkinPlan'
import SkinTexture from '@/components/skin/SkinTexture'
import SkinRoutine from '@/components/skin/SkinRoutine'
import { loadApproved } from '@/lib/approved-ingredients'
import { buildSkeleton } from '@/lib/skin-research'
import type { Catalog } from '@/lib/skin-optimize'
import type { CheckIn, RoutineItem } from '@/lib/routine'
import { AGE_GROUP, AVOID, CLIMATE_ZONE, CONCERN, PREFERENCE, PREFERENCE_AVOID, SENSITIVITY, SKIN_TYPE, SUN_EXPOSURE, label } from '@/lib/labels'
import { verdictClass } from '@/lib/skin'
import { avoidCodes } from '@/lib/skin-rank'
import { createSkinProfile, deleteSkinProfile, setDefaultSkinProfile, updateSkinProfile } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Hồ sơ da' }

function Name({ p }: { p?: SkinProfile }) {
  return (
    <label>Tên hồ sơ<br />
      <input name="name" required maxLength={60} defaultValue={p?.name ?? ''} placeholder="Ví dụ: Da mặt của tôi, Da đầu, Mẹ" className="w-full" />
    </label>
  )
}

function Notes({ p }: { p?: SkinProfile }) {
  return (
    <label>Ghi chú thêm<br />
      <textarea name="notes" maxLength={2000} rows={2} defaultValue={p?.notes ?? ''} placeholder="Ví dụ: da dễ bong khi trời lạnh, mụn quanh cằm trước kỳ kinh" className="w-full" />
    </label>
  )
}

export default async function SkinProfiles() {
  const { supabase, user, isPremium } = await getViewer()
  if (!user) redirect('/login?next=/my/skin')
  const [{ data }, { data: lim }, { data: routine }, { data: logs }] = await Promise.all([
    supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('created_at'),
    supabase.rpc('skin_profile_limit'),
    supabase
      .from('skin_routine_items')
      .select('id, profile_id, ingredient_id, label, pct, slot, times_per_week, started_on, stopped_on, note')
      .order('started_on'),
    supabase
      .from('skin_check_ins')
      .select('id, profile_id, logged_on, rating, symptoms, note')
      .order('logged_on', { ascending: false })
      .limit(400),
  ])
  const today = new Date().toISOString().slice(0, 10)
  const byProfile = <T extends { profile_id: string }>(rows: T[] | null) => {
    const m = new Map<string, T[]>()
    for (const r of rows ?? []) m.set(r.profile_id, [...(m.get(r.profile_id) ?? []), r])
    return m
  }
  const routineOf = byProfile((routine ?? []) as RoutineItem[])
  const logsOf = byProfile((logs ?? []) as CheckIn[])
  const list = (data ?? []) as SkinProfile[]
  type Suggest = { recipe_id: string; slug: string; title_vi: string; visibility: string; score: number; verdict: string; matched: string[] }
  const suggestions = new Map(
    await Promise.all(
      list.map(async (p) => {
        const { data: rows } = await supabase.rpc('suggest_recipes_for_profile', { p_profile: p.id, p_limit: 5 })
        return [p.id, (rows ?? []) as Suggest[]] as const
      }),
    ),
  )
  const { data: ings } = await loadApproved()
  const cat: Catalog = new Map((ings ?? []).map((i) => [i.id, {
    id: i.id, name: i.name_vi, functions: i.functions ?? [], phase_hint: i.phase_hint,
    typical_min: i.typical_use_min == null ? null : Number(i.typical_use_min),
    typical_max: i.typical_use_max == null ? null : Number(i.typical_use_max),
  }]))
  const limit = (lim as number | null) ?? (isPremium ? PLAN_CAPS.skin.pro : PLAN_CAPS.skin.free)
  const canAdd = list.length < limit

  return (
    <div className="narrow-page skin-page">
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Hồ sơ da</span></nav>
      <header className="page-head">
      <h1>Hồ sơ da</h1>
      <p className="lead">
        Lưu loại da, vấn đề da, dị ứng và thói quen chăm sóc để dùng lại khi đặt{' '}
        <Link href="/?tab=pro&dat=1">đặt thiết kế công thức</Link> hoặc khi chọn công thức phù hợp. Mỗi hồ sơ có gợi ý hoạt chất và khung công thức
        theo <Link href="/skin-research">nghiên cứu hồ sơ da</Link>. Hồ sơ da là dữ liệu riêng: chỉ bạn xem và sửa được.
      </p>
      </header>
      <div className="usage-meter">
        <div className="usage-top"><strong><span className="mono-num">{list.length}/{limit}</span> hồ sơ</strong><span className="small muted">đã dùng</span></div>
        <div className="usage-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (list.length / Math.max(1, limit)) * 100)}%` }} /></div>
        <p className="small muted">
        {isPremium
          ? 'Tài khoản Pro lưu được tới 10 hồ sơ, ví dụ cho da mặt, da đầu hoặc cho người thân.'
          : <>Gói Miễn phí lưu {PLAN_CAPS.skin.free} hồ sơ. <Link href="/nang-cap#goi" data-pro="skin" aria-haspopup="dialog">Nâng cấp Pro</Link> để lưu tới 10 hồ sơ (da mặt, da đầu, người thân).</>}
        </p>
      </div>
      <Flash />

      {list.map((p) => (
        <details key={p.id} id={`hs-${p.id}`} className="card skin-card" open={p.is_default}>
          <summary>
            <span className="skin-icon" aria-hidden="true"><Icon name="face" /></span>
            <span className="skin-sum">
              <strong>{p.name}{p.is_default && <span className="chip mint">Mặc định</span>}</strong>
              <span className="chips">
                <span className="chip">{label(SKIN_TYPE, p.skin_type)}</span>
                <span className="chip">{label(SENSITIVITY, p.sensitivity)}</span>
                {p.concerns.map((c) => <span key={c} className="chip">{label(CONCERN, c)}</span>)}
              </span>
            </span>
          </summary>
          <div className="skin-block">
            <h2 className="aside-title"><Icon name="auto_awesome" /> Công thức gợi ý cho hồ sơ này</h2>
            {(suggestions.get(p.id) ?? []).length === 0 ? (
              <p className="muted small m-xs">Chưa có công thức đã xuất bản phù hợp với hồ sơ và ưu tiên này.</p>
            ) : (
              <ol className="rank-list">
                {(suggestions.get(p.id) ?? []).map((x, n) => (
                  <li key={x.recipe_id}>
                    <span className={`rank-no${n < 3 ? ' podium' : ''}`}>{n + 1}</span>
                    <Link href={`/recipes/${x.slug}#loai-da`} className="rank-name">
                      <strong>{x.title_vi}{x.visibility === 'premium' && <span className="muted"> (Pro)</span>}</strong>
                      {x.matched.length > 0 && <span className="small muted">Hỗ trợ: {x.matched.map((c) => label(CONCERN, c).toLowerCase()).join(', ')}</span>}
                    </Link>
                    <span className={`chip ${verdictClass(x.score)}`}>{x.verdict} · {x.score}</span>
                  </li>
                ))}
              </ol>
            )}
            <p className="muted small m-0">
              Chấm tự động từ bảng thành phần theo loại da, độ nhạy cảm, vấn đề da và ưu tiên của hồ sơ. <Link href="/about#tuong-thich-da">Cách tính</Link>
            </p>
          </div>
          <div className="skin-block skin-plan-box">
            <SkinPlan p={p} profileId={p.id} />
            <p className="small"><Link href={`/skin-match?hs=${p.id}`}>Xem nguyên liệu hợp với hồ sơ này</Link> · <Link href={`/lab?hs=${p.id}`}>Pha thử theo hồ sơ này</Link></p>
          </div>
          <div className="skin-block">
            <SkinTexture p={p} sk={buildSkeleton(p)} cat={cat} profileId={p.id} />
          </div>
          <div className="skin-block">
            <SkinRoutine
              p={p}
              profileId={p.id}
              items={routineOf.get(p.id) ?? []}
              checkIns={logsOf.get(p.id) ?? []}
              today={today}
            />
          </div>
          <dl className="kv skin-kv">
            <dt>Chất cần tránh</dt><dd>{avoidCodes(p).map((c) => AVOID[c]?.label ?? c).join(', ') || 'Không'}</dd>
            <dt>Ưu tiên</dt><dd>{p.preferences.filter((c) => !PREFERENCE_AVOID[c]).map((c) => label(PREFERENCE, c)).join(', ') || 'Không'}</dd>
            {p.age_group && <><dt>Độ tuổi</dt><dd>{label(AGE_GROUP, p.age_group)}</dd></>}
            {p.climate_zone && <><dt>Khí hậu</dt><dd>{label(CLIMATE_ZONE, p.climate_zone)}</dd></>}
            {p.sun_exposure && <><dt>Nắng</dt><dd>{label(SUN_EXPOSURE, p.sun_exposure)}</dd></>}
            <dt>Dị ứng đã biết</dt><dd>{p.allergies || 'Không'}</dd>
            <dt>Mang thai / cho con bú</dt><dd>{p.pregnant_or_nursing ? <strong>Có</strong> : 'Không'}</dd>
            <dt>Cập nhật</dt><dd>{new Date(p.updated_at).toLocaleString('vi-VN')}</dd>
          </dl>
          <div className="row-actions skin-actions">
            {isPremium && <Link className="btn pill small-btn" href={`/?tab=pro&dat=1&hs=${p.id}#dat-thiet-ke`}><Icon name="auto_awesome" /> Đặt thiết kế với hồ sơ này</Link>}
            {!p.is_default && (
              <form action={setDefaultSkinProfile}><input type="hidden" name="id" value={p.id} /><button className="btn pill secondary small-btn" type="submit">Đặt làm mặc định</button></form>
            )}
            <form action={deleteSkinProfile}><input type="hidden" name="id" value={p.id} /><button className="btn pill secondary small-btn danger-btn" type="submit"><Icon name="delete" /> Xoá hồ sơ</button></form>
          </div>
          <details className="skin-edit">
          <summary><Icon name="edit" /> Sửa hồ sơ</summary>
          <form action={updateSkinProfile} className="skin-form">
            <input type="hidden" name="id" value={p.id} />
            <fieldset>
              <legend>Sửa hồ sơ</legend>
              <Name p={p} />
              <SkinProfileFields p={p} withPreferences />
              <Notes p={p} />
            </fieldset>
            <div><button className="btn pill" type="submit">Lưu thay đổi</button></div>
          </form>
          </details>
        </details>
      ))}

      <div className="section-head skin-add-head"><h2 id="them">Thêm hồ sơ da</h2></div>
      {canAdd ? (
        <form action={createSkinProfile} className="card skin-form skin-new">
          <fieldset>
            <legend>Hồ sơ mới</legend>
            <Name />
            <SkinProfileFields withPreferences />
            <Notes />
            {list.length > 0 && <label><input type="checkbox" name="is_default" /> Đặt làm hồ sơ mặc định</label>}
          </fieldset>
          <div><button className="btn pill" type="submit">Lưu hồ sơ</button></div>
        </form>
      ) : (
        <div className="card paywall">
          {isPremium ? (
            <p className="small m-0">Bạn đã lưu tối đa {limit} hồ sơ da. Xoá bớt hồ sơ không dùng để thêm hồ sơ mới.</p>
          ) : (
            <>
              <strong>Bạn đã lưu đủ {PLAN_CAPS.skin.free} hồ sơ da của gói Miễn phí.</strong>
              <p className="small">Nâng cấp Pro để lưu tới 10 hồ sơ, dùng cho da mặt, da đầu hoặc cho người thân, và đặt công thức độc quyền theo từng hồ sơ.</p>
              <Link className="btn pill" href="/nang-cap#goi" data-pro="skin" aria-haspopup="dialog">Nâng cấp Pro</Link>
            </>
          )}
        </div>
      )}
    </div>
  )
}
