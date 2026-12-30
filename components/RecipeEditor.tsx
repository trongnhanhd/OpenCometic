'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { flushSync } from 'react-dom'
import { IconButton } from '@/components/NavIcon'
import { saveRecipeAction } from '@/app/recipes/editor-actions'
import { COST, DIFFICULTY, SKIN, label } from '@/lib/labels'
import { regionName } from '@/lib/legal'
import { cheapestPerGram, kitCost, kitNeeds, planPurchase, withOffer, type KitPlan, type Offer } from '@/lib/costing'
import {
  AVOID, OPEN_AREAS, breaksRule, checkLegal, findCandidates, findSavings, indexLimits, legalMax, legalState, missingRoles, productForm, skinFit, startPct,
  type Brief, type Candidate, type DesignData, type DesignIng, type ProductKind, type SortBy,
} from '@/lib/design'
import type { DesignPlan } from '@/lib/design-plan'
import { suggestIngredients } from '@/lib/suggest-ingredients'
import { autoRole, fnLabel, nextRole } from '@/lib/ingredients'
import type { LabIngredient } from '@/lib/lab'
import { EDITOR_STOPS, editorJourney, STOPS, type Act, type StopKey, type Task } from '@/lib/journey'
import JourneyBar from './journey/JourneyBar'
import OwnMap from './journey/OwnMap'
import { markSaving, renewMap } from './journey/trip-store'
import { NEW_TRIP } from '@/lib/trip'
import IngredientPick, { IngredientName, loadFullList } from './IngredientPick'
import { pickOptions } from '@/lib/ingredient-pick'
import BriefStep from './recipes/design/BriefStep'
import ComparePanel, { LegalChip, ViewIngredient, type Target } from './recipes/design/ComparePanel'
import CostStep from './recipes/design/CostStep'
import PageSuggest from './recipes/design/PageSuggest'
import EditorChecks from './recipes/EditorChecks'
import EditorSteps from './recipes/EditorSteps'
import { editorChecks, formulaBase, pickBaseOil } from '@/lib/editor-checks'
import { checkHazards } from '@/lib/hazards'
import { isOpenQs } from '@/lib/qs'
import Hazards from './Hazards'
import MadeLink from '@/components/made/MadeLink'
import Icon from './Icon'
import HazardRules from './HazardRules'
import { ProcessMap } from './make/Process'
import { buildFlow } from '@/lib/process'
import { checkProcess } from '@/lib/process-check'
import { checkClaims, MAX_CLAIM, type ClaimRule } from '@/lib/claims'
import { MAX_NAMES, makeMatcher, splitNames, toMatchable } from '@/lib/ingredient-names'
import { KIND_VI, suggestProcess, type SuggestResult } from '@/lib/suggest-process'
import IngredientNamesBox from './IngredientNamesBox'
import SuggestedProcess from './SuggestedProcess'
import {
  AUTO_TAGS, WATER, balance, changedSteps, emptyItem, emptyPhase, fillRow, phaseCode, round3, setQs, toPayload, typicalText,
  type EditorItem, type EditorPhase, type EditorState, type Option,
} from '@/lib/editor'

type Props = {
  initial: EditorState
  /** nguyên liệu có sẵn khi trang mở; phần còn lại của thư viện tải sau */
  known: (Option & { phase_hint: string | null; functions?: string[]; typical?: string; inci?: string; names?: string[]; typicalMin?: number | null; typicalMax?: number | null; used?: number; custom?: boolean })[]
  equipment: Option[]
  tags: Option[]
  claimRules?: ClaimRule[]
  /** giá đang biết của các nguyên liệu, theo nơi mua */
  offers?: Offer[]
  /** nguyên liệu đã có trong tủ */
  owned?: string[]
  isPro?: boolean
  /** đường dẫn của công thức đã lưu đang sửa */
  slug?: string
  /** công thức đã lưu: bị trả về hay chưa, các bước 6 tới 9 đã xong từ trước */
  progress?: { rejected: boolean; done: StopKey[] }
}

/** Năm bước của trình soạn là năm chặng đầu của bản đồ */
const STEPS = STOPS.slice(0, EDITOR_STOPS).map((x) => x.title)
const FORMULA_STEP = 1
const COST_STEP = 3
/** Tên bước cuối trên thanh tiến trình nói cả việc sau khi lưu */
const BAR_STEPS = STEPS.map((x, i) => (i === STEPS.length - 1 ? 'Kiểm tra & Xuất bản' : x))
const QS_HINT = 'Tích chọn để tự động bù phần trăm còn thiếu cho đủ 100%'
const PHASE_NAME: Record<string, string> = { water: 'Pha nước', oil: 'Pha dầu', solid: 'Pha dầu', cool_down: 'Pha nguội (dưới 40 °C)' }

/** Dòng của danh sách /lab/ingredients thành lựa chọn của trình soạn */
const fromLibrary = (i: LabIngredient): Props['known'][number] => ({
  ...toMatchable(i), typicalMin: i.typical_min, typicalMax: i.typical_max, phase_hint: i.phase_hint, functions: i.functions, typical: typicalText(i.typical_min, i.typical_max), used: i.used,
})

/** Điền vai trò cho các dòng còn trống khi mở công thức */
function fillRoles(s: EditorState, ingredients: Props['known']): EditorState {
  const fns = new Map(ingredients.map((i) => [i.id, i.functions ?? []]))
  return { ...s, phases: s.phases.map((p) => ({ ...p, items: p.items.map((i) => (i.note.trim() ? i : { ...i, note: autoRole(fns.get(i.ingredient_id) ?? []) })) })) }
}

