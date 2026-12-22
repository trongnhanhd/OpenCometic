'use client'

import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { saveRecipeAction } from '@/app/recipes/editor-actions'
import { CATEGORY, COST, DIFFICULTY, PRODUCT_TYPE, SKIN } from '@/lib/labels'
import { REGIONS } from '@/lib/legal'
import { checkHazards } from '@/lib/hazards'
import Hazards from './Hazards'
import Icon from './Icon'
import HazardRules from './HazardRules'
import { ProcessMap } from './make/Process'
import { buildFlow } from '@/lib/process'
import { checkProcess } from '@/lib/process-check'
import { checkClaims, MAX_CLAIM, type ClaimRule } from '@/lib/claims'
import { MAX_NAMES, makeMatcher, splitNames } from '@/lib/ingredient-names'
import { KIND_VI, suggestProcess, type SuggestResult } from '@/lib/suggest-process'
import IngredientNamesBox from './IngredientNamesBox'
import SuggestedProcess from './SuggestedProcess'
import {
  AUTO_TAGS, emptyItem, emptyPhase, phaseCode, toPayload,
  type EditorItem, type EditorPhase, type EditorState, type Option,
} from '@/lib/editor'

type Props = {
  initial: EditorState
  ingredients: (Option & { phase_hint: string | null; functions?: string[]; typical?: string; inci?: string; names?: string[]; typicalMin?: number | null; custom?: boolean })[]
  equipment: Option[]
  tags: Option[]
  claimRules?: ClaimRule[]
}

const STEPS = ['Thành phần', 'Cách làm', 'Kiểm tra và lưu']

