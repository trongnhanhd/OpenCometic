'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { BuyMap } from '@/lib/buy-links'
import { DEFAULT_KIT, withOffer, type Offer } from '@/lib/costing'
import { indexLimits, OPEN_AREAS, type DesignData } from '@/lib/design'
import { calculateBatch, type BatchIngredient, type BatchInput } from '@/lib/lab-batch'
import { CATEGORY, CONCERN, CONCERN_SHORT, PREFERENCE, PREFERENCE_SHORT, SENSITIVITY, SKIN_TYPE, label } from '@/lib/labels'
import { verdictClass } from '@/lib/skin'
import { ACTIVES, buildSkeleton, type ProfileInput } from '@/lib/skin-research'
import {
  SEVERITY_LABEL, SEV_ORDER, activeDoses, buildWarnings, composition, encodeRows, mergeRows, phBands, profileFit, skinScores, skinVerdict, traitDoses,
  type LabData, type LabIngredient, type LabRow, type ProductType, type Warning,
} from '@/lib/lab'
import { rememberLab } from '@/lib/lab-memory'
import { ActiveDoseChart, CompositionBar, ContributionChart, PhWindowChart, SkinScoreBars, TraitDoseChart } from './charts'
import { CostCard, WeighCard, batchToLab } from './BatchBlock'
import EmulsionBlock from './EmulsionBlock'
import LabFeel from './LabFeel'
import { useMarketOpen } from '../MarketContext'
import { KitBuilderButton } from '../kit/RecipeKitBuilder'
import IngredientPick, { loadFullList, pickOptions } from '../IngredientPick'

export type LabProfile = ProfileInput & { id: string; name: string; is_default: boolean }

const vn = (x: number, d = 2) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const parseNum = (s: string) => {
  const n = Number(s.replace(',', '.'))
  return s.trim() === '' || !Number.isFinite(n) ? null : n
}
/** Số vấn đề da hiện sẵn, phần còn lại nằm sau nút Xem thêm */
const FIRST_CONCERNS = 8
const MANUAL: ProfileInput = {
  skin_type: 'combination', sensitivity: 'low', concerns: [], preferences: [], avoid_ingredients: [], allergies: null, pregnant_or_nursing: false,
  age_group: null, climate_zone: null, sun_exposure: null,
}
/** Một bộ kit; các mức còn lại như trình soạn công thức */
const START_KIT: BatchInput['kit'] = { sets: 1, packaging: DEFAULT_KIT.packaging, labor: DEFAULT_KIT.labor, margin: DEFAULT_KIT.margin, waste: DEFAULT_KIT.waste, ship: DEFAULT_KIT.ship, buy: DEFAULT_KIT.buy }
const toBatch = (i: LabIngredient): BatchIngredient => ({
  id: i.id, name_vi: i.name_vi, inci_name: i.inci, functions: i.functions, allergens: i.allergens, phase_hint: i.phase_hint, typical_use_min: i.typical_min, typical_use_max: i.typical_max,
})
const SEV_GLYPH: Record<Warning['severity'], string> = { critical: '✕', serious: '!', warning: '▲', info: 'i' }