export default function RecipeEditor({ initial, known, equipment, tags, claimRules = [], offers: initialOffers = [], owned = [], isPro = false, slug, progress }: Props) {
  const [s, setS] = useState<EditorState>(() => fillRoles(initial, known))
  const [start] = useState(s)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const router = useRouter()
  const [step, setStep] = useState(initial.id ? 1 : 0)
  const [focus, setFocus] = useState<{ el: HTMLElement; report?: boolean } | null>(null)
  const form = useRef<HTMLFormElement>(null)

  function goTo(i: number) {
    setStep(i)
    setFocus(form.current ? { el: form.current } : null)
  }
  /** Mở đúng bước (và mục đang gập) chứa một phần tử */
  function reveal(el: HTMLElement, report?: boolean) {
    for (let d = el.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true
    const at = el.closest<HTMLElement>('[data-step]')
    if (at) setStep(Number(at.dataset.step))
    setFocus({ el, report })
  }
  // Cuộn sau khi bước đã hiện ra; ô chưa hợp lệ thì để trình duyệt báo lỗi ngay tại ô
  useEffect(() => {
    if (!focus) return
    if (focus.report) (focus.el as HTMLInputElement).reportValidity()
    else focus.el.scrollIntoView()
  }, [focus])
  // Liên kết từ trang khác, ví dụ /edit#ed-use
  useEffect(() => {
    const t = setTimeout(() => {
      const el = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null
      if (el && form.current?.contains(el)) reveal(el)
    }, 0)
    return () => clearTimeout(t)
  }, [])

  const set = <K extends keyof EditorState>(k: K, v: EditorState[K]) => setS((prev) => ({ ...prev, [k]: v }))
  const setPhase = (pi: number, patch: Partial<EditorPhase>) =>
    setS((prev) => ({ ...prev, phases: prev.phases.map((p, i) => (i === pi ? { ...p, ...patch } : p)) }))
  const setItem = (pi: number, ii: number, patch: Partial<EditorItem>) =>
    setS((prev) => {
      const next = {
        ...prev,
        phases: prev.phases.map((p, i) =>
          i === pi ? { ...p, items: p.items.map((it, j) => (j === ii ? { ...it, ...patch } : it)) } : p,
        ),
      }
      // Gõ thẳng vào dòng đang bù thì tôn trọng số vừa gõ; thay nguyên liệu của dòng đó thì vẫn tính lại
      const typed = patch.ingredient_id === undefined && fillRow(next, noFill) === next.phases[pi].items[ii]
      return patch.percentage === undefined || typed ? next : balance(next, noFill)
    })
  const setDesign = (patch: Partial<DesignPlan>) => setS((prev) => ({ ...prev, design: { ...prev.design, ...patch } }))
  const setKit = (patch: Partial<KitPlan>) => setS((prev) => ({ ...prev, design: { ...prev.design, kit: { ...prev.design.kit, ...patch } } }))
  const toggle = (k: 'skin_types' | 'tag_ids' | 'equipment_ids' | 'target_regions', id: string) =>
    setS((prev) => ({ ...prev, [k]: prev[k].includes(id) ? prev[k].filter((x) => x !== id) : [...prev[k], id] }))

  // Dòng có tên gõ tay chưa khớp thư viện vẫn tính vào tổng tỷ lệ
  const allItems = s.phases.flatMap((p) => p.items).filter((i) => i.ingredient_id || i.name?.trim())
  const total = useMemo(() => allItems.reduce((sum, i) => sum + (parseFloat(i.percentage) || 0), 0), [allItems])
  const [fullList, setFullList] = useState<Props['known'] | null>(null)
  const [listFailed, setListFailed] = useState(false)
  const loadList = useCallback(() => {
    setListFailed(false)
    loadFullList().then((list) => {
      const full = list.map(fromLibrary)
      setFullList(full)
      // Tên gõ trước khi danh sách tới nơi: khớp lại
      const find = makeMatcher([...full, ...known])
      setS((prev) => ({
        ...prev,
        phases: prev.phases.map((p) => ({ ...p, items: p.items.map((it) => {
          const hit = it.ingredient_id || !it.name?.trim() ? null : find(it.name)
          return hit ? { ...it, ingredient_id: hit.id, note: it.note.trim() ? it.note : autoRole(hit.functions ?? []) } : it
        }) })),
      }))
    }, () => setListFailed(true))
  }, [known])
  useEffect(() => { const t = setTimeout(loadList, 0); return () => clearTimeout(t) }, [loadList])
  const ingredients = useMemo(() => {
    if (!fullList) return known
    const have = new Set(fullList.map((i) => i.id))
    return [...fullList, ...known.filter((i) => !have.has(i.id))]
  }, [fullList, known])
  const ingById = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients])
  const match = useMemo(() => makeMatcher(ingredients), [ingredients])
  const nameOf = (it: EditorItem) => it.name ?? ingById.get(it.ingredient_id)?.label ?? ''
  const fnsOf = (id: string) => ingById.get(id)?.functions ?? []
  /** Chất chỉnh pH ghi “vừa đủ” nghĩa là thêm từng chút tới khi đạt, không dùng để bù cho đủ 100% */
  const noFill = (id: string) => fnsOf(id).includes('ph_adjuster')
  const filler = fillRow(s, noFill)
  const shortName = (it: EditorItem) => (ingById.get(it.ingredient_id)?.names?.[0] ?? nameOf(it)).trim()
  /** Dòng đang gõ tên; các dòng khác đã khớp thư viện thì hiện tên hai dòng */
  const [naming, setNaming] = useState<string | null>(null)
  /** Đổi nguyên liệu của một dòng, vai trò đổi theo */
  const setIngredient = (pi: number, ii: number, id: string, patch: Partial<EditorItem>, fn?: string) => {
    const it = s.phases[pi].items[ii]
    setItem(pi, ii, { ...patch, ingredient_id: id, ...(id !== it.ingredient_id && { note: nextRole(it.note, fnsOf(it.ingredient_id), fnsOf(id), fn) }) })
  }
  const typeName = (pi: number, ii: number, text: string) => setIngredient(pi, ii, match(text)?.id ?? '', { name: text })
  const [bulk, setBulk] = useState<Record<string, string>>({})
  function addMany(pi: number) {
    const key = s.phases[pi].key
    const entries = splitNames(bulk[key] ?? '').slice(0, MAX_NAMES)
    if (!entries.length) return
    const rows = entries.map((e) => {
      const id = match(e.name)?.id ?? ''
      return { ...emptyItem(), name: e.name, ingredient_id: id, percentage: e.pct, note: autoRole(fnsOf(id)) }
    })
    setS((prev) => balance({
      ...prev,
      phases: prev.phases.map((p, i) => {
        if (i !== pi) return p
        // Bỏ các dòng trống sẵn có rồi nối danh sách mới vào
        const kept = p.items.filter((it) => it.ingredient_id || it.name?.trim() || it.percentage)
        return { ...p, items: [...kept, ...rows] }
      }),
    }, noFill))
    setBulk((b) => { const { [key]: _drop, ...rest } = b; return rest })
  }
  // Dữ liệu so sánh nguyên liệu (điểm hợp da, giới hạn pháp lý) tải sau khi trang đã mở
  const [data, setData] = useState<DesignData | null>(null)
  const [dataFailed, setDataFailed] = useState(false)
  useEffect(() => {
    const ctl = new AbortController()
    fetch('/recipes/design-data', { signal: ctl.signal })
      .then((res) => (res.ok ? (res.json() as Promise<DesignData>) : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then(setData)
      .catch(() => { if (!ctl.signal.aborted) setDataFailed(true) })
    return () => ctl.abort()
  }, [])
  const [offers, setOffers] = useState(initialOffers)
  const addOffer = (o: Offer) => setOffers((prev) => withOffer(prev, o))
  const prices = useMemo(() => {
    const m = cheapestPerGram(offers)
    if (!m.has(WATER)) m.set(WATER, 0)
    return m
  }, [offers])
  const library = useMemo(
    () => new Map(ingredients.filter((i) => !i.custom).map((i): [string, DesignIng] => {
      const [skin, vegan, uses, allergens] = data?.extra[i.id] ?? [[], 1, 0, []]
      return [i.id, {
        id: i.id, name: i.names?.[0] ?? i.label, inci: i.inci ?? '', functions: i.functions ?? [], phase: i.phase_hint,
        min: i.typicalMin ?? null, max: i.typicalMax ?? null, vegan: vegan === 1, allergens, skin, uses, covers: data?.covers ? data.covers[i.id] ?? [] : undefined,
      }]
    })),
    [ingredients, data],
  )
  const libraryList = useMemo(() => [...library.values()], [library])
  /** Gợi ý khi gõ tên trong bảng thành phần: cả thư viện lẫn nguyên liệu tự nhập; ô thêm nhanh chỉ lấy chất của thư viện */
  const rowPicks = useMemo(
    () => (fullList ? pickOptions(ingredients.map((i) => ({ id: i.id, name_vi: i.names?.[0] ?? i.label, inci: i.inci ?? '', name_en: i.names?.[1] ?? null, typical_max: i.typicalMax ?? null, used: i.used }))) : []),
    [fullList, ingredients],
  )
  const picks = useMemo(() => rowPicks.filter((o) => library.has(o.ing.id)), [rowPicks, library])
  const limits = useMemo(() => indexLimits(data?.limits ?? []), [data])
  const kind: ProductKind = s.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on'
  const areas = useMemo(
    () => (data?.areas ?? []).filter((a) => s.target_regions.includes(a.code) && (isPro || OPEN_AREAS.includes(a.code))),
    [data, s.target_regions, isPro],
  )
  const lockedAreas = isPro ? [] : s.target_regions.filter((c) => !OPEN_AREAS.includes(c))
  const legalForm = productForm(s.category, kind, s.title_vi)
  const brief: Brief = { skin: s.skin_types, avoid: s.design.avoid, kind, areas, form: legalForm }
  const ownedSet = useMemo(() => new Set(owned), [owned])
  const usedSet = new Set(allItems.map((i) => i.ingredient_id))
  // Cộng dồn khi một chất nằm ở nhiều dòng, như khi máy chủ kiểm
  const sumOf = new Map<string, number>()
  for (const i of allItems) sumOf.set(i.ingredient_id, (sumOf.get(i.ingredient_id) ?? 0) + (parseFloat(i.percentage) || 0))
  const legalOf = (id: string) => {
    const ing = library.get(id)
    const hits = ing ? checkLegal(ing, sumOf.get(id) ?? 0, kind, areas, limits, legalForm) : []
    return { hits, state: legalState(hits), cap: legalMax(hits) }
  }
  const [target, setTarget] = useState<Target | null>(null)
  function compare(t: Target) {
    setTarget(t)
    setTimeout(() => document.getElementById('so-sanh')?.scrollIntoView({ block: 'nearest' }), 0)
  }
  const find = (t: Target, sort: SortBy) =>
    findCandidates({ fn: t.fn, ings: libraryList, brief, limits, prices, owned: ownedSet, used: usedSet, replace: t.row ?? null, phase: t.fn === 'thickener' && (s.contains_water || usedSet.has(WATER)) ? 'water' : null, sort })

  /** Thêm nguyên liệu vào đúng pha; pha chưa có thì tạo mới */
  function addIngredient(ing: DesignIng, pct: number, fn?: string, fill = ing.id === WATER) {
    const isWater = ing.id === WATER
    const row: EditorItem = { ...emptyItem(), ingredient_id: ing.id, name: ingById.get(ing.id)?.label ?? ing.name, percentage: fill ? '' : String(pct), is_qs: fill, note: autoRole(ing.functions, fn) }
    const want = PHASE_NAME[ing.phase ?? 'water'] ?? PHASE_NAME.water
    const group = (id: string) => PHASE_NAME[ingById.get(id)?.phase_hint ?? 'water'] ?? PHASE_NAME.water
    setS((prev) => {
      const filled = (p: EditorPhase) => p.items.filter((i) => i.ingredient_id || i.name?.trim() || i.percentage)
      // Pha hợp nhất: pha đang chứa nguyên liệu cùng nhóm, rồi tới pha còn trống
      let at = prev.phases.findIndex((p) => filled(p).some((i) => i.ingredient_id && group(i.ingredient_id) === want))
      if (at < 0) at = prev.phases.findIndex((p) => !filled(p).length)
      const phases = at < 0
        ? prev.phases.length < 10
          ? [...prev.phases, { ...emptyPhase(want), items: [row] }]
          : prev.phases.map((p, i) => (i === prev.phases.length - 1 ? { ...p, items: [...filled(p), row] } : p))
        : prev.phases.map((p, i) => (i === at ? { ...p, name_vi: !filled(p).length && /^(Pha [A-J])?$/.test(p.name_vi.trim()) ? want : p.name_vi, items: [...filled(p), row] } : p))
      return balance({ ...prev, phases, contains_water: prev.contains_water || isWater }, noFill)
    })
  }
  const pickCandidate = (c: Candidate, t: Target) => {
    if (t.row) {
      // Dòng có thể đã dời chỗ từ lúc mở bảng so sánh (thêm, xoá dòng khác) nên tìm lại theo nguyên liệu
      const { ing, pi: p0, ii: i0 } = t.row
      const same = (pi: number, ii: number) => s.phases[pi]?.items[ii]?.ingredient_id === ing.id
      const at = same(p0, i0) ? [p0, i0] : s.phases.flatMap((p, pi) => p.items.map((_, ii) => [pi, ii])).find(([pi, ii]) => same(pi, ii))
      if (!at) return setTarget(null)
      setIngredient(at[0], at[1], c.ing.id, { name: ingById.get(c.ing.id)?.label ?? c.ing.name, percentage: String(c.pct) }, t.fn)
      setTarget(null)
    } else addIngredient(c.ing, c.pct, t.fn)
  }
  /** Thêm thành dòng mới. Đang so để thay thì tỷ lệ của ứng viên là của dòng cũ, nên lấy lại tỷ lệ khởi đầu */
  const addCandidate = (c: Candidate, t: Target) => addIngredient(c.ing, t.row ? startPct(c.ing, c.cap) : c.pct, t.fn)
  function quickAdd(id: string) {
    const ing = library.get(id)
    if (!ing) return
    const cap = legalMax(checkLegal(ing, 0, kind, areas, limits, legalForm))
    addIngredient(ing, ing.max === 0 ? 0 : startPct(ing, cap))
  }
  const swap = (from: string, c: Candidate) =>
    setS((prev) => balance({
      ...prev,
      phases: prev.phases.map((p) => ({ ...p, items: p.items.map((i) => (i.ingredient_id === from ? { ...i, ingredient_id: c.ing.id, name: ingById.get(c.ing.id)?.label ?? c.ing.name, note: nextRole(i.note, fnsOf(from), c.ing.functions) } : i)) })),
    }, noFill))
  const dosed = [...sumOf].flatMap(([id, pct]) => { const ing = library.get(id); return ing ? [{ ing, pct }] : [] })
  const roles = missingRoles(dosed.map((d) => ({ ...d.ing, pct: d.pct })), s.contains_water, kind)
  // Công thức chỉ có dầu, bơ, sáp thì mời dầu nền thay cho nước
  const base = formulaBase(dosed.map((d) => d.ing), s.contains_water)
  function quickOil() {
    const oil = pickBaseOil(dosed, library, s.skin_types, s.design.avoid)
    if (!oil) return
    const mine = oil.used && allItems.filter((i) => i.ingredient_id === oil.ing.id).sort((a, b) => (parseFloat(b.percentage) || 0) - (parseFloat(a.percentage) || 0))[0]
    if (mine) setS((prev) => setQs(prev, mine.key, true, noFill))
    else addIngredient(oil.ing, 0, undefined, true)
  }
  function removeRow(pi: number, ii: number) {
    setS((prev) => {
      const gone = prev.phases[pi].items[ii]
      const phases = prev.phases.map((p, i) => (i === pi ? { ...p, items: p.items.length > 1 ? p.items.filter((_, j) => j !== ii) : [emptyItem()] } : p))
      // Bỏ nước mà không còn chất nào của pha nước thì công thức thành khan
      const wet = phases.some((p) => p.items.some((i) => i.ingredient_id === WATER || ingById.get(i.ingredient_id)?.phase_hint === 'water'))
      return { ...prev, phases, contains_water: gone.ingredient_id === WATER ? wet : prev.contains_water }
    })
  }
  const savings = step === COST_STEP && data && fullList ? findSavings({ ings: libraryList, brief, limits, prices, owned: ownedSet, used: usedSet, items: dosed }) : []
  const criteria = [
    s.skin_types.length ? s.skin_types.map((k) => label(SKIN, k)).join(', ') : 'mọi loại da',
    areas.length ? `quy định ${areas.map((a) => a.name).join(', ')}` : '',
    ...s.design.avoid.map((a) => AVOID[a].toLowerCase()),
  ].filter(Boolean).join(' · ')
  const costItems = allItems.filter((i) => i.ingredient_id).map((i) => ({ id: i.ingredient_id, name: (ingById.get(i.ingredient_id)?.names?.[0] ?? nameOf(i)).trim(), pct: parseFloat(i.percentage) || 0 }))

  // Cách làm gợi ý: chia pha và viết bước từ danh sách thành phần
  const [suggest, setSuggest] = useState<SuggestResult | null>(null)
  const flatItems = s.phases.flatMap((p) => p.items).filter((i) => i.ingredient_id || i.name?.trim())
  function makeSuggestion() {
    setSuggest(suggestProcess({
      items: flatItems.map((it) => {
        const o = ingById.get(it.ingredient_id)
        const pct = parseFloat(it.percentage)
        return { name: o && !o.custom ? (o.inci ?? o.label) : nameOf(it), label: nameOf(it).trim(), pct: Number.isFinite(pct) ? pct : null, phase: o?.phase_hint ?? null, functions: o?.functions ?? [], qs: it.is_qs }
      }),
      productType: s.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on',
      phMin: s.ph_min === '' ? null : Number(s.ph_min),
      phMax: s.ph_max === '' ? null : Number(s.ph_max),
    }))
  }
  function applySuggestion() {
    if (!suggest) return
    const hasWater = ['emulsion', 'aqueous', 'cleanser', 'two_phase'].includes(suggest.kind)
    setS((prev) => ({
      ...prev,
      phases: suggest.phases.map((p) => ({
        ...emptyPhase(p.name_vi),
        temp_min: p.temp_min == null ? '' : String(p.temp_min),
        temp_max: p.temp_max == null ? '' : String(p.temp_max),
        items: p.items.map((i) => flatItems[i]),
      })),
      steps: suggest.steps,
      contains_water: hasWater,
      ph_min: prev.ph_min === '' && suggest.ph ? String(suggest.ph[0]) : prev.ph_min,
      ph_max: prev.ph_max === '' && suggest.ph ? String(suggest.ph[1]) : prev.ph_max,
    }))
    setSuggest(null)
  }
  const unmatched = [...new Set(allItems.filter((i) => !i.ingredient_id || ingById.get(i.ingredient_id)?.custom).map((i) => nameOf(i).trim()))]

  const claimHits = useMemo(
    () =>
      checkClaims(
        s.label_claim_vi,
        claimRules,
        allItems.map((i) => {
          const o = ingById.get(i.ingredient_id)
          const pct = parseFloat(i.percentage)
          return {
            name: o?.inci ?? o?.label ?? i.name ?? '',
            aliases: o?.names ?? [],
            pct: isOpenQs(i, i.ingredient_id) || !Number.isFinite(pct) ? null : pct,
            functions: o?.functions ?? [],
            ingredientId: i.ingredient_id,
            typicalMin: o?.typicalMin ?? null,
          }
        }),
      ),
    [s.label_claim_vi, claimRules, allItems, ingById],
  )
  const hazards = useMemo(
    () =>
      checkHazards(
        allItems.map((i) => {
          const o = ingById.get(i.ingredient_id)
          const pct = parseFloat(i.percentage)
          return { name: o?.inci ?? o?.label ?? i.name ?? '', pct: isOpenQs(i, i.ingredient_id) || !Number.isFinite(pct) ? null : pct }
        }),
        s.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on',
        s.ph_min === '' ? null : Number(s.ph_min),
      ),
    [allItems, ingById, s.product_type, s.ph_min],
  )

  const failsWith = (list: { name: string; pct: number | null }[]) => checkHazards(list, kind, s.ph_min === '' ? null : Number(s.ph_min)).filter((h) => h.level === 'fail')
  const hazardRows = (without?: string) => allItems
    .filter((i) => !without || i.ingredient_id !== without)
    .map((i) => ({ name: ingById.get(i.ingredient_id)?.inci ?? i.name ?? '', pct: isOpenQs(i, i.ingredient_id) ? null : parseFloat(i.percentage) || null }))
  /** Cảnh báo phối hợp mới xuất hiện nếu đưa nguyên liệu này vào */
  function conflict(c: Pick<Candidate, 'ing' | 'pct'>, t?: Target) {
    const now = hazardRows(t?.row?.ing.id)
    const had = new Set(failsWith(now).map((h) => h.id))
    return failsWith([...now, { name: c.ing.inci, pct: c.pct }]).find((h) => !had.has(h.id))?.title ?? null
  }
  /** Gợi ý theo mẫu gần giống, chỉ tính khi đang ở bước Thành phần; null khi dữ liệu chưa tới */
  const pageSuggest = step === FORMULA_STEP && data && fullList
    ? suggestIngredients({
        samples: data.samples ?? [], title: s.title_vi, category: s.category, brief, base, items: dosed, library, limits, prices, owned: ownedSet, missing: roles,
        // Dòng tự bù nhường chỗ cho chất mới nên không tính là đã dùng
        room: 100 - total + (filler ? parseFloat(filler.percentage) || 0 : 0),
        clash: (ing, pct) => conflict({ ing, pct }) !== null,
      })
    : null

  const procPhases = useMemo(
    () =>
      s.phases.map((p, i) => ({
        code: phaseCode(i),
        name_vi: p.name_vi,
        temp_min: p.temp_min === '' ? null : Number(p.temp_min),
        temp_max: p.temp_max === '' ? null : Number(p.temp_max),
        items: p.items.filter((it) => ingById.has(it.ingredient_id)).map((it) => {
          const o = ingById.get(it.ingredient_id)!
          const name = o.label.replace(/\s*\([^)]*\)$/, '')
          return { pct: parseFloat(it.percentage) || 0, is_qs: it.is_qs, ing: { id: o.id, name, phase_hint: o.phase_hint, functions: o.functions ?? [] } }
        }),
      })),
    [s.phases, ingById],
  )
  const procIssues = useMemo(
    () => checkProcess({ phases: procPhases, steps: s.steps, equipment: s.equipment_ids, contains_water: s.contains_water }),
    [procPhases, s.steps, s.equipment_ids, s.contains_water],
  )
  const flow = useMemo(
    () =>
      buildFlow({
        phases: procPhases.map((p) => ({ ...p, items: p.items.map((x) => ({ percentage: x.pct, is_qs: x.is_qs, ingredient: { id: x.ing.id, name_vi: x.ing.name, functions: x.ing.functions } })) })),
        steps: s.steps.filter((x) => x.trim()).map((text_vi, i) => ({ step_no: i + 1, text_vi })),
        contains_water: s.contains_water,
        ph_min: s.ph_min === '' ? null : Number(s.ph_min),
        ph_max: s.ph_max === '' ? null : Number(s.ph_max),
        equipment: s.equipment_ids.map((id) => ({ id })),
      }),
    [procPhases, s.steps, s.contains_water, s.ph_min, s.ph_max, s.equipment_ids],
  )

  /** Đặt dòng “vừa đủ” = 100 trừ tổng các dòng khác, kể cả khi vừa gõ tay vào dòng đó */
  const fillRest = () => setS((prev) => balance(prev, noFill))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    save()
  }
  /** file: lưu công thức, lưu luôn hồ sơ rồi làm mới bản đồ */
  function save(file = false) {
    setError(null)
    // Ô chưa hợp lệ có thể nằm ở bước đang ẩn, nên tự kiểm và mở bước đó thay vì để trình duyệt chặn trong im lặng
    const bad = form.current?.querySelector<HTMLElement>('input:invalid, textarea:invalid, select:invalid')
    if (bad) return reveal(bad, true)
    startTransition(async () => {
      // Giá bán gợi ý lưu kèm để điền sẵn khi đăng bán bộ kit
      const kit = s.design.kit
      const price = kitCost(planPurchase(kitNeeds(costItems, kit), offers, kit.ship)[kit.buy], kit).price
      if (!slug) markSaving()
      const res = await saveRecipeAction(toPayload({ ...s, design: { ...s.design, kit_price: price } }), file)
      if (res?.error !== undefined) { setError(res.error); markSaving(false) }
      else if (res) { renewMap(slug ?? NEW_TRIP); router.push(res.to) }
    })
  }

  const totalOk = Math.abs(total - 100) < 0.001
  const failHazards = hazards.filter((h) => h.level === 'fail').length
  const stepCount = s.steps.filter((x) => x.trim()).length
  const useFilled = [s.benefits_vi, s.usage_vi, s.target_users_vi, s.label_claim_vi, s.contraindications_vi].filter((x) => x.trim()).length
  const badClaims = claimHits.filter((h) => h.level === 'error').length
  const legalBad = [...sumOf.keys()].filter((id) => legalOf(id).state === 'fail')
  const broken = dosed.filter((d) => breaksRule(d.ing, s.design.avoid))
  const needEquip = procIssues.flatMap((c) => c.addEquip ?? [])
  const procNotes = procIssues.filter((c) => !c.addEquip)
  const checks = editorChecks({
    items: allItems.length,
    noPct: allItems.filter((i) => !i.is_qs && i.percentage === '').length,
    total: round3(total),
    hasFiller: !!filler,
    hazards: failHazards,
    legal: legalBad.flatMap((id) => library.get(id)?.name ?? []),
    dosed,
    heat: procIssues.filter((c) => c.heat).map((c) => c.text),
    missing: roles,
    water: s.contains_water || usedSet.has(WATER),
    oil: dosed.some((d) => d.ing.phase === 'oil' || d.ing.phase === 'solid'),
    title: s.title_vi,
    steps: stepCount,
    regions: s.target_regions.length,
    hasPh: s.ph_min !== '' && s.ph_max !== '',
    badClaims,
    broken: broken.length,
  })
  const passed = checks.filter((c) => c.state === 'ok').length
  const [skipped, setSkipped] = useState<string[]>([])
  const changed = changedSteps(start, s)
  const journey = editorJourney({
    step,
    title: s.title_vi,
    skinTypes: s.skin_types.length,
    items: allItems.length,
    noPct: allItems.filter((i) => !i.is_qs && i.percentage === '').length,
    total: round3(total),
    filler: filler && (filler.ingredient_id === WATER ? 'nước cất' : shortName(filler).replace(/^./, (c) => c.toLowerCase())),
    dry: base === 'dry',
    hazards: failHazards,
    legal: legalBad.length,
    missing: roles,
    steps: stepCount,
    suggesting: !!suggest,
    needsPh: s.contains_water && (s.ph_min === '' || s.ph_max === ''),
    noEquip: needEquip.length,
    processIssues: procNotes.length,
    unpriced: costItems.filter((i) => !prices.has(i.id)).length,
    badClaims,
  }, skipped, slug && !changed.length ? slug : undefined, slug ? { ...progress, changed: changed.map((i) => STOPS[i].key) } : undefined)
  /**
   * Đưa người dùng tới đúng chỗ của việc cần làm, đặt con trỏ vào ô trống đầu tiên (mục chỉ có một ô thì vào ô đó dù đã có chữ) và làm nổi khung đó.
   * Phải làm ngay trong lượt bấm: iPhone chỉ mở bàn phím khi con trỏ được đặt trước lúc lượt bấm kết thúc.
   */
  function point(id: string) {
    flushSync(() => {})
    const el = document.getElementById(id)
    if (!el) return
    flushSync(() => reveal(el))
    const fields = [...el.querySelectorAll<HTMLInputElement>('input:not([type=checkbox]):not([type=radio]), textarea')].filter((f) => f.offsetParent)
    ;(fields.find((f) => !f.value) ?? (fields.length === 1 ? fields[0] : null))?.focus({ preventScroll: true })
    el.animate([{ boxShadow: '0 0 0 3px var(--accent)' }, { boxShadow: '0 0 0 3px transparent' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1600, easing: 'ease-in' })
  }
  function act(a: Act) {
    if (a.do === 'step') goTo(a.step)
    else if (a.do === 'show') {
      if (a.at === 'ed-buy') setStep(COST_STEP)
      point(a.at)
    } else if (a.do === 'compare') { setStep(FORMULA_STEP); compare({ fn: a.fn }) }
    else if (a.do === 'fillRest') fillRest()
    else if (a.do === 'suggest') { setStep(2); makeSuggestion(); point('ed-suggest') }
    else if (a.do === 'applySuggest') { applySuggestion(); point('ed-steps') }
    else if (a.do === 'addEquip') set('equipment_ids', [...new Set([...s.equipment_ids, ...needEquip])])
    else form.current?.requestSubmit()
  }
  const skip = (t: Task) => setSkipped((prev) => [...prev, t.text])
  return (
    <form ref={form} noValidate onSubmit={submit} className="editor editor-layout"
      // Enter trong ô nhập không lưu ngang giữa chừng
      onKeyDown={(e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault() }}>
      <EditorSteps steps={BAR_STEPS.map((title, i) => ({ title, done: i === STEPS.length - 1 ? passed === checks.length : journey.stops[i].done, optional: STOPS[i].optional }))} now={step} onGo={goTo} />
      <div className="editor-main">
      <div className={`editor-step${step === 0 ? '' : ' off'}`} data-step={0}>
        <BriefStep s={s} set={set} toggle={toggle} setDesign={setDesign} />
      </div>

      <div className={`editor-step${step === FORMULA_STEP ? '' : ' off'}`} data-step={FORMULA_STEP}>
        <fieldset id="ed-formula">
          <legend>Thành phần</legend>
          <p className="muted small wide">
            Chọn nguyên liệu, trang tự xếp vào đúng pha và gợi ý tỷ lệ. Dòng “vừa đủ” tự bù cho đủ 100%.
          </p>
          <div className="quick-add wide">
            <div className="quick-pick">
              <IngredientPick options={picks} skip={usedSet} value="" name="" placeholder="Gõ tên nguyên liệu hoặc INCI" label="Thêm nguyên liệu" onPick={(id) => { if (id) quickAdd(id) }}
                onOpen={() => { if (listFailed) loadList() }}
                status={fullList ? 'Không tìm thấy. Dùng nút Thêm nhiều nguyên liệu bên dưới để tự nhập tên.' : listFailed ? 'Chưa tải được danh sách. Bấm ra ngoài rồi bấm lại để thử lại.' : 'Đang tải danh sách…'} />
              <button type="button" className="btn secondary small" onClick={() => compare({ fn: roles[0]?.fn ?? 'humectant' })}><Icon name="compare_arrows" /> Chọn theo chức năng</button>
            </div>
            {!usedSet.has(WATER) && base !== 'dry' && <button type="button" className="chip" onClick={() => quickAdd(WATER)}><Icon name="add" /> Nước cất (vừa đủ)</button>}
            {!filler && base !== 'water' && fullList && <button type="button" className="chip" title="Dầu nền tự bù phần trăm còn thiếu cho đủ 100%" onClick={quickOil}><Icon name="add" /> Dầu nền (vừa đủ)</button>}
            {roles.map((x) => (
              <button key={x.fn} type="button" className="chip" title={x.why} onClick={() => compare({ fn: x.fn })}><Icon name="add" /> {fnLabel(x.fn)}: {x.why}</button>
            ))}
          </div>
          {!dataFailed && !listFailed && <PageSuggest data={pageSuggest} criteria={criteria} onAdd={addIngredient} />}
          {target && (
            <ComparePanel key={target.row ? `r${target.row.ing.id}` : 'moi'} target={target} onTarget={setTarget} find={find} conflict={conflict} ready={!!data && !!fullList} failed={dataFailed || listFailed}
              onPick={pickCandidate} onAdd={addCandidate} onClose={() => setTarget(null)} criteria={`Theo yêu cầu: ${criteria}`} />
          )}
          {lockedAreas.length > 0 && <p className="muted small wide m-0">Kiểm giới hạn của {lockedAreas.map(regionName).join(', ')} khi soạn dành cho gói Pro.</p>}
          {s.phases.map((p, pi) => (
            <div key={p.key} className="phase wide">
              <div className="phase-head">
                <span className={`phase-badge p-${phaseCode(pi).toLowerCase()}`}>{phaseCode(pi)}</span>
                <input placeholder="Tên pha, vd. Pha nước" value={p.name_vi} onChange={(e) => setPhase(pi, { name_vi: e.target.value })} className="grow-input" />
                <input type="number" placeholder="Từ °C" value={p.temp_min} onChange={(e) => setPhase(pi, { temp_min: e.target.value })} className="input-xs" />
                <input type="number" placeholder="Đến °C" value={p.temp_max} onChange={(e) => setPhase(pi, { temp_max: e.target.value })} className="input-xs" />
                {s.phases.length > 1 && (
                  <button type="button" className="btn secondary small" onClick={() => set('phases', s.phases.filter((_, i) => i !== pi))}>Xoá pha</button>
                )}
              </div>
              <div className="table-wrap phase-table">
              <table>
                <thead><tr><th>Nguyên liệu</th><th className="num">Tỷ lệ (%)</th><th><span className="qs-hint" tabIndex={0} aria-describedby={`qs-${p.key}`}>Vừa đủ<span role="tooltip" id={`qs-${p.key}`} className="qs-tip">{QS_HINT}</span></span></th><th>Tuỳ chọn</th><th>Vai trò / ghi chú</th><th /></tr></thead>
                <tbody>
                  {p.items.map((it, ii) => {
                    const ing = ingById.get(it.ingredient_id)
                    const typed = nameOf(it).trim()
                    const lib = library.get(it.ingredient_id)
                    const rule = lib?.max === 0 ? 'Chất bị cấm hoặc không nên dùng' : lib ? breaksRule(lib, s.design.avoid) : null
                    return (
                      <tr key={it.key}>
                        <td>
                          {ing && naming !== it.key ? (
                            <button type="button" className="ing-name" onClick={() => setNaming(it.key)} aria-label={`Đổi nguyên liệu ${ing.label}`}>
                              <strong>{ing.names?.[0] ?? ing.label}</strong>
                              {ing.inci && ing.inci !== ing.names?.[0] && <span>{ing.inci}</span>}
                            </button>
                          ) : (
                            <IngredientName options={rowPicks} skip={usedSet} start={naming === it.key} value={nameOf(it)} onType={(text) => typeName(pi, ii, text)}
                              onPick={(id, name) => setIngredient(pi, ii, id, { name: ingById.get(id)?.label ?? name })}
                              onOpen={() => { if (listFailed) loadList() }}
                              onFocus={() => setNaming(it.key)}
                              onDone={() => { setNaming(null); if (ing && it.name !== ing.label) setItem(pi, ii, { name: ing.label }) }}
                              status={fullList ? 'Không có trong thư viện. Giữ tên này để dùng làm nguyên liệu tự nhập.' : listFailed ? 'Chưa tải được danh sách. Bấm ra ngoài rồi bấm lại để thử lại.' : 'Đang tải danh sách…'}
                              className="ing-input" maxLength={120} />
                          )}
                          {(lib || ing?.typical) && (
                            <div className="row-tools">
                              {ing?.typical && <span className="mini-fact" title={`Thường dùng ${ing.typical}`}><Icon name="tune" label="Thường dùng" /> {ing.typical}</span>}
                              {lib && <LegalChip {...legalOf(lib.id)} compact />}
                              {rule && <span className="verdict warn">{rule}</span>}
                              {lib && <ViewIngredient id={lib.id} name={lib.name} />}
                              {lib && lib.id !== WATER && lib.functions.length > 0 && (
                                <button type="button" className="mini-act" title="So sánh, thay thế" aria-label={`So sánh, thay thế ${lib.name}`} onClick={() => compare({ fn: lib.functions[0], row: { pi, ii, ing: lib, pct: parseFloat(it.percentage) || 0, skin: skinFit(lib, s.skin_types), price: prices.get(lib.id) ?? null } })}><Icon name="compare_arrows" /></button>
                              )}
                            </div>
                          )}
                          {typed && (!ing || ing.custom) && (
                            <div className="small warn-text">{typed.length < 2 ? 'Tên quá ngắn' : !fullList && !ing ? (listFailed ? 'Chưa tải được thư viện; tên này sẽ được khớp khi lưu' : 'Đang tải thư viện để khớp tên…') : 'Chưa khớp thư viện: chọn trong gợi ý, hoặc giữ tên này làm nguyên liệu tự nhập'}</div>
                          )}
                        </td>
                        <td className="num">
                          <input className="pct-input" type="number" min={0} max={100} step="any" value={it.percentage} onChange={(e) => setItem(pi, ii, { percentage: e.target.value })} aria-label="Tỷ lệ phần trăm" />
                        </td>
                        <td><input type="checkbox" checked={it.is_qs} aria-label="Vừa đủ" title={noFill(it.ingredient_id) ? 'Thêm từng chút tới khi đạt pH' : QS_HINT} onChange={(e) => { const on = e.target.checked; setS((prev) => setQs(prev, it.key, on, noFill)) }} /></td>
                        <td><input type="checkbox" checked={it.is_optional} aria-label="Tuỳ chọn" onChange={(e) => setItem(pi, ii, { is_optional: e.target.checked })} /></td>
                        <td><input value={it.note} onChange={(e) => setItem(pi, ii, { note: e.target.value })} className="w-full" placeholder="Vai trò, ghi chú" aria-label="Vai trò, ghi chú" title={it.note || undefined} /></td>
                        <td>
                          <button type="button" className="icon-btn" aria-label="Xoá dòng"
                            onClick={() => removeRow(pi, ii)}><Icon name="delete" /></button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              </div>
              <div className="add-rows">
                <button type="button" className="add-row" onClick={() => setPhase(pi, { items: [...p.items, emptyItem()] })}>
                  <Icon name="add_circle" /> Thêm nguyên liệu vào pha {phaseCode(pi)}
                </button>
                {bulk[p.key] === undefined && (
                  <button type="button" className="add-row" onClick={() => setBulk((b) => ({ ...b, [p.key]: '' }))}>
                    <Icon name="playlist_add" /> Thêm nhiều nguyên liệu
                  </button>
                )}
              </div>
              {bulk[p.key] !== undefined && (
                <div className="bulk-add">
                  <IngredientNamesBox options={ingredients} withPct rows={5} id={`bulk-${p.key}`}
                    label="Gõ hoặc dán nhiều tên nguyên liệu, mỗi dòng một tên (hoặc cách nhau bằng dấu phẩy, chấm phẩy). Có thể ghi tỷ lệ sau tên: “Glycerin 3%”, “Dầu jojoba: 10”."
                    value={bulk[p.key]} onChange={(v) => setBulk((b) => ({ ...b, [p.key]: v }))}
                    placeholder={'Glycerin 3%\nDầu jojoba: 10\nNiacinamide, Panthenol, Xanthan Gum'} />
                  <div className="row">
                    <button type="button" className="btn small" onClick={() => addMany(pi)} disabled={!splitNames(bulk[p.key]).length}>Thêm vào pha {phaseCode(pi)}</button>
                    <button type="button" className="btn secondary small" onClick={() => setBulk((b) => { const { [p.key]: _drop, ...rest } = b; return rest })}>Thôi</button>
                  </div>
                </div>
              )}
            </div>
          ))}
          <div className="row wide">
            {s.phases.length < 10 && (
              <button type="button" className="btn secondary small" onClick={() => set('phases', [...s.phases, emptyPhase(`Pha ${phaseCode(s.phases.length)}`)])}><Icon name="add_circle" /> Thêm pha</button>
            )}
            <span className={`total-pill ml-0${totalOk ? '' : ' off'}`}>Tổng: <span className="mono">{Math.round(total * 1000) / 1000}%</span></span>
            {filler && !totalOk && total - (parseFloat(filler.percentage) || 0) <= 100 && <button type="button" className="btn small" onClick={fillRest}>{filler.ingredient_id === WATER ? 'Tính nước vừa đủ' : `Tính ${shortName(filler)} vừa đủ`}</button>}
          </div>
          {hazards.length > 0 && (
            <div className="mt-s" id="ed-hazards">
              <strong className="small">Chất cấm và phối hợp cần xem lại</strong>
              <Hazards hazards={hazards} />
              {hazards.some((h) => h.level === 'fail') && (
                <details className="small"><summary>Xem quy tắc chất cấm và giới hạn cộng dồn</summary><HazardRules heading="h3" /></details>
              )}
            </div>
          )}
        </fieldset>
      </div>

      <div className={`editor-step${step === 2 ? '' : ' off'}`} data-step={2}>
        <fieldset id="ed-steps">
          <legend>Cách làm</legend>
          <div className="suggest-bar wide">
            <p className="small muted m-0">
              Chỉ cần nhập thành phần: bấm <strong>Cách làm gợi ý</strong> để OpenCosmetic chia pha, đặt nhiệt độ và viết các bước, gồm cả bước
              đo và chỉnh pH với sản phẩm có nước. Đọc lại và sửa theo nguyên liệu thật của bạn.
            </p>
            <button type="button" className="btn secondary small" onClick={makeSuggestion} disabled={flatItems.length === 0}>
              <Icon name="auto_awesome" /> Cách làm gợi ý
            </button>
          </div>
          {suggest && (
            <div className="card suggest-preview wide" id="ed-suggest">
              <SuggestedProcess result={suggest} names={flatItems.map((it) => nameOf(it).trim())} pcts={flatItems.map((it) => it.percentage)} />
              <p className="small muted">
                Dùng gợi ý sẽ chia lại thành phần thành {suggest.phases.length} pha như trên ({KIND_VI[suggest.kind].toLowerCase()}), thay các bước hiện có
                {s.ph_min === '' && suggest.ph ? ' và điền khoảng pH mục tiêu' : ''}.
              </p>
              <div className="row">
                <button type="button" className="btn small" onClick={applySuggestion}>Dùng cách làm này</button>
                <button type="button" className="btn secondary small" onClick={() => setSuggest(null)}>Đóng</button>
              </div>
            </div>
          )}
          {s.steps.map((st, i) => (
            <div key={i} className="step-row wide">
              <span className="step-no mono">{i + 1}</span>
              <textarea value={st} onChange={(e) => set('steps', s.steps.map((x, j) => (j === i ? e.target.value : x)))} className="step-input" />
              <button type="button" className="icon-btn" disabled={i === 0} title="Đưa bước này lên trên" aria-label={`Đưa bước ${i + 1} lên trên`}
                onClick={() => { const a = [...s.steps]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set('steps', a) }}><Icon name="arrow_upward" /></button>
              <button type="button" className="icon-btn" title="Xoá bước này" aria-label={`Xoá bước ${i + 1}`} onClick={() => set('steps', s.steps.length > 1 ? s.steps.filter((_, j) => j !== i) : [''])}><Icon name="close" /></button>
            </div>
          ))}
          <button type="button" className="add-row wide" onClick={() => set('steps', [...s.steps, ''])}><Icon name="add_circle" /> Thêm bước</button>
          {stepCount > 0 && procIssues.length > 0 && (
            <div className="wide proc-issues" id="ed-proc">
              <strong className="small">Lưu ý về quy trình</strong>
              <ul className="live-checks">
                {procNotes.map((c) => <li key={c.text} className={c.level === 'warn' ? 'warn' : 'info'}><Icon name="warning" /> <span>{c.text}</span></li>)}
                {needEquip.length > 0 && (
                  <li className="info"><Icon name="handyman" /> <span>
                    Các bước cần dụng cụ chưa có trong danh sách: {needEquip.map((id) => (equipment.find((e) => e.id === id)?.label ?? id)).join(', ')}.{' '}
                    <button type="button" className="link-btn" onClick={() => act({ do: 'addEquip' })}>Thêm tất cả</button>
                  </span></li>
                )}
              </ul>
            </div>
          )}
          {allItems.length > 0 && (
            <details className="wide process-preview">
              <summary>Xem trước sơ đồ thứ tự chế tạo</summary>
              <ProcessMap flow={flow} />
            </details>
          )}
        </fieldset>
        <label className="check water-check">
          <input type="checkbox" checked={s.contains_water} onChange={(e) => set('contains_water', e.target.checked)} />
          Sản phẩm chứa nước (cần chất bảo quản phổ rộng và pH mục tiêu)
        </label>
        {(s.contains_water || s.ph_min !== '' || s.ph_max !== '') && (
          <fieldset id="ed-ph">
            <legend>pH mục tiêu</legend>
            <label>pH tối thiểu<input type="number" min={0} max={14} step="0.1" value={s.ph_min} onChange={(e) => set('ph_min', e.target.value)} /></label>
            <label>pH tối đa<input type="number" min={0} max={14} step="0.1" value={s.ph_max} onChange={(e) => set('ph_max', e.target.value)} /></label>
          </fieldset>
        )}
        <details className="card editor-more" id="ed-equip">
          <summary>Dụng cụ <span className="muted small">{s.equipment_ids.length ? `đã chọn ${s.equipment_ids.length}` : 'chưa chọn'}</span></summary>
          <fieldset>
            <div className="checks wide">
              {equipment.map((e) => (
                <label key={e.id} className="check"><input type="checkbox" checked={s.equipment_ids.includes(e.id)} onChange={() => toggle('equipment_ids', e.id)} />{e.label}</label>
              ))}
            </div>
          </fieldset>
        </details>
      </div>

      <div className={`editor-step${step === COST_STEP ? '' : ' off'}`} data-step={COST_STEP} id="ed-cost">
        {step === COST_STEP && (
          <CostStep items={costItems} unmatched={allItems.length - costItems.length} offers={offers} onOffer={addOffer} target={s.design.target_100g}
            kit={s.design.kit} setKit={setKit} savings={savings} onSwap={(x) => swap(x.from.id, x.to)} />
        )}
      </div>

      <div className={`editor-step${step === 4 ? '' : ' off'}`} data-step={4}>
        <fieldset id="ed-about">
          <legend>Giới thiệu</legend>
          <label className="wide">Mô tả<textarea value={s.description_vi} onChange={(e) => set('description_vi', e.target.value)} /></label>
          <label>Độ khó
            <select value={s.difficulty} onChange={(e) => set('difficulty', e.target.value)}>
              {Object.entries(DIFFICULTY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Thời gian làm (phút)<input type="number" min={0} value={s.active_time_min} onChange={(e) => set('active_time_min', e.target.value)} /></label>
          <label>Hạn dùng ước tính (tháng)<input type="number" min={0} value={s.estimated_shelf_life_months} onChange={(e) => set('estimated_shelf_life_months', e.target.value)} /></label>
        </fieldset>
        {s.id && (
          <fieldset id="ed-change">
            <legend>Ghi chú thay đổi</legend>
            <p className="muted small wide">
              Phiên bản này khác bản trước ở đâu, vì sao đổi (ví dụ: giảm glycerin 5% xuống 3% vì người dùng phản hồi dính tay).
              Ghi chú hiện trong lịch sử phiên bản để người làm theo biết nên chọn bản nào.
            </p>
            <label className="wide">Đổi gì và vì sao
              <textarea maxLength={2000} value={s.change_note} onChange={(e) => set('change_note', e.target.value)}
                placeholder="Đổi gì, vì sao, kết quả thử mẻ" />
            </label>
          </fieldset>
        )}
        <p className="muted small">Các phần dưới đây không bắt buộc. Mở phần nào bạn muốn điền thêm.</p>
        <details className="card editor-more" id="ed-use">
          <summary>Công dụng và đối tượng sử dụng <span className="muted small">{`đã điền ${useFilled}/5`}</span></summary>
          <fieldset>
            <p className="muted small wide">
              Không bắt buộc với công thức mở, nhưng giúp người đọc chọn đúng công thức. Công thức Pro phải điền đủ phần này.
            </p>
            <label className="wide">Công dụng
              <textarea maxLength={3000} value={s.benefits_vi} onChange={(e) => set('benefits_vi', e.target.value)}
                placeholder="Sản phẩm giúp gì cho da / tóc, hiệu quả mong đợi sau bao lâu" />
            </label>
            <label className="wide">Cách dùng
              <textarea maxLength={2000} value={s.usage_vi} onChange={(e) => set('usage_vi', e.target.value)}
                placeholder="Lượng dùng mỗi lần, số lần mỗi ngày, sáng hay tối, dùng ở bước nào" />
            </label>
            <label className="wide">Đối tượng sử dụng
              <textarea maxLength={2000} value={s.target_users_vi} onChange={(e) => set('target_users_vi', e.target.value)}
                placeholder="Ai nên dùng: loại da, độ tuổi, tình trạng da, môi trường sống" />
            </label>
            <label className="wide">Lời quảng cáo trên nhãn
              <textarea maxLength={MAX_CLAIM} value={s.label_claim_vi} onChange={(e) => set('label_claim_vi', e.target.value)}
                placeholder="Câu ngắn in trên nhãn chai, ví dụ: Dưỡng ẩm nhẹ, giúp da mềm mịn" />
            </label>
            {claimHits.length > 0 && (
              <ul className="analyze-checks wide claim-hits">
                {claimHits.map((h, i) => (
                  <li key={i} className="small">
                    <span className={`verdict ${h.level === 'error' ? 'fail' : h.level === 'warn' ? 'warn' : 'pass'}`}>
                      {h.level === 'error' ? 'Không được dùng' : h.level === 'warn' ? 'Cần xem lại' : 'Có cơ sở'}
                    </span>{' '}
                    <span><strong>“{h.phrase}”</strong>: {h.text}{h.fix && <span className="muted"> Gợi ý: {h.fix}</span>}</span>
                  </li>
                ))}
              </ul>
            )}
            <label className="wide">Không dùng cho / thận trọng
              <textarea maxLength={2000} value={s.contraindications_vi} onChange={(e) => set('contraindications_vi', e.target.value)}
                placeholder="Ai không nên dùng (dị ứng, mang thai, da tổn thương…) và cách thử phản ứng" />
            </label>
          </fieldset>
        </details>
        <details className="card editor-more" id="ed-tags">
          <summary>Nhãn phân loại <span className="muted small">{`đã chọn ${s.tag_ids.filter((t) => !AUTO_TAGS.includes(t)).length}`}</span></summary>
          <fieldset>
            <div className="checks wide">
              {tags.filter((t) => !AUTO_TAGS.includes(t.id)).map((t) => (
                <label key={t.id} className="check"><input type="checkbox" checked={s.tag_ids.includes(t.id)} onChange={() => toggle('tag_ids', t.id)} />{t.label}</label>
              ))}
            </div>
            <p className="muted small wide">Các tag thuần chay, không hạt cây, không hương liệu được gắn tự động. Nhãn INCI cũng được tự sinh khi lưu.</p>
          </fieldset>
        </details>
        <details className="card editor-more" id="ed-other">
          <summary>Tên tiếng Anh, chi phí, bảo quản</summary>
          <fieldset>
            <label>Tên tiếng Anh<input value={s.title_en} onChange={(e) => set('title_en', e.target.value)} /></label>
            <label>Chi phí
              <select value={s.cost_tier} onChange={(e) => set('cost_tier', e.target.value)}>
                <option value="">Không rõ</option>
                {Object.entries(COST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Bảo quản<input value={s.storage_vi} onChange={(e) => set('storage_vi', e.target.value)} placeholder="vd. Nơi khô mát, tránh nắng" /></label>
          </fieldset>
        </details>
      </div>

      {step < STEPS.length - 1 && (
        <details className="card ed-mini">
          <summary>Đạt kiểm tra <strong className="mono">{passed}/{checks.length}</strong></summary>
          <EditorChecks list={checks} onAct={act} />
        </details>
      )}

      <div className="editor-nav no-print">
        {step > 0 && <IconButton onClick={() => goTo(step - 1)} icon="arrow_back" label={`Quay lại: ${STEPS[step - 1]}`} />}
        {step < STEPS.length - 1 && (
          <>
            <button type="submit" className="btn secondary editor-save hold-m" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu nháp'}</button>
            <button type="button" className="btn" onClick={() => goTo(step + 1)}>Tiếp tục: {STEPS[step + 1]} <Icon name="arrow_forward" /></button>
          </>
        )}
      </div>
      {error && <p className="error small editor-save" role="alert">{error}</p>}
      </div>

      <aside className={`editor-side${step === STEPS.length - 1 ? '' : ' not-last'}`}>
        <div className="panel">
          <div className="panel-head">
            <span className="spark"><Icon name="science" /></span>
            <div>
              <h2>Tóm tắt</h2>
              <p className="small muted">{allItems.length} nguyên liệu trong {s.phases.length} pha{s.ph_min !== '' && s.ph_max !== '' ? <> · pH <span className="mono">{s.ph_min}–{s.ph_max}</span></> : null}</p>
            </div>
          </div>
          {error && <p className="error small">{error}</p>}
          <button className={`btn${step < STEPS.length - 1 ? ' secondary' : ''} block`} type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu nháp'}</button>
          <p className="small jsum"><span>Đạt kiểm tra</span><strong className="mono">{passed}/{checks.length}</strong></p>
          <EditorChecks list={checks} onAct={act} />
          {unmatched.length > 0 && <p className="small warn-text">{unmatched.length} nguyên liệu tự nhập chưa có trong thư viện.</p>}
          {procIssues.length > 0 && step === STEPS.length - 1 && (
            <p className="small"><button type="button" className="link-btn" onClick={() => point('ed-proc')}>{procIssues.length} lưu ý về quy trình</button></p>
          )}
          {slug && <MadeLink className="btn secondary block mt-s" href={`/recipes/${slug}/dat-lam`}>Đặt làm bản đã lưu</MadeLink>}
        </div>
      </aside>
      <OwnMap slug={slug} draft={slug ? undefined : { title: s.title_vi.trim(), stops: journey.stops.map(({ key, done, now }) => ({ key, done, now })) }} />
      <JourneyBar journey={journey} slug={slug} trip={slug ?? NEW_TRIP} name={s.title_vi.trim() || 'Công thức mới'} step={step} onAct={act} onGo={goTo} onSkip={skip} onFile={slug && !changed.length ? undefined : () => save(true)} filing={pending} />
    </form>
  )
}