export default function RecipeEditor({ initial, ingredients, equipment, tags, claimRules = [] }: Props) {
  const [s, setS] = useState<EditorState>(initial)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [step, setStep] = useState(0)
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
    setS((prev) => ({
      ...prev,
      phases: prev.phases.map((p, i) =>
        i === pi ? { ...p, items: p.items.map((it, j) => (j === ii ? { ...it, ...patch } : it)) } : p,
      ),
    }))
  const toggle = (k: 'skin_types' | 'tag_ids' | 'equipment_ids' | 'target_regions', id: string) =>
    setS((prev) => ({ ...prev, [k]: prev[k].includes(id) ? prev[k].filter((x) => x !== id) : [...prev[k], id] }))

  // Dòng có tên gõ tay chưa khớp thư viện vẫn tính vào tổng tỷ lệ
  const allItems = s.phases.flatMap((p) => p.items).filter((i) => i.ingredient_id || i.name?.trim())
  const total = useMemo(() => allItems.reduce((sum, i) => sum + (parseFloat(i.percentage) || 0), 0), [allItems])
  const qsCount = allItems.filter((i) => i.is_qs && i.ingredient_id === 'ing_aqua').length
  const ingById = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients])
  const match = useMemo(() => makeMatcher(ingredients), [ingredients])
  const nameOf = (it: EditorItem) => it.name ?? ingById.get(it.ingredient_id)?.label ?? ''
  const typeName = (pi: number, ii: number, text: string) => setItem(pi, ii, { name: text, ingredient_id: match(text)?.id ?? '' })
  const [bulk, setBulk] = useState<Record<string, string>>({})
  function addMany(pi: number) {
    const key = s.phases[pi].key
    const entries = splitNames(bulk[key] ?? '').slice(0, MAX_NAMES)
    if (!entries.length) return
    const rows = entries.map((e) => ({ ...emptyItem(), name: e.name, ingredient_id: match(e.name)?.id ?? '', percentage: e.pct }))
    setS((prev) => ({
      ...prev,
      phases: prev.phases.map((p, i) => {
        if (i !== pi) return p
        // Bỏ các dòng trống sẵn có rồi nối danh sách mới vào
        const kept = p.items.filter((it) => it.ingredient_id || it.name?.trim() || it.percentage)
        return { ...p, items: [...kept, ...rows] }
      }),
    }))
    setBulk((b) => { const { [key]: _drop, ...rest } = b; return rest })
  }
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
            pct: i.is_qs || !Number.isFinite(pct) ? null : pct,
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
          return { name: o?.inci ?? o?.label ?? i.name ?? '', pct: i.is_qs || !Number.isFinite(pct) ? null : pct }
        }),
        s.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on',
        s.ph_min === '' ? null : Number(s.ph_min),
      ),
    [allItems, ingById, s.product_type, s.ph_min],
  )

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

  function fillQs() {
    // Đặt nước “vừa đủ” = 100 − tổng các nguyên liệu khác
    const others = allItems.filter((i) => !(i.is_qs && i.ingredient_id === 'ing_aqua')).reduce((sum, i) => sum + (parseFloat(i.percentage) || 0), 0)
    const rest = Math.round((100 - others) * 1000) / 1000
    setS((prev) => ({
      ...prev,
      phases: prev.phases.map((p) => ({
        ...p,
        items: p.items.map((it) => (it.is_qs && it.ingredient_id === 'ing_aqua' ? { ...it, percentage: String(rest) } : it)),
      })),
    }))
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    // Ô chưa hợp lệ có thể nằm ở bước đang ẩn, nên tự kiểm và mở bước đó thay vì để trình duyệt chặn trong im lặng
    const bad = form.current?.querySelector<HTMLElement>('input:invalid, textarea:invalid, select:invalid')
    if (bad) return reveal(bad, true)
    startTransition(async () => {
      const res = await saveRecipeAction(toPayload(s))
      if (res?.error) setError(res.error)
    })
  }

  const totalOk = Math.abs(total - 100) < 0.001
  const hasPreservative = allItems.some((i) => /phenoxyethanol|benzoate|sorbate|euxyl|geogard|leucidal|optiphen|cosgard|sharomix/i.test(`${ingById.get(i.ingredient_id)?.inci ?? ''} ${ingById.get(i.ingredient_id)?.label ?? ''}`))
  const failHazards = hazards.filter((h) => h.level === 'fail').length
  const stepCount = s.steps.filter((x) => x.trim()).length
  const useFilled = [s.benefits_vi, s.usage_vi, s.target_users_vi, s.label_claim_vi, s.contraindications_vi].filter((x) => x.trim()).length
  const badClaims = claimHits.filter((h) => h.level === 'error').length
  const checks: { ok: boolean; warn?: boolean; text: string; at: string }[] = [
    { ok: s.title_vi.trim().length >= 3, text: s.title_vi.trim().length >= 3 ? 'Có tên công thức' : 'Chưa có tên công thức', at: 'ed-info' },
    { ok: totalOk, text: totalOk ? 'Tổng tỷ lệ đúng 100%' : `Tổng tỷ lệ đang là ${Math.round(total * 1000) / 1000}%`, at: 'ed-formula' },
    ...(s.contains_water
      ? [
          { ok: hasPreservative, warn: !hasPreservative, text: hasPreservative ? 'Có chất bảo quản' : 'Chưa thấy chất bảo quản phổ rộng', at: 'ed-formula' },
          { ok: s.ph_min !== '' && s.ph_max !== '', text: s.ph_min !== '' && s.ph_max !== '' ? 'Có khoảng pH mục tiêu' : 'Chưa có khoảng pH mục tiêu', at: 'ed-ph' },
        ]
      : []),
    { ok: failHazards === 0, text: failHazards ? `${failHazards} chất cấm hoặc vượt giới hạn` : 'Không có chất cấm', at: 'ed-formula' },
    { ok: stepCount > 0, text: stepCount ? `${stepCount} bước làm` : 'Chưa có bước làm', at: 'ed-steps' },
    ...(badClaims ? [{ ok: false, text: `${badClaims} lời quảng cáo không được dùng`, at: 'ed-use' }] : []),
  ]
  const passed = checks.filter((c) => c.ok).length

  return (
    <form ref={form} noValidate onSubmit={submit} className="editor editor-layout"
      // Enter trong ô nhập không lưu ngang giữa chừng
      onKeyDown={(e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault() }}>
      <div className="editor-main">
      <ol className="editor-steps no-print" aria-label="Các bước đăng công thức">
        {STEPS.map((t, i) => (
          <li key={t}>
            <button type="button" className={step === i ? 'active' : undefined} aria-current={step === i ? 'step' : undefined} onClick={() => goTo(i)}>{i + 1}. {t}</button>
          </li>
        ))}
      </ol>

      <div className={`editor-step${step === 0 ? '' : ' off'}`} data-step={0}>
        <fieldset id="ed-info">
          <legend>Sản phẩm</legend>
          <label className="wide">Tên công thức *<input required minLength={3} value={s.title_vi} onChange={(e) => set('title_vi', e.target.value)} /></label>
          <label>Nhóm
            <select value={s.category} onChange={(e) => set('category', e.target.value)}>
              {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Loại sản phẩm
            <select value={s.product_type} onChange={(e) => set('product_type', e.target.value)}>
              {Object.entries(PRODUCT_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Mẻ mặc định (g)<input type="number" min={1} step="any" value={s.default_batch_g} onChange={(e) => set('default_batch_g', e.target.value)} /></label>
          <label className="check wide">
            <input type="checkbox" checked={s.contains_water} onChange={(e) => set('contains_water', e.target.checked)} />
            Chứa nước (bắt buộc có chất bảo quản phổ rộng và pH mục tiêu)
          </label>
        </fieldset>
        <fieldset id="ed-formula">
          <legend>Thành phần</legend>
          <p className="muted small wide">
            Ghi theo phần trăm khối lượng. Với nước, đánh dấu “vừa đủ” để bù phần còn lại. Tên chưa có trong thư viện vẫn lưu được.
          </p>
          <datalist id="ing-options">
            {ingredients.map((o) => <option key={o.id} value={o.label} />)}
          </datalist>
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
                <thead><tr><th>Nguyên liệu</th><th className="num">Tỷ lệ (%)</th><th>Vừa đủ</th><th>Tùy chọn</th><th>Vai trò / ghi chú</th><th /></tr></thead>
                <tbody>
                  {p.items.map((it, ii) => {
                    const ing = ingById.get(it.ingredient_id)
                    const typed = nameOf(it).trim()
                    return (
                      <tr key={it.key}>
                        <td>
                          <input list="ing-options" value={nameOf(it)} onChange={(e) => typeName(pi, ii, e.target.value)}
                            onBlur={() => { if (ing && it.name !== ing.label) setItem(pi, ii, { name: ing.label }) }}
                            className="select-m ing-input" placeholder="Gõ tên nguyên liệu" aria-label="Tên nguyên liệu" maxLength={120} autoComplete="off" />
                          {ing?.typical && <div className="muted small">Thường dùng {ing.typical}</div>}
                          {typed && (!ing || ing.custom) && (
                            <div className="small warn-text">{typed.length < 2 ? 'Tên quá ngắn' : 'Chưa khớp thư viện: chọn trong gợi ý, hoặc giữ tên này làm nguyên liệu tự nhập'}</div>
                          )}
                        </td>
                        <td className="num">
                          <input className="pct-input" type="number" min={0} max={100} step="any" value={it.percentage} onChange={(e) => setItem(pi, ii, { percentage: e.target.value })} aria-label="Tỷ lệ phần trăm" />
                        </td>
                        <td><input type="checkbox" checked={it.is_qs} onChange={(e) => setItem(pi, ii, { is_qs: e.target.checked })} /></td>
                        <td><input type="checkbox" checked={it.is_optional} onChange={(e) => setItem(pi, ii, { is_optional: e.target.checked })} /></td>
                        <td><input value={it.note} onChange={(e) => setItem(pi, ii, { note: e.target.value })} className="w-full" placeholder="Vai trò, ghi chú" aria-label="Vai trò, ghi chú" /></td>
                        <td>
                          <button type="button" className="icon-btn" aria-label="Xoá dòng"
                            onClick={() => setPhase(pi, { items: p.items.length > 1 ? p.items.filter((_, j) => j !== ii) : [emptyItem()] })}><Icon name="delete" /></button>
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
                    <button type="button" className="btn small pill" onClick={() => addMany(pi)} disabled={!splitNames(bulk[p.key]).length}>Thêm vào pha {phaseCode(pi)}</button>
                    <button type="button" className="btn secondary small pill" onClick={() => setBulk((b) => { const { [p.key]: _drop, ...rest } = b; return rest })}>Huỷ</button>
                  </div>
                </div>
              )}
            </div>
          ))}
          <div className="row wide">
            {s.phases.length < 10 && (
              <button type="button" className="btn secondary pill small" onClick={() => set('phases', [...s.phases, emptyPhase(`Pha ${phaseCode(s.phases.length)}`)])}><Icon name="add_circle" /> Thêm pha</button>
            )}
            <span className={`total-pill ml-0${totalOk ? '' : ' off'}`}>Tổng: <span className="mono">{Math.round(total * 1000) / 1000}%</span></span>
            {qsCount > 0 && !totalOk && <button type="button" className="btn small" onClick={fillQs}>Tính nước vừa đủ</button>}
          </div>
          {hazards.length > 0 && (
            <div className="mt-s">
              <strong className="small">Chất cấm và phối hợp cần xem lại</strong>
              <Hazards hazards={hazards} />
              {hazards.some((h) => h.level === 'fail') && (
                <details className="small"><summary>Xem quy tắc chất cấm và giới hạn cộng dồn</summary><HazardRules heading="h3" /></details>
              )}
            </div>
          )}
        </fieldset>
      </div>

      <div className={`editor-step${step === 1 ? '' : ' off'}`} data-step={1}>
        <fieldset id="ed-steps">
          <legend>Cách làm</legend>
          <div className="suggest-bar wide">
            <p className="small muted m-0">
              Chỉ cần nhập thành phần: bấm <strong>Cách làm gợi ý</strong> để OpenCosmetic chia pha, đặt nhiệt độ và viết các bước, gồm cả bước
              đo và chỉnh pH với sản phẩm có nước. Đọc lại và sửa theo nguyên liệu thật của bạn.
            </p>
            <button type="button" className="btn secondary pill small" onClick={makeSuggestion} disabled={flatItems.length === 0}>
              <Icon name="auto_awesome" /> Cách làm gợi ý
            </button>
          </div>
          {suggest && (
            <div className="card suggest-preview wide">
              <SuggestedProcess result={suggest} names={flatItems.map((it) => nameOf(it).trim())} pcts={flatItems.map((it) => it.percentage)} />
              <p className="small muted">
                Dùng gợi ý sẽ chia lại thành phần thành {suggest.phases.length} pha như trên ({KIND_VI[suggest.kind].toLowerCase()}), thay các bước hiện có
                {s.ph_min === '' && suggest.ph ? ' và điền khoảng pH mục tiêu' : ''}.
              </p>
              <div className="row">
                <button type="button" className="btn pill small" onClick={applySuggestion}>Dùng cách làm này</button>
                <button type="button" className="btn secondary pill small" onClick={() => setSuggest(null)}>Đóng</button>
              </div>
            </div>
          )}
          {s.steps.map((st, i) => (
            <div key={i} className="step-row wide">
              <span className="step-no mono">{i + 1}</span>
              <textarea value={st} onChange={(e) => set('steps', s.steps.map((x, j) => (j === i ? e.target.value : x)))} className="step-input" />
              <button type="button" className="btn secondary small" disabled={i === 0}
                onClick={() => { const a = [...s.steps]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set('steps', a) }}>↑</button>
              <button type="button" className="btn secondary small" onClick={() => set('steps', s.steps.length > 1 ? s.steps.filter((_, j) => j !== i) : [''])}>×</button>
            </div>
          ))}
          <button type="button" className="add-row wide" onClick={() => set('steps', [...s.steps, ''])}><Icon name="add_circle" /> Thêm bước</button>
          {allItems.length > 0 && (
            <details className="wide process-preview">
              <summary>Xem trước sơ đồ thứ tự chế tạo</summary>
              <ProcessMap flow={flow} />
            </details>
          )}
        </fieldset>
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

      <div className={`editor-step${step === 2 ? '' : ' off'}`} data-step={2}>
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
        <details className="card editor-more" id="ed-more">
          <summary>Loại da và nhãn phân loại <span className="muted small">{`đã chọn ${s.skin_types.length + s.tag_ids.filter((t) => !AUTO_TAGS.includes(t)).length}`}</span></summary>
          <fieldset>
            <div className="checks wide">
              {Object.entries(SKIN).map(([k, v]) => (
                <label key={k} className="check"><input type="checkbox" checked={s.skin_types.includes(k)} onChange={() => toggle('skin_types', k)} />{v}</label>
              ))}
            </div>
            <div className="checks wide">
              {tags.filter((t) => !AUTO_TAGS.includes(t.id)).map((t) => (
                <label key={t.id} className="check"><input type="checkbox" checked={s.tag_ids.includes(t.id)} onChange={() => toggle('tag_ids', t.id)} />{t.label}</label>
              ))}
            </div>
            <p className="muted small wide">Các tag thuần chay, không hạt cây, không hương liệu được gắn tự động. Nhãn INCI cũng được tự sinh khi lưu.</p>
          </fieldset>
        </details>
        <details className="card editor-more" id="ed-law">
          <summary>Khu vực pháp lý <span className="muted small">{s.target_regions.length ? `đã chọn ${s.target_regions.length}` : 'chưa chọn'}</span></summary>
          <fieldset>
            <p className="muted small wide">
              Chọn khu vực bạn muốn công thức tuân thủ. Người xem sẽ thấy khung pháp lý áp dụng của các khu vực này; thành viên Pro xem được
              kết luận đạt hay không theo giới hạn thành phần của từng khu vực.
            </p>
            <div className="checks wide">
              {REGIONS.map((g) => (
                <label key={g.code} className="check"><input type="checkbox" checked={s.target_regions.includes(g.code)} onChange={() => toggle('target_regions', g.code)} />{g.name}</label>
              ))}
            </div>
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

      <div className="editor-nav no-print">
        {step > 0 && <button type="button" className="btn secondary pill" onClick={() => goTo(step - 1)}>Quay lại</button>}
        {step < STEPS.length - 1 && (
          <>
            <button type="submit" className="btn secondary pill editor-save" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu nháp'}</button>
            <button type="button" className="btn pill" onClick={() => goTo(step + 1)}>Tiếp tục: {STEPS[step + 1]}</button>
          </>
        )}
      </div>
      {error && <p className="error small editor-save" role="alert">{error}</p>}
      </div>

      <aside className={`editor-side${step === STEPS.length - 1 ? '' : ' not-last'}`}>
        <div className="panel">
          <div className="panel-head">
            <span className="spark"><Icon name="monitoring" /></span>
            <div>
              <h2>Kiểm tra</h2>
              <p className="small muted">Cập nhật khi bạn sửa công thức</p>
            </div>
          </div>
          <div className="live-stats">
            <div className="stat-box"><span className="small muted">Tổng tỷ lệ</span><strong className={`mono ${totalOk ? 'accent' : 'error-text'}`}>{Math.round(total * 100) / 100}%</strong></div>
            <div className="stat-box"><span className="small muted">Đạt kiểm tra</span><strong className="mono">{passed}/{checks.length}</strong></div>
          </div>
          {qsCount > 0 && !totalOk && <button type="button" className="btn secondary pill block" onClick={fillQs}>Tính nước vừa đủ</button>}
          <ul className="live-checks">
            {checks.map((c) => (
              <li key={c.text} className={c.ok ? 'pass' : c.warn ? 'warn' : 'fail'}>
                <Icon name={c.ok ? 'verified' : 'warning'} fill={c.ok} />{' '}
                {c.ok ? c.text : <button type="button" className="link-btn" onClick={() => { const el = document.getElementById(c.at); if (el) reveal(el) }}>{c.text}</button>}
              </li>
            ))}
          </ul>
          {procIssues.length > 0 && (
            <div className="proc-issues">
              <h3 className="small">Quy trình ({procIssues.length})</h3>
              <ul className="live-checks">
                {procIssues.map((c) => (
                  <li key={c.text} className={c.level === 'warn' ? 'warn' : 'info'}>
                    <Icon name="warning" /> <span>{c.text}{c.addEquip && (
                      <> <button type="button" className="link-btn" onClick={() => toggle('equipment_ids', c.addEquip!)}>Thêm vào dụng cụ</button></>
                    )}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="small muted">
            {unmatched.length > 0 && <><span className="warn-text">{unmatched.length} nguyên liệu tự nhập chưa có trong thư viện.</span><br /></>}
            {allItems.length} nguyên liệu trong {s.phases.length} pha{s.ph_min !== '' && s.ph_max !== '' ? <> · pH <span className="mono">{s.ph_min}–{s.ph_max}</span></> : null}
          </p>
          {error && <p className="error small">{error}</p>}
          <button className="btn pill block" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu nháp'}</button>
          <p className="small muted mb-0">Sau khi lưu, xem kết quả kiểm tra đầy đủ và bấm “Gửi duyệt” trên trang công thức.</p>
        </div>
      </aside>
    </form>
  )
}
