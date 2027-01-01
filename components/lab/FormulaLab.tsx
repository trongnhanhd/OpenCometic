'use client'

import { ShowMore } from '@/components/NavIcon'
import Link from '@/components/Link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from 'react'
import { createLabProfile } from '@/app/lab/actions'
import type { BuyMap } from '@/lib/buy-links'
import { DEFAULT_KIT, withOffer, type Offer } from '@/lib/costing'
import { OPEN_AREAS, type DesignData } from '@/lib/design'
import { calculateBatch, type BatchInput } from '@/lib/lab-batch'
import { fillTo100 } from '@/lib/lab-fill'
import type { Checkup } from '@/lib/lab-review'
import { techCheck } from '@/lib/lab-tech'
import { batchToLab, bySeverity, legalRules, toBatch } from '@/lib/lab-warnings'
import type { Grown, Kind } from '@/lib/formula-grow'
import type { FixPlan, FixProblem } from '@/lib/lab-fix'
import { CATEGORY, CONCERN, CONCERN_SHORT, PREFERENCE, PREFERENCE_SHORT, SENSITIVITY, SKIN_TYPE, label } from '@/lib/labels'
import { PLAN_CAPS } from '@/lib/plans'
import { calculateLiveFormulaSkinMatch, type LiveTip } from '@/lib/live-skin-match'
import { ACTIVES, type ProfileInput } from '@/lib/skin-research'
import {
  SEVERITY_LABEL, activeDoses, buildWarnings, encodeRows, mergeRows, traitDoses,
  type LabData, type LabIngredient, type LabRow, type ProductType, type Warning,
} from '@/lib/lab'
import type { SuggestedFormula } from '@/lib/formula-suggest'
import type { LoginWhy } from '@/lib/login-prompt'
import { rememberDraft, rememberLab, takeDraft } from '@/lib/lab-memory'
import { CostCard, WeighCard } from './BatchBlock'
import Icon, { type IconName } from '../Icon'
import LoginLink from '../auth/LoginLink'
import LabAnalysis from './LabAnalysis'
import LiveSkinBar from './LiveSkinBar'
import { useSkinProfile } from '../skin/SkinProfileProvider'
import KitDrawer from '../kit/KitDrawer'
import MadeLink from '../made/MadeLink'
import { IconFace } from '../recipes/IconTool'
import FixAdvice from './FixAdvice'
import FormulaGrow from './FormulaGrow'
import FormulaSuggest from './FormulaSuggest'
import FixPanel from './FixPanel'
import FixReview from './FixReview'
import IngredientPick, { loadFullList } from '../IngredientPick'
import { pickOptions } from '@/lib/ingredient-pick'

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
/** Ba ô chọn loại sản phẩm đang theo đâu: hồ sơ da, người dùng tự chọn, hay công thức vừa mở */
type Basis = 'skin' | 'hand' | 'formula'
type UndoAt = { at: 'formula' | 'grow' } | { at: 'warnings' | 'tech'; before: Checkup }
type Undo = { rows: { id: string; pct: number }[]; phText: string; kind: Kind & { basis: Basis }; after: LabRow[]; note: string; prev: Undo | null } & UndoAt
const SEV_ICON: Record<Warning['severity'], IconName> = { critical: 'close', serious: 'priority_high', warning: 'warning', info: 'lightbulb' }

