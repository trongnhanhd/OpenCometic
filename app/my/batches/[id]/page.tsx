import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import StabChart, { SAMPLE_COLOR } from '@/components/batches/StabChart'
import { preloadJourney } from '@/lib/recipe-page'
import { getViewer } from '@/lib/supabase/server'
import { CHECK_SELECT, CHECK_WEEKS, checkSummary, dueWeeks, type MakeCheck } from '@/lib/batches'
import {
  conclude, daysSince, dueDays, nextDay, stabSummary, DEFAULT_CODES, SAMPLE_CODES, SAMPLES, TEXTURE_VI,
  type SampleCode, type StabCheck, type StabSample, type Texture,
} from '@/lib/stability'
import { saveCheck } from '../actions'
import { createPlan, deletePlan, saveMakeSources, saveStabCheck } from './actions'
import { SOURCE_STAGE } from '@/lib/sources'
import RecipeJourney from '@/components/journey/RecipeJourney'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Mẻ của tôi', robots: { index: false } }

type Make = {
  id: number; batch_g: number | null; ph_measured: number | null; note: string | null; made_on: string
  recipe: { id: string; slug: string; title_vi: string; contains_water: boolean; version: number; author_id: string | null } | null
}
type Sample = { id: number; code: SampleCode; initial_weight_g: number | null }
type Check = StabCheck & { id: number; sample_id: number; checked_on: string; note: string | null }