export default function FormulaLab(props: {
  /** Kèm các nguyên liệu cần ngay khi mở trang; phần còn lại tải sau */
  data: LabData
  profiles: LabProfile[]
  initialProfileId: string | null
  initialRows: { id: string; pct: number }[]
  initialPt: ProductType
  initialPh: number | null
  source: string | null
  initialCategory: string
  /** dạng xịt hoặc bột rời: xét thêm chất không được hít vào phổi */
  initialAirborne: boolean
  initialBatchG: number
  /** giá và nguyên liệu trong tủ của người đang đăng nhập */
  initialOffers: Offer[]
  owned: string[]
  buyLinks: BuyMap
  loggedIn: boolean
  /** Làn da khách đã chọn ở trang Hợp với làn da */
  guestSkin?: ProfileInput
  /** Hiện khi bảng tính còn trống */
  starters?: ReactNode
  pro: boolean
}) {
  const [full, setFull] = useState<LabIngredient[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  useEffect(() => {
    let live = true
    loadFullList().then((l) => live && setFull(l), () => live && setLoadFailed(true))
    return () => { live = false }
  }, [])
  const data = useMemo(() => (full ? { ...props.data, ingredients: full } : props.data), [full, props.data])
  const ingById = useMemo(() => new Map(data.ingredients.map((i) => [i.id, i])), [data.ingredients])
  const seq = useRef(props.initialRows.length)
  const newKey = () => `n${++seq.current}`

  const startProfile = props.profiles.find((p) => p.id === props.initialProfileId) ?? props.profiles.find((p) => p.is_default) ?? props.profiles[0] ?? null
  const [profileId, setProfileId] = useState<string>(startProfile?.id ?? '')
  const [profile, setProfile] = useState<ProfileInput>(startProfile ?? props.guestSkin ?? MANUAL)
  const [rows, setRows] = useState<LabRow[]>(props.initialRows.map((r, i) => ({ key: `r${i}`, id: r.id, pct: r.pct })))
  const [pctText, setPctText] = useState<Record<string, string>>(() => Object.fromEntries(props.initialRows.map((r, i) => [`r${i}`, String(r.pct).replace('.', ',')])))
  const [pt, setPt] = useState<ProductType>(props.initialPt)
  const [phText, setPhText] = useState(props.initialPh != null ? String(props.initialPh).replace('.', ',') : '')
  const ph = parseNum(phText)
  const [category, setCategory] = useState(props.initialCategory)
  const [airborne, setAirborne] = useState(props.initialAirborne)
  const [batchG, setBatchG] = useState(props.initialBatchG)
  const [kit, setKit] = useState<BatchInput['kit']>(START_KIT)
  const [offers, setOffers] = useState(props.initialOffers)
  const [copied, setCopied] = useState(false)
  const kitShop = useMarketOpen().kit_shop
  const [allConcerns, setAllConcerns] = useState(false)

  // Giới hạn pháp lý Việt Nam, ASEAN, EU và phổ của chất bảo quản tải sau khi trang đã mở
  const [rules, setRules] = useState<DesignData | null>(null)
  const [rulesFailed, setRulesFailed] = useState(false)
  useEffect(() => {
    const ctl = new AbortController()
    fetch('/recipes/design-data', { signal: ctl.signal })
      .then((res) => (res.ok ? (res.json() as Promise<DesignData>) : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then(setRules)
      .catch(() => { if (!ctl.signal.aborted) setRulesFailed(true) })
    return () => ctl.abort()
  }, [])

  // Phân tích
  const items = useMemo(() => mergeRows(rows, data), [rows, data])
  const scores = useMemo(() => skinScores(items, data, pt, ph), [items, data, pt, ph])
  const fit = useMemo(() => profileFit(items, scores, data, profile), [items, scores, data, profile])
  const doses = useMemo(() => traitDoses(items, data, pt), [items, data, pt])
  const actives = useMemo(() => activeDoses(items, data, pt), [items, data, pt])
  const phInfo = useMemo(() => phBands(items), [items])
  const comp = useMemo(() => composition(items), [items])
  const ctx = useMemo(() => ({
    limits: indexLimits(rules?.limits ?? []), areas: (rules?.areas ?? []).filter((a) => OPEN_AREAS.includes(a.code)), covers: rules?.covers ?? {}, offers, owned: new Set(props.owned),
  }), [rules, offers, props.owned])
  const batch = useMemo(() => calculateBatch(
    { items: items.map((x) => ({ id: x.ing.id, pct: x.pct })), batchG, kind: pt, category, title: airborne ? 'xịt' : '', ph, kit },
    { ...ctx, ingredients: new Map(items.map((x) => [x.ing.id, toBatch(x.ing)])) },
  ), [items, batchG, pt, category, airborne, ph, kit, ctx])
  const warnings = useMemo(() => {
    const own = buildWarnings({ items, data, pt, ph, profile, fit, scores, legalChecked: !!rules })
    // Chưa có giới hạn thì chưa kết luận được gì từ phép kiểm của mẻ
    return rules ? [...batchToLab(batch), ...own].sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity)) : own
  }, [items, data, pt, ph, profile, fit, scores, rules, batch])
  const total = rows.reduce((s, r) => s + (r.id ? r.pct : 0), 0)
  const needed: Record<string, string[]> = {}
  for (const c of profile.concerns) for (const t of data.concernTraits[c] ?? []) (needed[t] ??= []).push(label(CONCERN, c).toLowerCase())

  // Đồng bộ công thức vào URL để chia sẻ hoặc quay lại
  const query = useMemo(() => {
    const q = new URLSearchParams()
    const f = encodeRows(rows)
    if (f) q.set('f', f)
    q.set('pt', pt)
    if (ph != null) q.set('ph', String(ph))
    if (category !== 'face_care') q.set('cat', category)
    if (airborne) q.set('air', '1')
    if (batchG !== 100) q.set('g', String(batchG))
    if (profileId) q.set('hs', profileId)
    return q.toString()
  }, [rows, pt, ph, category, airborne, batchG, profileId])
  useEffect(() => {
    window.history.replaceState(null, '', `/lab?${query}`)
  }, [query])
  // Nhớ bản gần nhất để form đóng góp lấy lại được. Mới mở công thức của người khác ra xem thì chưa tính là của mình
  const [openedRows] = useState(rows)
  useEffect(() => {
    if (props.source && rows === openedRows) return
    const f = encodeRows(rows.filter((r) => r.pct > 0))
    if (f) rememberLab({ f, pt, ph, category })
  }, [rows, pt, ph, category, props.source, openedRows])

  // Thao tác
  const setRow = (key: string, patch: Partial<LabRow>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const setPct = (key: string, text: string) => {
    setPctText((m) => ({ ...m, [key]: text }))
    setRow(key, { pct: Math.max(0, parseNum(text) ?? 0) })
  }
  const loadRows = (list: { id: string; pct: number }[]) => {
    const next = list.map((r) => ({ key: newKey(), id: r.id, pct: r.pct }))
    setRows(next)
    setPctText(Object.fromEntries(next.map((r) => [r.key, vn(r.pct, 3)])))
  }
  const addRow = (id = '', pct = 0) => {
    if (id && rows.some((r) => r.id === id)) return
    const key = newKey()
    // Thêm hoạt chất thì bớt nước tương ứng để tổng vẫn 100%
    const water = id ? rows.find((r) => r.id === 'ing_aqua' && r.pct > pct) : undefined
    const wPct = water ? Math.round((water.pct - pct) * 1000) / 1000 : 0
    setRows([...rows.map((r) => (r === water ? { ...r, pct: wPct } : r)), { key, id, pct }])
    setPctText((m) => ({ ...m, [key]: pct ? vn(pct, 3) : '', ...(water ? { [water.key]: vn(wPct, 3) } : {}) }))
  }
  const removeRow = (key: string) => setRows((rs) => rs.filter((r) => r.key !== key))
  const fillWater = () => {
    const w = rows.find((r) => r.id === 'ing_aqua')
    if (!w) return addRow('ing_aqua', Math.max(0, Math.round((100 - total) * 1000) / 1000))
    const pct = Math.max(0, Math.round((w.pct + 100 - total) * 1000) / 1000)
    setPct(w.key, vn(pct, 3))
  }
  const loadSkeleton = async () => {
    const sk = buildSkeleton(profile)
    // Khung có thể dùng nguyên liệu chưa kịp tải: chờ danh sách đầy đủ
    const known = new Set((await loadFullList().then((l) => { setFull(l); setLoadFailed(false); return l }, () => data.ingredients)).map((i) => i.id))
    const list = sk.phases.flatMap((p) => p.items).filter((it) => known.has(it.id) && (it.pct !== 'qs' || it.id === 'ing_aqua'))
    const fixed = list.reduce((s, it) => s + (typeof it.pct === 'number' ? it.pct : 0), 0)
    loadRows(list.map((it) => ({ id: it.id, pct: it.pct === 'qs' ? Math.round((100 - fixed) * 1000) / 1000 : it.pct })))
    setPt('leave_on')
    setPhText(vn((sk.ph[0] + sk.ph[1]) / 2, 2))
  }
  const pickProfile = (id: string) => {
    setProfileId(id)
    const p = props.profiles.find((x) => x.id === id)
    setProfile(p ?? MANUAL)
  }
  const edit = (patch: Partial<ProfileInput>) => setProfile((p) => ({ ...p, ...patch }))
  const toggle = (field: 'concerns' | 'preferences', v: string) =>
    setProfile((p) => ({ ...p, [field]: p[field].includes(v) ? p[field].filter((x) => x !== v) : [...p[field], v] }))
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const options = useMemo(() => pickOptions(data.ingredients.filter((i) => i.typical_max !== 0)), [data.ingredients])
  const editorHref = `/recipes/new?lab=${encodeURIComponent(encodeRows(rows))}&pt=${pt}${ph != null ? `&ph=${ph}` : ''}`
  const profileName = props.profiles.find((p) => p.id === profileId)?.name

  const extraCount = profile.preferences.length + (profile.allergies?.trim() ? 1 : 0) + (profile.pregnant_or_nursing ? 1 : 0)
  const shownConcerns = Object.entries(CONCERN_SHORT).filter(([k], i) => k !== 'other' && (allConcerns || i < FIRST_CONCERNS || profile.concerns.includes(k)))
  const profileSummary = [
    label(SKIN_TYPE, profile.skin_type),
    label(SENSITIVITY, profile.sensitivity).toLowerCase(),
    ...profile.concerns.filter((c) => c !== 'other').map((c) => label(CONCERN, c).toLowerCase()),
    ...(profile.pregnant_or_nursing ? ['đang mang thai hoặc cho con bú'] : []),
    ...(profile.allergies?.trim() ? [`dị ứng: ${profile.allergies.trim()}`] : []),
  ].join(' · ')
  const profileFields = (
    <>
      <div className="lab-grid2">
        <label className="small">Loại da<br />
          <select value={profile.skin_type} onChange={(e) => edit({ skin_type: e.target.value })}>
            {Object.entries(SKIN_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="small">Độ nhạy cảm<br />
          <select value={profile.sensitivity} onChange={(e) => edit({ sensitivity: e.target.value })}>
            {Object.entries(SENSITIVITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>
      <div>
        <p className="small m-0">Vấn đề da</p>
        <div className="check-chips">
          {shownConcerns.map(([k, v]) => (
            <label key={k} className="check-chip" title={CONCERN[k]}>
              <input type="checkbox" checked={profile.concerns.includes(k)} onChange={() => toggle('concerns', k)} /><span>{v}</span>
            </label>
          ))}
          {!allConcerns && <button type="button" className="link-btn small" onClick={() => setAllConcerns(true)}>Xem thêm</button>}
        </div>
      </div>
      <details className="lab-more">
        <summary className="small">Dị ứng, mang thai, ưu tiên{extraCount > 0 && ` (đã chọn ${extraCount})`}</summary>
        <div className="check-chips">
          {Object.entries(PREFERENCE_SHORT).map(([k, v]) => (
            <label key={k} className="check-chip" title={PREFERENCE[k]}>
              <input type="checkbox" checked={profile.preferences.includes(k)} onChange={() => toggle('preferences', k)} /><span>{v}</span>
            </label>
          ))}
        </div>
        <label className="small">Dị ứng đã biết (cách nhau bằng dấu phẩy)<br />
          <input value={profile.allergies ?? ''} onChange={(e) => edit({ allergies: e.target.value || null })} placeholder="ví dụ: tràm trà, lanolin" />
        </label>
        <label className="small row"><input type="checkbox" checked={profile.pregnant_or_nursing} onChange={(e) => edit({ pregnant_or_nursing: e.target.checked })} /> Đang mang thai hoặc cho con bú</label>
      </details>
    </>
  )

  return (
    <div className="lab">
      <div className="lab-form">
        {/* Hồ sơ */}
        <fieldset className="card lab-card">
          <legend>1. Hồ sơ da</legend>
          {props.profiles.length > 0 ? (
            <label className="small">Dùng hồ sơ đã lưu<br />
              <select value={profileId} onChange={(e) => pickProfile(e.target.value)}>
                {props.profiles.map((p) => <option key={p.id} value={p.id}>{p.name} · {label(SKIN_TYPE, p.skin_type).toLowerCase()}</option>)}
                <option value="">Nhập tay (không lưu)</option>
              </select>
            </label>
          ) : (
            <p className="small muted m-0">
              {props.loggedIn ? <>Bạn chưa có hồ sơ da. <Link href="/my/skin">Lưu hồ sơ</Link> để dùng lại, hoặc nhập tay bên dưới.</>
                : <><Link href="/login?next=/lab">Đăng nhập</Link> để dùng hồ sơ da đã lưu, hoặc nhập tay bên dưới.</>}
            </p>
          )}
          {profileId ? (
            <>
              <p className="small muted m-0">{profileSummary}</p>
              <details className="lab-more">
                <summary className="small">Đổi tạm để thử</summary>
                {profileFields}
                <p className="muted small">Thay đổi ở đây không sửa hồ sơ đã lưu.</p>
              </details>
            </>
          ) : profileFields}
        </fieldset>

        {/* Công thức */}
        <fieldset className="card lab-card">
          <legend>2. Công thức</legend>
          <div className="row wrap">
            <button type="button" className="btn small" onClick={loadSkeleton} disabled={profile.concerns.length === 0} title={profile.concerns.length ? undefined : 'Chọn ít nhất một vấn đề da'}>
              Nạp khung gợi ý theo hồ sơ
            </button>
            {rows.length > 0 && <button type="button" className="btn small secondary" onClick={() => loadRows([])}>Xoá hết</button>}
          </div>
          {props.source && <p className="small muted">Đang phân tích: {props.source}</p>}
          <div className="lab-grid2">
            <label className="small">Loại sản phẩm<br />
              <select value={pt} onChange={(e) => setPt(e.target.value as ProductType)}>
                <option value="leave_on">Lưu trên da</option>
                <option value="rinse_off">Rửa trôi</option>
              </select>
            </label>
            <label className="small">Dùng cho<br />
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="small">pH dự kiến<br />
              <input inputMode="decimal" value={phText} onChange={(e) => setPhText(e.target.value)} placeholder="ví dụ: 5,5" />
            </label>
            <label className="small row lab-air"><input type="checkbox" checked={airborne} onChange={(e) => setAirborne(e.target.checked)} /> Dạng xịt hoặc bột rời</label>
          </div>
          <table className="lab-rows">
            <thead><tr><th>Nguyên liệu</th><th className="num">%</th><th><span className="sr-only">Xoá</span></th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const ing = ingById.get(r.id)
                const a = ACTIVES[r.id]
                const hint = a ? `hiệu quả ${vn(a.min)}–${vn(a.max)}%` : ing?.typical_max != null ? `thường ${vn(ing.typical_min ?? 0)}–${vn(ing.typical_max)}%` : ''
                return (
                  <tr key={r.key}>
                    <td>
                      <IngredientPick options={options} value={r.id} name={ing?.name_vi ?? ''} onPick={(id) => setRow(r.key, { id })} />
                      {hint && <div className="muted tiny">{hint}</div>}
                    </td>
                    <td className="num"><input className="pct" inputMode="decimal" value={pctText[r.key] ?? ''} onChange={(e) => setPct(r.key, e.target.value)} aria-label="Tỷ lệ phần trăm" /></td>
                    <td><button type="button" className="icon-btn" onClick={() => removeRow(r.key)} aria-label="Xoá dòng">×</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loadFailed && !full && <p className="small muted" role="status">Chưa tải được danh sách nguyên liệu đầy đủ, nên ô tìm chỉ có một phần. Tải lại trang để thử lại.</p>}
          <div className="row wrap">
            <button type="button" className="btn small secondary" onClick={() => addRow()}>+ Thêm nguyên liệu</button>
            {Math.abs(total - 100) > 0.05 && rows.length > 0 && <button type="button" className="btn small secondary" onClick={fillWater}>Cân nước cho đủ 100%</button>}
          </div>
          <div className={`total-meter${Math.abs(total - 100) <= 0.05 ? ' ok' : total > 100 ? ' over' : ''}`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(total * 100) / 100} aria-label="Tổng tỷ lệ">
            <span style={{ width: `${Math.min(100, total)}%` }} />
            <strong>{vn(total)}%</strong>
          </div>
          {rows.length > 0 && (
            <div className="row wrap">
              <Link className="btn small" href={props.loggedIn ? editorHref : `/login?next=${encodeURIComponent(editorHref)}`}>Mở trong trình soạn</Link>
              <Link className="btn small secondary" href="/recipes/dong-gop?tu=lab">Đóng góp cho cộng đồng</Link>
              <Link className="btn small secondary" href={`/shopping?d=${encodeURIComponent(encodeRows(rows))}&dg=${Math.round(batchG)}&dn=${encodeURIComponent('Bản nháp phòng pha chế')}`}>Đi chợ cho mẻ thử</Link>
              {kitShop && items.length > 0 && total <= 100.5 && (
                <KitBuilderButton className="btn small secondary" source={{ formula: items.map((x) => ({ id: x.ing.id, pct: x.pct })) }} title="Công thức đang thử" grams={batchG}
                  loggedIn={props.loggedIn} loginNext={`/lab?${query}`} />
              )}
              <button type="button" className="btn small secondary" onClick={copyLink}>{copied ? 'Đã chép liên kết' : 'Chép liên kết phân tích'}</button>
            </div>
          )}
        </fieldset>
      </div>

      <div className="lab-results" aria-live="polite">
        {!items.length ? (
          <>
          <section className="card lab-empty">
            <h3>Chưa có thành phần</h3>
            <p className="small">Chọn vấn đề da rồi bấm <strong>Nạp khung gợi ý theo hồ sơ</strong>, hoặc tự thêm nguyên liệu và tỷ lệ. Điểm, biểu đồ và cảnh báo cập nhật ngay khi bạn sửa.</p>
          </section>
          {props.starters}
          </>
        ) : (
          <>
            {fit && (
              <section className="card lab-score">
                <div className="lab-hero">
                  <span className={`fit-big ${verdictClass(fit.score)}`}>{fit.score}</span>
                  <div>
                    <div className={`fit-verdict ${verdictClass(fit.score)}`}><strong>{skinVerdict(fit.score)}</strong></div>
                    <div className="small muted">với {profileName ? `hồ sơ “${profileName}”` : 'hồ sơ nhập tay'} · {label(SKIN_TYPE, profile.skin_type).toLowerCase()}, {label(SENSITIVITY, profile.sensitivity).toLowerCase()}</div>
                  </div>
                </div>
                <ol className="lab-steps small">
                  <li>Điểm cho {label(SKIN_TYPE, profile.skin_type).toLowerCase()}: <strong>{fit.skinScore}</strong>{profile.sensitivity !== 'low' && <> · da nhạy cảm: <strong>{fit.sensScore}</strong> → pha {fit.blend}</>}</li>
                  <li>Hỗ trợ vấn đề da: {fit.matched.length ? fit.matched.map((c) => label(CONCERN, c).toLowerCase()).join(', ') : 'chưa có'} → <strong>+{fit.bonus}</strong> (4 điểm mỗi vấn đề, tối đa 12)</li>
                  {fit.conflicts.length > 0 && <li className="error-text">Trái với hồ sơ → giới hạn tối đa 40</li>}
                </ol>
              </section>
            )}

            {warnings.length > 0 && (
              <section className="card lab-warnings">
                <h3>Cảnh báo và gợi ý ({warnings.length})</h3>
                <ul>
                  {warnings.map((w, i) => (
                    <li key={i} className={`sev sev-${w.severity}`}>
                      <span className="sev-icon" aria-hidden>{SEV_GLYPH[w.severity]}</span>
                      <div>
                        <div><span className="sev-label">{SEVERITY_LABEL[w.severity]}</span> <strong>{w.title}</strong></div>
                        <div className="small">{w.why}</div>
                        {w.fix && (
                          <div className="small sev-fix">
                            Cách sửa: {w.fix}
                            {w.add && ingById.has(w.add.id) && !rows.some((r) => r.id === w.add!.id) && (
                              <button type="button" className="btn small secondary" onClick={() => addRow(w.add!.id, w.add!.pct)}>Thêm {vn(w.add.pct)}%</button>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {rulesFailed && <p className="notice small m-0" role="status">Chưa tải được giới hạn của Việt Nam và ASEAN nên cảnh báo mới xét theo EU. Tải lại trang để thử lại.</p>}

            <WeighCard result={batch} batchG={batchG} onBatch={setBatchG} />
            <CostCard
              result={batch} kit={kit} setKit={(patch) => setKit((k) => ({ ...k, ...patch }))}
              offers={offers} onOffer={(o) => setOffers((prev) => withOffer(prev, o))}
              buyLinks={props.buyLinks} loggedIn={props.loggedIn} loginHref={`/login?next=${encodeURIComponent(`/lab?${query}`)}`}
            />

            <EmulsionBlock items={items} data={data} pt={pt} onApply={loadRows} />

            <details className="card lab-fold">
              <summary>Biểu đồ chi tiết <span className="small muted">điểm theo loại da, liều hoạt chất, pH, thành phần</span></summary>
              <div className="lab-charts">
                <SkinScoreBars scores={scores} mine={profile.skin_type} />
                <ContributionChart key={profile.skin_type} scores={scores} initial={profile.skin_type} />
                {doses.length > 0 && <TraitDoseChart doses={doses} needed={needed} />}
                {actives.length > 0 && <ActiveDoseChart doses={actives} />}
                {phInfo.bands.length > 0 && <PhWindowChart bands={phInfo.bands} window={phInfo.window} ph={ph} />}
                <CompositionBar groups={comp} />
              </div>
            </details>
            <LabFeel
              key={`${profile.skin_type}-${profile.climate_zone}-${profile.age_group}`}
              items={items}
              pt={pt}
              ph={ph}
              ingredients={data.ingredients}
              profile={profile}
              initialGoal={profile.skin_type === 'oily' ? 'light' : profile.skin_type === 'dry' ? 'rich' : 'balanced'}
              onApply={loadRows}
              pro={props.pro}
            />
          </>
        )}
        <p className="muted small">
          Cách tính giống điểm trên trang công thức: mỗi nguyên liệu mang đặc tính với da (hút ẩm, làm dịu, kiểm soát dầu…) và chỉ số bít tắc;
          xem <Link href="/skin-research">Nghiên cứu hồ sơ da</Link> để biết nguồn liều và pH. Đây là gợi ý tham khảo cho người tự làm mỹ phẩm, không phải chẩn đoán;
          luôn thử trên vùng da nhỏ 24–48 giờ.
        </p>
      </div>
    </div>
  )
}