export default function FormulaLab(props: {
  /** Kèm các nguyên liệu cần ngay khi mở trang; phần còn lại tải sau */
  data: LabData
  profiles: LabProfile[]
  /** Gợi ý tính sẵn cho hồ sơ mở đầu (startProfile); trống khi bảng đã có công thức */
  suggested: SuggestedFormula[] | null
  initialProfileId: string | null
  /** Vừa đăng nhập từ nút Tạo hồ sơ da: mở sẵn ô tạo hồ sơ */
  createProfile: boolean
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
  pro: boolean
  /** Vừa đăng nhập từ nút Đi chợ cho mẻ thử: mở sẵn ngăn kéo bộ kit */
  openKit: boolean
  /** Công thức đã mở vào đây, giữ trong địa chỉ để dựng lại trang không mất phần đang làm */
  recipeSlug?: string
}) {
  const { recipeSlug } = props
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

  const { profile: mySkin } = useSkinProfile()
  const startProfile = props.profiles.find((p) => p.id === props.initialProfileId) ?? props.profiles.find((p) => p.is_default) ?? props.profiles[0] ?? null
  const router = useRouter()
  // Hồ sơ vừa tạo tại đây, dùng được ngay trong lúc máy chủ gửi lại danh sách
  const [added, setAdded] = useState<LabProfile[]>([])
  const profiles = [...props.profiles, ...added.filter((a) => !props.profiles.some((p) => p.id === a.id))]
  const maxProfiles = props.pro ? PLAN_CAPS.skin.pro : PLAN_CAPS.skin.free
  const openNew = props.createProfile && props.loggedIn && props.profiles.length < maxProfiles
  const [creating, setCreating] = useState(openNew)
  /** Đang tạo mà chưa chọn loại da: để trống, không ghi loại da mặc định vào hồ sơ */
  const [noType, setNoType] = useState(openNew)
  const [beforeNew, setBeforeNew] = useState<LabProfile | null>(startProfile)
  const [saved, setSaved] = useState<LabProfile | null>(null)
  const [saveError, setSaveError] = useState('')
  const [saving, startSaving] = useTransition()
  const [profileId, setProfileId] = useState<string>(openNew ? '' : startProfile?.id ?? '')
  const [profile, setProfile] = useState<ProfileInput>(openNew ? MANUAL : startProfile ?? mySkin ?? MANUAL)
  const [chosen, setChosen] = useState(!openNew && !!(startProfile ?? mySkin))
  // Vừa chọn làn da ở hộp chọn nhanh: chấm ngay theo làn da đó
  const skinKey = JSON.stringify(mySkin)
  const [seenSkin, setSeenSkin] = useState(skinKey)
  if (seenSkin !== skinKey) {
    setSeenSkin(skinKey)
    if (mySkin && !profileId && !creating) { setProfile(mySkin); setChosen(true) }
  }
  const [rows, setRows] = useState<LabRow[]>(props.initialRows.map((r, i) => ({ key: `r${i}`, id: r.id, pct: r.pct })))
  const [pctText, setPctText] = useState<Record<string, string>>(() => Object.fromEntries(props.initialRows.map((r, i) => [`r${i}`, String(r.pct).replace('.', ',')])))
  const [pt, setPt] = useState<ProductType>(props.initialPt)
  const [phText, setPhText] = useState(props.initialPh != null ? String(props.initialPh).replace('.', ',') : '')
  const ph = parseNum(phText)
  const [category, setCategory] = useState(props.initialCategory)
  const [airborne, setAirborne] = useState(props.initialAirborne)
  const [basis, setBasis] = useState<Basis>(props.initialRows.length ? 'formula' : 'skin')
  const setKind = (k: Kind & { basis: Basis }) => { setPt(k.pt); setCategory(k.category); setAirborne(k.airborne); setBasis(k.basis) }
  const [batchG, setBatchG] = useState(props.initialBatchG)
  const [kit, setKit] = useState<BatchInput['kit']>(START_KIT)
  const [offers, setOffers] = useState(props.initialOffers)
  const [copied, setCopied] = useState(false)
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
  const live = useMemo(() => calculateLiveFormulaSkinMatch(items, profile, { data, productType: pt, ph, category }), [items, profile, data, pt, ph, category])
  const { scores, fit } = live
  const doses = useMemo(() => traitDoses(items, data, pt), [items, data, pt])
  const actives = useMemo(() => activeDoses(items, data, pt), [items, data, pt])
  const legal = useMemo(() => legalRules(rules ?? { extra: {}, limits: [], areas: [] }, OPEN_AREAS), [rules])
  const ctx = useMemo(() => ({
    ...legal, offers, owned: new Set(props.owned),
  }), [legal, offers, props.owned])
  const batch = useMemo(() => calculateBatch(
    { items: items.map((x) => ({ id: x.ing.id, pct: x.pct })), batchG, kind: pt, category, title: airborne ? 'xịt' : '', ph, kit },
    { ...ctx, ingredients: new Map(items.map((x) => [x.ing.id, toBatch(x.ing)])) },
  ), [items, batchG, pt, category, airborne, ph, kit, ctx])
  const warnings = useMemo(() => {
    const own = buildWarnings({ items, data, pt, ph, profile, fit, scores, legalChecked: !!rules })
    // Chưa có giới hạn thì chưa kết luận được gì từ phép kiểm của mẻ
    return rules ? [...batchToLab(batch.warnings, (id) => ingById.get(id)?.name_vi), ...own].sort(bySeverity) : own
  }, [items, data, pt, ph, profile, fit, scores, rules, batch, ingById])
  const tech = useMemo(() => techCheck(items, data, pt, ph, batch.warnings.filter((w) => w.code === 'weak_preservative').map((w) => w.message)), [items, data, pt, ph, batch])
  const total = rows.reduce((s, r) => s + (r.id ? r.pct : 0), 0)
  /** Kết quả mọi phép kiểm lúc này: chụp lại trước khi sửa, rồi so với chính nó sau khi sửa */
  const checkup = useMemo((): Checkup => ({ total, ph, score: live.score, warnings, tech: tech.alerts, emulsion: tech.emulsion, water: tech.inp.contains_water }), [total, ph, live, warnings, tech])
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
    window.history.replaceState(null, '', `/lab?${query}${recipeSlug ? `&recipe=${encodeURIComponent(recipeSlug)}` : ''}`)
  }, [query, recipeSlug])
  // Nhớ bản gần nhất để form đóng góp lấy lại được. Mới mở công thức của người khác ra xem thì chưa tính là của mình
  const [openedRows] = useState(rows)
  useEffect(() => {
    if (props.source && rows === openedRows) return
    const f = encodeRows(rows.filter((r) => r.pct > 0))
    if (f) rememberLab({ f, pt, ph, category })
  }, [rows, pt, ph, category, props.source, openedRows])

  // Khách tự khai làn da hoặc chỉnh mức tính giá: nhớ lại để sau khi đăng nhập không phải nhập lại
  useEffect(() => {
    if (!props.loggedIn && chosen) rememberDraft({ f: encodeRows(rows), profile, kit })
  }, [props.loggedIn, chosen, rows, profile, kit])
  useEffect(() => {
    if (!props.loggedIn) return
    const d = takeDraft<ProfileInput, BatchInput['kit']>(encodeRows(openedRows))
    if (!d) return
    const t = setTimeout(() => { setProfileId(''); setProfile(d.profile); setChosen(true); setNoType(false); setKit(d.kit) }, 0)
    return () => clearTimeout(t)
  }, [props.loggedIn, openedRows])

  // Bảng còn trống: loại sản phẩm, nhóm và pH đi theo hồ sơ da đang chấm. Hồ sơ mở đầu thì máy chủ đã tính sẵn
  const empty = !rows.some((r) => r.id)
  const follow = basis === 'skin' && empty && chosen && !noType
  const derived = useRef<ProfileInput | null>(props.initialRows.length || recipeSlug ? null : startProfile)
  const baseData = props.data
  useEffect(() => {
    if (!follow) { derived.current = null; return }
    if (derived.current === profile) return
    let live = true
    import('@/lib/formula-grow').then((lib) => {
      if (!live) return
      derived.current = profile
      const d = lib.skinDefaults(profile, baseData)
      setPt(d.pt); setCategory(d.category); setAirborne(d.airborne); setPhText(d.ph === null ? '' : vn(d.ph))
    }).catch(() => {})
    return () => { live = false }
  }, [follow, profile, baseData])

  // Thao tác
  const setRow = (key: string, patch: Partial<LabRow>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const setPct = (key: string, text: string) => {
    setPctText((m) => ({ ...m, [key]: text }))
    setRow(key, { pct: Math.max(0, parseNum(text) ?? 0) })
  }
  const loadRows = (list: { id: string; pct: number }[]) => {
    const next = list.map((r) => ({ key: newKey(), id: r.id, pct: r.pct }))
    setRows(next)
    setPctText(Object.fromEntries(next.map((r) => [r.key, r.pct ? vn(r.pct, 3) : ''])))
    return next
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
  /** Theo gợi ý của thanh chỉ số: giảm một chất, thêm nước cho đủ 100% nhưng không thêm quá phần vừa bớt */
  const applyTip = (t: LiveTip) => {
    const first = rows.find((r) => r.id === t.id)
    const water = rows.find((r) => r.id === 'ing_aqua')
    if (!first || !water) return
    const cut = t.from - t.to
    const add = Math.min(cut, Math.max(0, 100 - (total - cut)))
    loadRows(rows.filter((r) => r.id && (r === first || r.id !== t.id)).map((r) => ({
      id: r.id, pct: r === first ? t.to : r === water ? Math.round((r.pct + add) * 1000) / 1000 : r.pct,
    })))
  }
  // Chỉnh sửa theo gợi ý: đang mở cho cả công thức ('all'), cho cả phần kỹ thuật ('kt') hay cho riêng một cảnh báo (theo key)
  const [fixing, setFixing] = useState<string | null>(null)
  const openFix = (key: string) => setFixing(fixing === key ? null : key)
  const techFixing = !!fixing?.startsWith('kt')
  /**
   * Bảng trước khi máy sửa, điền hoặc xoá hết, để hoàn tác; `at`: báo ở mục nào; `before`: sửa lỗi thì kèm kết quả kiểm tra trước đó để đánh giá lại;
   * `prev`: lần sửa ngay trước, để hoàn tác từng bước. Người dùng tự sửa tiếp thì thôi mời hoàn tác
   */
  const [undo, setUndo] = useState<Undo | null>(null)
  const remember = (after: LabRow[], u: { note: string } & UndoAt) => { setUndo({ rows, phText, kind: { pt, category, airborne, basis }, after, prev: undo?.after === rows ? undo : null, ...u }); setFixing(null) }
  const problem = useMemo((): FixProblem => ({ rows, ph, pt, category, airborne, profile, data, rules: rules && legal }), [rows, ph, pt, category, airborne, profile, data, rules, legal])
  const within = useMemo((): Kind => ({ pt, category, airborne }), [pt, category, airborne])
  // Đủ danh sách nguyên liệu và giới hạn pháp lý mới tính, không thì cách sửa thiếu chất để thay
  const fixReady = (!!full || loadFailed) && (!!rules || rulesFailed)
  const applyFix = (plan: FixPlan, note: string, at: 'warnings' | 'tech' = techFixing ? 'tech' : 'warnings') => {
    // Chất đã chọn mà chưa điền tỷ lệ thì giữ nguyên trong bảng
    const after = loadRows([...plan.rows, ...rows.filter((r) => r.id && !(r.pct > 0) && !plan.rows.some((x) => x.id === r.id)).map((r) => ({ id: r.id, pct: 0 }))])
    if (plan.phChange) setPhText(vn(plan.phChange.to))
    remember(after, { note, at, before: checkup })
  }
  /** Áp dụng một gợi ý cải tiến ở tab Cảm quan & Khí hậu: có gợi ý chỉ đổi pH mục tiêu chứ không đổi bảng */
  const applySuggestion = (list: { id: string; pct: number }[], suggPh?: [number, number]) => {
    const after = loadRows(list)
    if (suggPh) setPhText(vn((suggPh[0] + suggPh[1]) / 2, 1))
    return after
  }
  /** Đổi cặp nhũ hoá ở khối Pha dầu và nước: cũng đánh giá lại như mọi cách sửa khác */
  const applyPair = (list: { id: string; pct: number }[], note: string) => remember(loadRows(list), { note, at: 'tech', before: checkup })
  /** Bấm khi đã đủ và không còn ô trống thì null: nút mờ đi */
  const filled = useMemo(() => fillTo100(rows, ingById), [rows, ingById])
  const fill100 = () => { if (filled) remember(loadRows(filled.rows), { note: filled.note, at: 'formula' }) }
  const clearAll = () => {
    remember(loadRows([]), { note: 'Đã xoá hết bảng.', at: 'formula' })
    if (basis === 'formula') setBasis('skin')
  }
  // Bảng dựng từ hồ sơ da thì nút hoàn tác nằm trong phần kết quả của FormulaGrow
  const undone = (at: 'warnings' | 'formula' | 'tech') => undo?.after === rows && undo.at === at && (!('before' in undo)
    ? <p className="small fix-done" role="status">{undo.note} <button type="button" className="link-btn" onClick={undoFix}>Hoàn tác</button></p>
    : <FixReview before={undo.before} after={checkup} note={undo.note} at={undo.at} onUndo={undoFix} onMore={(part) => setFixing(part === 'tech' ? 'kt' : 'all')} />)
  const fixPanel = (only?: string) => <FixPanel key={only ?? 'all'} problem={problem} ready={fixReady} only={only} onApply={(plan, note) => applyFix(plan, note)} onClose={() => setFixing(null)} />
  const undoFix = () => {
    if (!undo) return
    const back = loadRows(undo.rows)
    setPhText(undo.phText)
    setKind(undo.kind)
    const prev = undo.prev && { ...undo.prev, after: back }
    setUndo(prev?.at === 'grow' ? { ...prev, at: 'formula', note: 'Đã quay lại công thức gợi ý trước đó.' } : prev)
  }
  /** Đưa công thức trang gợi ý vào bảng, hoàn tác được */
  const applyFormula = (f: SuggestedFormula & { rows: { id: string; pct: number }[] }) => {
    const after = loadRows(f.rows)
    setPhText(f.ph === null ? '' : vn(f.ph))
    remember(after, { note: `Đã đưa “${f.name}” vào bảng. Đây là điểm bắt đầu: xem cảnh báo và chỉnh tỷ lệ trước khi làm.`, at: 'formula' })
    // Gợi ý nằm ở đầu trang: đưa người dùng tới bảng vừa điền
    setTimeout(() => document.getElementById('lab-cong-thuc')?.scrollIntoView({ block: 'start' }), 0)
  }
  /** Công thức vừa dựng từ hồ sơ da: thay cả bảng, loại sản phẩm và pH */
  const applyGrown = (g: Grown) => {
    const after = loadRows(g.rows)
    setPhText(g.ph === null ? '' : vn(g.ph))
    setPt(g.pt); setCategory(g.category); setAirborne(g.airborne)
    remember(after, { note: '', at: 'grow' })
  }
  /** Bỏ phần tự chọn, quay về loại sản phẩm hợp hồ sơ da */
  const followSkin = async () => {
    const lib = await import('@/lib/formula-grow').catch(() => null)
    if (!lib) return
    const d = lib.skinDefaults(profile, data)
    setKind({ ...d, basis: 'skin' })
    if (d.ph !== null && !items.length) setPhText(vn(d.ph))
  }
  const pickProfile = (id: string) => {
    setProfileId(id)
    const p = profiles.find((x) => x.id === id)
    setProfile(p ?? MANUAL)
    setChosen(!!p)
    setSaved(null)
  }
  /** Đang nhập tay thì giữ các ô đã chọn; đang dùng hồ sơ khác thì bắt đầu từ ô trống */
  const newProfile = () => {
    setBeforeNew(profiles.find((p) => p.id === profileId) ?? null)
    if (profileId || !chosen) { pickProfile(''); setNoType(true) }
    setSaved(null)
    setSaveError('')
    setCreating(true)
  }
  const cancelNew = () => {
    if (beforeNew) pickProfile(beforeNew.id)
    setNoType(false)
    setCreating(false)
  }
  const saveNew = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const name = new FormData(e.currentTarget).get('name')
    setSaveError('')
    startSaving(async () => {
      const r = await createLabProfile({ ...profile, name }).catch(() => ({ error: 'Chưa lưu được. Hãy kiểm tra mạng rồi thử lại.', profile: undefined }))
      if (!r.profile) return setSaveError(r.error ?? 'Chưa lưu được. Hãy thử lại.')
      setAdded((a) => [...a, r.profile!])
      setProfileId(r.profile.id)
      setProfile(r.profile)
      setSaved(r.profile)
      setCreating(false)
      router.refresh()
    })
  }
  const edit = (patch: Partial<ProfileInput>) => { setChosen(true); setProfile((p) => ({ ...p, ...patch })) }
  const toggle = (field: 'concerns' | 'preferences', v: string) => {
    setChosen(true)
    setProfile((p) => ({ ...p, [field]: p[field].includes(v) ? p[field].filter((x) => x !== v) : [...p[field], v] }))
  }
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
  const profileName = profiles.find((p) => p.id === profileId)?.name
  /** Việc cần tài khoản: khách bấm thì mở hộp đăng nhập tại chỗ, vào xong tới thẳng nơi đó với công thức đang nhập */
  const actions: { why: LoginWhy; href: string; text: string; icon: IconName }[] = [
    { why: 'lab-save', href: editorHref, text: 'Lưu công thức', icon: 'save' },
    { why: 'lab-sheet', href: `/lab/phieu?${query}`, text: 'Xuất phiếu pha chế', icon: 'print' },
    { why: 'lab-share', href: '/recipes/dong-gop?tu=lab', text: 'Đóng góp cho cộng đồng', icon: 'groups' },
  ]
  const shoppingHref = `/shopping?d=${encodeURIComponent(encodeRows(rows))}&dg=${Math.round(batchG)}&dn=${encodeURIComponent('Bản nháp phòng pha chế')}`

  const extraCount = profile.preferences.length + (profile.allergies?.trim() ? 1 : 0) + (profile.pregnant_or_nursing ? 1 : 0)
  const shownConcerns = Object.entries(CONCERN_SHORT).filter(([k], i) => k !== 'other' && (allConcerns || i < FIRST_CONCERNS || profile.concerns.includes(k)))
  const moreConcerns = Object.keys(CONCERN_SHORT).filter((k) => k !== 'other').length - shownConcerns.length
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
          <select required value={noType ? '' : profile.skin_type} onChange={(e) => { setNoType(false); edit({ skin_type: e.target.value }) }}>
            {noType && <option value="" disabled>Chọn loại da</option>}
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
        </div>
        {!allConcerns && moreConcerns > 0 && <ShowMore small noun="vấn đề da" left={moreConcerns} onClick={() => setAllConcerns(true)} />}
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

  const newButton = !props.loggedIn ? (
    <LoginLink why="lab-skin-new" className="btn small" next={`/lab?${query}&hs=moi`}><Icon name="add_circle" /> Tạo hồ sơ da</LoginLink>
  ) : profiles.length < maxProfiles ? (
    <button type="button" className={`btn small${profiles.length ? ' secondary' : ''}`} onClick={newProfile}><Icon name="add_circle" /> {profiles.length ? 'Tạo hồ sơ da mới' : 'Tạo hồ sơ da'}</button>
  ) : props.pro ? (
    <p className="small muted m-0">Bạn đã lưu đủ {maxProfiles} hồ sơ. <Link href="/my/skin">Xoá bớt</Link> để tạo hồ sơ mới.</p>
  ) : (
    <p className="small muted m-0">Bạn đã lưu đủ {maxProfiles} hồ sơ của gói Miễn phí. <Link href="/nang-cap#goi" data-pro="skin" aria-haspopup="dialog">Nâng cấp Pro</Link> để tạo tới {PLAN_CAPS.skin.pro} hồ sơ.</p>
  )

  return (
    <div className="lab">
      {props.loggedIn && items.length > 0 && <KitDrawer source={{ formula: items.map((x) => ({ id: x.ing.id, pct: x.pct })) }} title="Công thức đang thử" grams={batchG} selfBuyHref={shoppingHref} openNow={props.openKit} />}
      <div className="lab-form">
        <FormulaSuggest profile={profile} profileName={profileName} pt={pt} category={category} first={openNew ? null : props.suggested} onUse={applyFormula} />
        {/* Hồ sơ */}
        <fieldset className="card lab-card">
          <legend>1. Hồ sơ da</legend>
          {creating ? (
            <form onSubmit={saveNew} className="lab-new-skin" aria-busy={saving}>
              <label className="small">Tên hồ sơ<br />
                <input name="name" required maxLength={60} autoFocus defaultValue={profiles.length ? '' : 'Da của tôi'} placeholder="ví dụ: Da mặt của tôi, Mẹ" />
              </label>
              {profileFields}
              {saveError && <p className="error small m-0" role="alert">{saveError}</p>}
              <div className="row wrap">
                <button type="submit" className="btn small" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu hồ sơ da'}</button>
                <button type="button" className="btn secondary small" onClick={cancelNew} disabled={saving}>Thôi</button>
              </div>
            </form>
          ) : (<>
          {profiles.length > 0 ? (
            <label className="small">Dùng hồ sơ đã lưu<br />
              <select value={profileId} onChange={(e) => pickProfile(e.target.value)}>
                {profiles.map((p) => <option key={p.id} value={p.id}>{p.name} · {label(SKIN_TYPE, p.skin_type).toLowerCase()}</option>)}
                <option value="">Nhập tay (không lưu)</option>
              </select>
            </label>
          ) : (
            <p className="small muted m-0">
              {props.loggedIn ? <>Bạn chưa có hồ sơ da. Tạo một lần để mọi trang tự chấm theo da bạn, hoặc nhập tay bên dưới.</>
                : <><LoginLink why="lab-skin" next={`/lab?${query}`}>Đăng nhập</LoginLink> để dùng hồ sơ da đã lưu, hoặc nhập tay bên dưới.</>}
            </p>
          )}
          {saved && (
            <p className="ok small m-0" role="status">
              Đã lưu hồ sơ “{saved.name}”. <Link href={`/my/skin#hs-${saved.id}`}>Thêm chất cần tránh, độ tuổi, khí hậu</Link>
            </p>
          )}
          {!profileId && newButton}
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
          {profileId && newButton}
          </>)}
        </fieldset>

        {/* Công thức */}
        <fieldset className="card lab-card lab-formula" id="lab-cong-thuc">
          <legend>2. Công thức</legend>
          {rows.length > 0 && <div className="icon-tools lab-top">
            <button type="button" className="ico-tool" aria-label="Xoá hết" onClick={clearAll}><IconFace icon="delete" text="Xoá hết" /></button>
          </div>}
          {props.source && <p className="small muted">Đang phân tích: {props.source}</p>}
          <div className="lab-grid2">
            <label className="small">Loại sản phẩm<br />
              <select value={pt} onChange={(e) => { setPt(e.target.value as ProductType); setBasis('hand') }}>
                <option value="leave_on">Lưu trên da</option>
                <option value="rinse_off">Rửa trôi</option>
              </select>
            </label>
            <label className="small">Dùng cho<br />
              <select value={category} onChange={(e) => { setCategory(e.target.value); setBasis('hand') }}>
                {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="small">pH dự kiến<br />
              <input inputMode="decimal" value={phText} onChange={(e) => setPhText(e.target.value)} placeholder="ví dụ: 5,5" />
            </label>
            <label className="small row lab-air"><input type="checkbox" checked={airborne} onChange={(e) => { setAirborne(e.target.checked); setBasis('hand') }} /> Dạng xịt hoặc bột rời</label>
          </div>
          {chosen && !noType && basis !== 'formula' && (
            <p className="small muted m-0">{basis === 'skin' ? 'Đang chọn theo hồ sơ da ở phần 1, bạn đổi lại được.' : <>Bạn đang tự chọn. <button type="button" className="link-btn" onClick={followSkin}>Chọn theo hồ sơ da</button></>}</p>
          )}
          <FormulaGrow
            profile={profile} profileName={profileName} chosen={chosen} data={data} rules={problem.rules} ready={fixReady} rows={rows}
            block={noType ? 'Chọn loại da ở phần 1 trước.' : undefined} within={basis === 'skin' ? null : within}
            onApply={applyGrown} onUndo={undo?.after === rows && undo.at === 'grow' ? undoFix : null}
            onClose={() => setUndo((u) => (u?.at === 'grow' ? { ...u, at: 'formula', note: 'Đã điền bảng theo gợi ý công thức.' } : u))}
          />
          {items.length > 0 && <LiveSkinBar live={live} profile={profile} profileName={profileName} chosen={chosen} onApply={rows.some((r) => r.id === 'ing_aqua') ? applyTip : undefined} />}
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
                    <td><button type="button" className="icon-btn" onClick={() => removeRow(r.key)} aria-label="Xoá dòng"><Icon name="close" /></button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {loadFailed && !full && <p className="small muted" role="status">Chưa tải được danh sách nguyên liệu đầy đủ, nên ô tìm chỉ có một phần. Tải lại trang để thử lại.</p>}
          <div className="icon-tools lab-fill">
            <button type="button" className="ico-tool" aria-label="Thêm nguyên liệu" onClick={() => addRow()}><IconFace icon="add" text="Thêm nguyên liệu" /></button>
            <button type="button" className="ico-tool" aria-label="Điền đủ 100%" aria-disabled={!filled} onClick={fill100}><IconFace icon="balance" text={!rows.some((r) => r.id) ? 'Điền đủ 100%, cần có nguyên liệu trước' : filled ? 'Điền đủ 100%' : 'Đã đủ 100%'} /></button>
            <div className={`total-meter${Math.abs(total - 100) <= 0.05 ? ' ok' : total > 100 ? ' over' : ''}`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(total * 100) / 100} aria-label="Tổng tỷ lệ">
              <span style={{ width: `${Math.min(100, total)}%` }} />
              <strong>{vn(total)}%</strong>
            </div>
          </div>
          {undone('formula')}
          {rows.length > 0 && (
            <div className="icon-tools">
              {actions.map((a, i) => props.loggedIn
                ? <Link key={a.why} className={`ico-tool${i ? '' : ' main'}`} href={a.href} prefetch={false} aria-label={a.text}><IconFace icon={a.icon} text={a.text} /></Link>
                : <LoginLink key={a.why} className={`ico-tool${i ? '' : ' main'}`} why={a.why} next={a.href} label={a.text}><IconFace icon={a.icon} text={a.text} /></LoginLink>)}
              {items.length > 0 && (props.loggedIn
                ? <button type="button" className="ico-tool" data-kit-open aria-haspopup="dialog" aria-label="Đi chợ cho mẻ thử"><IconFace icon="shopping_cart" text="Đi chợ cho mẻ thử" /></button>
                : <LoginLink className="ico-tool" why="kit" next={`/lab?${query}&kit=1`} label="Đi chợ cho mẻ thử"><IconFace icon="shopping_cart" text="Đi chợ cho mẻ thử" /></LoginLink>)}
              {items.length > 0 && <MadeLink className="ico-tool" href={`/lab/dat-lam?${query}`}><span className="ico-tip">Đặt làm mẻ này</span></MadeLink>}
              <button type="button" className="ico-tool" aria-label="Sao chép liên kết phân tích" onClick={copyLink}><IconFace icon={copied ? 'check_circle' : 'link'} text={copied ? 'Đã chép liên kết' : 'Chép liên kết phân tích'} /></button>
            </div>
          )}
        </fieldset>
      </div>

      <div className="lab-results" aria-live="polite">
        {!items.length ? (
          <section className="card lab-empty">
            <h3>Chưa có thành phần</h3>
            <p className="small">Bấm <strong>Gợi ý công thức</strong> để dựng sẵn một công thức theo hồ sơ da, mở <strong>OpenCosmetic gợi ý riêng cho bạn</strong> để chọn công thức có sẵn, hoặc tự thêm nguyên liệu và tỷ lệ. Điểm, biểu đồ và cảnh báo cập nhật ngay khi bạn sửa.</p>
          </section>
        ) : (
          <>
            {(warnings.length > 0 || (undo?.after === rows && undo.at === 'warnings')) && (
              <section className="card lab-warnings" id="canh-bao">
                <div className="fix-head">
                  <h3>Cảnh báo và gợi ý ({warnings.length})</h3>
                  {warnings.some((w) => !w.advice) && (
                    <button type="button" className="btn small" aria-expanded={fixing === 'all'} onClick={() => openFix('all')}>Chỉnh sửa theo gợi ý</button>
                  )}
                </div>
                {undone('warnings')}
                {fixing === 'all' && fixPanel()}
                <ul>
                  {warnings.map((w) => {
                    const add = w.add && ingById.has(w.add.id) && !rows.some((r) => r.id === w.add!.id) ? w.add : null
                    return (
                      <li key={w.key} className={`sev sev-${w.severity}`}>
                        <span className="sev-icon" aria-hidden><Icon name={SEV_ICON[w.severity]} /></span>
                        <div>
                          <div><span className="sev-label">{SEVERITY_LABEL[w.severity]}</span> <strong>{w.title}</strong></div>
                          <div className="small">{w.why}</div>
                          {(w.fix || !w.advice) && (
                            <div className="small sev-fix">
                              {w.fix && <span>Cách sửa: {w.fix}</span>}
                              {add ? <button type="button" className="btn secondary small" onClick={() => addRow(add.id, add.pct)}>Thêm {vn(add.pct)}%</button>
                                : !w.advice && <button type="button" className="btn secondary small" aria-expanded={fixing === w.key} onClick={() => openFix(w.key)}>Tính cách sửa</button>}
                            </div>
                          )}
                          {fixing === w.key && fixPanel(w.key)}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            {rulesFailed && <p className="notice small m-0" role="status">Chưa tải được giới hạn của Việt Nam và ASEAN nên cảnh báo mới xét theo EU. Tải lại trang để thử lại.</p>}

            <WeighCard result={batch} batchG={batchG} onBatch={setBatchG} />
            <CostCard
              result={batch} kit={kit} setKit={(patch) => setKit((k) => ({ ...k, ...patch }))}
              offers={offers} onOffer={(o) => setOffers((prev) => withOffer(prev, o))}
              buyLinks={props.buyLinks} loggedIn={props.loggedIn} loginNext={`/lab?${query}`}
            />

            <LabAnalysis
              items={items} data={data} ph={ph} profile={profile} scores={scores} doses={doses} actives={actives} needed={needed}
              tech={tech} fixing={fixing} onFix={openFix} fixPanel={techFixing && fixPanel(fixing!)}
              advice={(a, i, more) => <FixAdvice problem={problem} ready={fixReady} only={a.key} order={i} general={a.fix} more={more} onApply={(plan, note) => applyFix(plan, note, 'tech')} />}
              review={undone('tech')} onPair={applyPair}
              onApply={applySuggestion} pro={props.pro}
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