const vnDate = (s: string) => new Date(`${s}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })
const LEVEL = { fail: { cls: 'fail', text: 'Cần sửa' }, warn: { cls: 'warn', text: 'Lưu ý' }, info: { cls: 'info', text: 'Thông tin' }, pass: { cls: 'pass', text: 'Đạt' } } as const

export default async function BatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const makeId = Number(id)
  const { supabase, user, isPremium } = await getViewer()
  if (!user) redirect(`/login?next=/my/batches/${id}`)
  if (!Number.isInteger(makeId) || makeId <= 0) notFound()

  const [{ data }, { data: weekly }, { data: plan }, { data: usedData }] = await Promise.all([
    supabase
      .from('recipe_makes')
      .select('id, batch_g, ph_measured, note, made_on, recipe:recipes(id, slug, title_vi, contains_water, version, author_id)')
      .eq('id', makeId)
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase.from('make_checks').select(CHECK_SELECT).eq('make_id', makeId).order('week'),
    supabase.from('stability_plans').select('id, started_on, stability_samples(id, code, initial_weight_g)').eq('make_id', makeId).maybeSingle(),
    supabase.from('make_ingredient_sources').select('ingredient_id, source_id, supplier_id, lot_note').eq('make_id', makeId),
  ])
  if (!data) notFound()
  const m = data as unknown as Make
  if (m.recipe) preloadJourney(m.recipe.slug)
  const weeks = (weekly ?? []) as MakeCheck[]
  const due = dueWeeks(m.made_on, weeks.map((c) => c.week))
  const samples = (((plan?.stability_samples ?? []) as Sample[]) ?? []).sort((a, b) => SAMPLE_CODES.indexOf(a.code) - SAMPLE_CODES.indexOf(b.code))
  const [{ data: checkRows }, { data: itemData }] = await Promise.all([
    samples.length
      ? supabase.from('stability_checks').select('id, sample_id, day, checked_on, separated, color_changed, smell_changed, mold, texture, ph, weight_g, note').in('sample_id', samples.map((s) => s.id)).order('day')
      : { data: null },
    m.recipe
      ? supabase.from('recipe_items').select('ingredient_id, percentage, ingredient:ingredients(name_vi)').eq('recipe_id', m.recipe.id).order('position')
      : { data: null },
  ])
  const checks = ((checkRows ?? []) as Check[]).map((c) => ({ ...c, ph: c.ph === null ? null : Number(c.ph), weight_g: c.weight_g === null ? null : Number(c.weight_g) }))
  const elapsed = plan ? daysSince(plan.started_on) : 0
  const stabSamples: StabSample[] = samples.map((s) => ({
    code: s.code,
    initial_weight_g: s.initial_weight_g === null ? null : Number(s.initial_weight_g),
    checks: checks.filter((c) => c.sample_id === s.id),
  }))
  const findings = plan ? conclude(stabSamples, m.ph_measured === null ? null : Number(m.ph_measured), !!m.recipe?.contains_water) : []
  const today = new Date().toISOString().slice(0, 10)
  const dueToday = samples.flatMap((s) => dueDays(s.code, checks.filter((c) => c.sample_id === s.id).map((c) => c.day), elapsed).map((d) => ({ code: s.code, day: d })))
  const labHref = m.recipe ? `/lab?recipe=${m.recipe.slug}` : '/lab'

  // Nguồn nguyên liệu của mẻ: nguồn tự làm trong sổ, cửa hàng có bán, ghi chú lô
  const items = [...new Map(((itemData ?? []) as unknown as { ingredient_id: string; percentage: number; ingredient: { name_vi: string } | null }[])
    .filter((x) => x.ingredient_id !== 'ing_aqua')
    .map((x) => [x.ingredient_id, x])).values()]
  const itemIds = items.map((x) => x.ingredient_id)
  const [{ data: srcData }, { data: shopData }] = itemIds.length
    ? await Promise.all([
        supabase.from('my_ingredient_sources').select('id, name, ingredient_id, stage').in('ingredient_id', itemIds).order('updated_at', { ascending: false }),
        supabase.from('supplier_ingredients').select('ingredient_id, supplier:suppliers(id, name, status)').in('ingredient_id', itemIds),
      ])
    : [{ data: [] }, { data: [] }]
  type MySrc = { id: number; name: string; ingredient_id: string; stage: string }
  const srcBy = new Map<string, MySrc[]>()
  for (const r of (srcData ?? []) as MySrc[]) srcBy.set(r.ingredient_id, [...(srcBy.get(r.ingredient_id) ?? []), r])
  const shopBy = new Map<string, { id: number; name: string }[]>()
  for (const r of (shopData ?? []) as unknown as { ingredient_id: string; supplier: { id: number; name: string; status: string } | null }[]) {
    if (r.supplier?.status === 'visible') shopBy.set(r.ingredient_id, [...(shopBy.get(r.ingredient_id) ?? []), r.supplier])
  }
  const used = new Map(((usedData ?? []) as { ingredient_id: string; source_id: number | null; supplier_id: number | null; lot_note: string | null }[]).map((r) => [r.ingredient_id, r]))
  const shopHref = m.recipe ? `/shopping?r=${encodeURIComponent(`${m.recipe.slug}:${Math.round(Number(m.batch_g ?? 100))}`)}` : '/shopping'

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><Link href="/my/batches">Nhật ký mẻ</Link><span aria-hidden="true">/</span><span>Mẻ {vnDate(m.made_on)}</span>
      </nav>
      <RecipeJourney slug={m.recipe?.slug} card />
      <header className="page-head">
        <h1>{m.recipe ? m.recipe.title_vi : 'Mẻ đã làm'}</h1>
        <p className="lead">
          Làm ngày {vnDate(m.made_on)}{m.batch_g ? ` · ${m.batch_g} g` : ''}{m.ph_measured != null ? ` · pH lúc làm ${String(m.ph_measured).replace('.', ',')}` : ''}
          {m.recipe && <> · phiên bản {m.recipe.version}</>}
        </p>
        <div className="chips">
          {m.recipe && <Link className="chip" href={`/recipes/${m.recipe.slug}`}><Icon name="science" /> Công thức</Link>}
          <Link className="chip" href={labHref}><Icon name="tune" /> Sửa trong phòng pha chế</Link>
          {m.recipe && <Link className="chip" href={shopHref}><Icon name="shopping_cart" /> Mua lại cho mẻ sau</Link>}
          {items.length > 0 && <Link className="chip" href="#nguon-nguyen-lieu"><Icon name="spa" /> Nguồn nguyên liệu ({used.size}/{items.length})</Link>}
          {m.recipe && <Link className="chip" href={`/recipes/${m.recipe.slug}/label?make=${m.id}`}><Icon name="edit" /> In nhãn chai</Link>}
        </div>
      </header>
      <Flash />
      {m.note && <p className="card tonal small prewrap">{m.note}</p>}

      <section id="thu-nhanh" className="viz-root">
        <div className="section-head"><h2>Thử ổn định nhanh</h2>{plan && <span className="count-pill">ngày {Math.max(0, elapsed)}</span>}</div>
        {!plan ? (
          <form action={createPlan} className="card post-form">
            <input type="hidden" name="make_id" value={m.id} />
            <p className="small m-0">
              Chia mẻ thành vài lọ nhỏ (15–30 g, cùng loại chai), dán mã lọ, đặt mỗi lọ vào một điều kiện. Trang này nhắc ngày kiểm tra và đưa
              kết luận: tách nhũ, kém bền nhiệt, nhạy sáng, pH trôi, hao khối lượng, kèm cách sửa.
            </p>
            <div className="stab-samples">
              {SAMPLE_CODES.map((c) => (
                <label key={c} className="card tonal small stab-sample">
                  <span className="row"><input type="checkbox" name={`s_${c}`} defaultChecked={DEFAULT_CODES.includes(c)} />
                    <span className="stab-code" style={{ background: SAMPLE_COLOR[c] }}>{c}</span><strong>{SAMPLES[c].name}</strong></span>
                  <span className="muted">{SAMPLES[c].how} Kiểm tra ngày {SAMPLES[c].days.join(', ')}.</span>
                </label>
              ))}
            </div>
            <div className="batch-fields">
              <label className="field"><span>Ngày bắt đầu</span><input name="started_on" type="date" max={today} defaultValue={m.made_on} /></label>
              <label className="field"><span>Khối lượng mỗi lọ (g)</span><input name="weight" inputMode="decimal" className="input-xs" placeholder="20" /></label>
              <button className="btn pill" type="submit"><Icon name="add_circle" /> Tạo bộ mẫu</button>
            </div>
          </form>
        ) : (
          <>
            {dueToday.length > 0 ? (
              <p className="status-card due-card"><Icon name="notifications" /><span><strong>Hôm nay cần kiểm tra:</strong> {dueToday.map((d) => `lọ ${d.code} ngày ${d.day}`).join(', ')}.</span></p>
            ) : (
              <p className="small muted">Bắt đầu {vnDate(plan.started_on)}. Chưa tới mốc kiểm tra nào.</p>
            )}

            {findings.length > 0 && (
              <ul className="stab-findings">
                {findings.map((f, i) => (
                  <li key={i} className="card small">
                    <span><span className={`verdict ${LEVEL[f.level].cls}`}>{LEVEL[f.level].text}</span> <strong>{f.title}</strong></span>
                    <span>{f.why}</span>
                    {f.fix && <span className="muted">Cách sửa: {f.fix}</span>}
                    {f.lab && (f.level === 'fail' || f.level === 'warn') && <Link className="small" href={labHref}>Sửa trong phòng pha chế →</Link>}
                  </li>
                ))}
              </ul>
            )}

            <div className="stab-samples">
              {samples.map((s) => {
                const list = checks.filter((c) => c.sample_id === s.id)
                const done = list.map((c) => c.day)
                const dueS = dueDays(s.code, done, elapsed)
                const next = dueS[0] ?? nextDay(s.code, done) ?? SAMPLES[s.code].days[SAMPLES[s.code].days.length - 1]
                return (
                  <section key={s.id} className="card stab-sample">
                    <h4><span className="stab-code" style={{ background: SAMPLE_COLOR[s.code] }}>{s.code}</span>{SAMPLES[s.code].name}</h4>
                    <p className="small muted m-0">{SAMPLES[s.code].how}{s.initial_weight_g ? ` Ban đầu ${String(s.initial_weight_g).replace('.', ',')} g.` : ''}</p>
                    <ol className="day-track" aria-label="Các mốc ngày">
                      {SAMPLES[s.code].days.map((d) => {
                        const c = list.find((x) => x.day === d)
                        const st = c ? (c.mold || c.separated ? 'bad' : 'done') : dueS.includes(d) ? 'due' : 'todo'
                        return <li key={d} className={st} title={c ? stabSummary(c) : st === 'due' ? 'Tới hạn' : 'Sắp tới'}>ngày {d}</li>
                      })}
                    </ol>
                    {list.length > 0 && (
                      <ul className="small batch-log">
                        {list.map((c) => <li key={c.id}><strong>Ngày {c.day}</strong>: {stabSummary(c)}{c.note && <> – {c.note}</>}</li>)}
                      </ul>
                    )}
                    <details open={dueS.length > 0}>
                      <summary className="small">Ghi kiểm tra</summary>
                      <form action={saveStabCheck} className="small stab-form">
                        <input type="hidden" name="make_id" value={m.id} />
                        <input type="hidden" name="sample_id" value={s.id} />
                        <div className="batch-fields">
                          <label className="field"><span>Mốc</span>
                            <select name="day" defaultValue={next}>
                              {SAMPLES[s.code].days.map((d) => <option key={d} value={d}>ngày {d}</option>)}
                            </select>
                          </label>
                          <label className="field"><span>Ngày</span><input name="checked_on" type="date" max={today} defaultValue={today} /></label>
                          <label className="field"><span>Kết cấu</span>
                            <select name="texture" defaultValue="same">
                              {(Object.keys(TEXTURE_VI) as Texture[]).map((t) => <option key={t} value={t}>{TEXTURE_VI[t]}</option>)}
                            </select>
                          </label>
                          {m.recipe?.contains_water && <label className="field"><span>pH</span><input name="ph" inputMode="decimal" className="input-xs" /></label>}
                          <label className="field"><span>Khối lượng (g)</span><input name="weight_g" inputMode="decimal" className="input-xs" /></label>
                        </div>
                        <div className="check-chips">
                          <label className="check-chip"><input type="checkbox" name="separated" /><span>Tách lớp</span></label>
                          <label className="check-chip"><input type="checkbox" name="color_changed" /><span>Đổi màu</span></label>
                          <label className="check-chip"><input type="checkbox" name="smell_changed" /><span>Đổi mùi</span></label>
                          <label className="check-chip"><input type="checkbox" name="mold" /><span>Có mốc</span></label>
                        </div>
                        <div className="batch-fields">
                          <label className="field grow"><span>Ghi chú</span><input name="note" maxLength={500} /></label>
                          <button className="btn pill small-btn" type="submit">Lưu</button>
                        </div>
                      </form>
                    </details>
                  </section>
                )
              })}
            </div>

            {isPremium ? (
              <>
                <StabChart
                  title="pH theo ngày"
                  unit="pH"
                  series={stabSamples.map((s) => ({ code: s.code, name: SAMPLES[s.code].name, points: s.checks.filter((c) => c.ph !== null).map((c) => ({ day: c.day, value: c.ph! })) }))}
                />
                <StabChart
                  title="Khối lượng còn lại (% so với ban đầu)"
                  unit="%"
                  digits={1}
                  series={stabSamples.filter((s) => s.initial_weight_g).map((s) => ({
                    code: s.code,
                    name: SAMPLES[s.code].name,
                    points: s.checks.filter((c) => c.weight_g !== null).map((c) => ({ day: c.day, value: (c.weight_g! / s.initial_weight_g!) * 100 })),
                  }))}
                />
              </>
            ) : (
              <p className="small muted"><Icon name="lock" /> Gói Pro xem biểu đồ pH và khối lượng theo ngày của từng lọ. <Link href="/nang-cap#goi" data-pro="pro" aria-haspopup="dialog">Nâng cấp Pro</Link></p>
            )}
            <p className="muted small">Thử tự làm tại nhà, không thay kiểm nghiệm độ ổn định và thử hiệu lực bảo quản tại phòng thí nghiệm.</p>
            <form action={deletePlan}>
              <input type="hidden" name="make_id" value={m.id} />
              <button className="btn secondary pill small-btn danger-btn" type="submit"><Icon name="delete" /> Xoá bộ mẫu</button>
            </form>
          </>
        )}
      </section>

      {items.length > 0 && (
        <section id="nguon-nguyen-lieu" className="mb-l mt-l">
          <div className="section-head"><h2>Nguồn nguyên liệu của mẻ</h2><span className="count-pill">{used.size}/{items.length}</span></div>
          <p className="small muted">
            Ghi nguyên liệu nào bạn tự làm, mua ở cửa hàng nào, lô nào. Sổ nguồn sẽ gom kết quả theo dõi các mẻ dùng cùng một nguồn, để bạn biết
            nguồn nào đáng giữ khi cải tiến công thức. Chỉ bạn thấy phần này.
          </p>
          <form action={saveMakeSources} className="card">
            <input type="hidden" name="make_id" value={m.id} />
            <div className="table-wrap">
              <table className="make-src-table">
                <thead><tr><th>Nguyên liệu</th><th>Nguồn</th><th>Lô, ghi chú</th></tr></thead>
                <tbody>
                  {items.map((it) => {
                    const u = used.get(it.ingredient_id)
                    const cur = u?.source_id ? `s:${u.source_id}` : u?.supplier_id ? `p:${u.supplier_id}` : ''
                    const mine = srcBy.get(it.ingredient_id) ?? []
                    const shops = shopBy.get(it.ingredient_id) ?? []
                    return (
                      <tr key={it.ingredient_id}>
                        <td>
                          <input type="hidden" name="ing" value={it.ingredient_id} />
                          <Link href={`/ingredients/${it.ingredient_id}`}>{it.ingredient?.name_vi ?? it.ingredient_id}</Link>
                          <div className="small muted">{Number(it.percentage).toLocaleString('vi-VN')} %</div>
                        </td>
                        <td>
                          <select name={`src_${it.ingredient_id}`} defaultValue={cur} aria-label={`Nguồn của ${it.ingredient?.name_vi ?? it.ingredient_id}`}>
                            <option value="">Chưa ghi</option>
                            {mine.length > 0 && (
                              <optgroup label="Nguồn riêng của tôi">
                                {mine.map((x) => <option key={x.id} value={`s:${x.id}`}>{x.name} ({(SOURCE_STAGE[x.stage] ?? x.stage).toLowerCase()})</option>)}
                              </optgroup>
                            )}
                            {shops.length > 0 && (
                              <optgroup label="Cửa hàng">
                                {shops.map((x) => <option key={x.id} value={`p:${x.id}`}>{x.name}</option>)}
                              </optgroup>
                            )}
                          </select>
                          {mine.length === 0 && (
                            <div className="small"><Link href={`/my/sources?ing=${encodeURIComponent(it.ingredient_id)}#them`}>Thêm nguồn tự làm</Link></div>
                          )}
                        </td>
                        <td><input name={`lot_${it.ingredient_id}`} maxLength={200} defaultValue={u?.lot_note ?? ''} placeholder="Mã lô, ngày mua…" /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <button className="btn pill mt-s" type="submit">Lưu nguồn nguyên liệu</button>
          </form>
        </section>
      )}

      <section id="nhat-ky" className="card batch-card">
        <h2 className="m-0">Nhật ký tuần 1, 4, 12</h2>
        <p className="small muted m-0">Theo dõi phần còn lại của mẻ ở điều kiện dùng thật. Nhật ký này góp vào mục “Độ ổn định từ cộng đồng” của công thức.</p>
        <ol className="week-track" aria-label="Các mốc theo dõi">
          {CHECK_WEEKS.map((w) => {
            const done = weeks.find((c) => c.week === w)
            const state = done ? (done.mold || done.separated ? 'bad' : 'done') : due.includes(w) ? 'due' : 'todo'
            return (
              <li key={w} className={state}>
                <span className="dot">{done ? <Icon name={state === 'bad' ? 'warning' : 'verified'} fill /> : w}</span>
                <span className="small">Tuần {w}</span>
              </li>
            )
          })}
        </ol>
        {weeks.length > 0 && (
          <ul className="small batch-log">
            {weeks.map((c) => <li key={c.id}><strong>Tuần {c.week}</strong> ({vnDate(c.checked_on)}): {checkSummary(c)}{c.note && <> – {c.note}</>}</li>)}
          </ul>
        )}
        <details open={due.length > 0}>
          <summary className="small">Ghi nhật ký tuần</summary>
          <form action={saveCheck} className="batch-check-form small">
            <input type="hidden" name="make_id" value={m.id} />
            <input type="hidden" name="back" value="detail" />
            <div className="batch-fields">
              <label className="field"><span>Tuần</span><input name="week" type="number" min={0} max={104} defaultValue={due[0] ?? CHECK_WEEKS.find((w) => !weeks.some((c) => c.week === w)) ?? 1} className="input-xs" /></label>
              <label className="field"><span>Ngày</span><input name="checked_on" type="date" max={today} defaultValue={today} /></label>
              {m.recipe?.contains_water && <label className="field"><span>pH</span><input name="ph" inputMode="decimal" className="input-xs" /></label>}
              <label className="field grow"><span>Ghi chú</span><input name="note" maxLength={1000} /></label>
            </div>
            <div className="check-chips">
              <label className="check-chip"><input type="checkbox" name="separated" /><span>Tách lớp</span></label>
              <label className="check-chip"><input type="checkbox" name="smell_changed" /><span>Đổi mùi</span></label>
              <label className="check-chip"><input type="checkbox" name="color_changed" /><span>Đổi màu</span></label>
              <label className="check-chip"><input type="checkbox" name="mold" /><span>Có mốc</span></label>
              <button className="btn pill small-btn" type="submit">Lưu</button>
            </div>
          </form>
        </details>
      </section>
    </>
  )
}
