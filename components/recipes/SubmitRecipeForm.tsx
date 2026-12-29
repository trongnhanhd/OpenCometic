'use client'

import Link from '@/components/Link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { submitCommunityRecipe, type SubmitResult } from '@/app/recipes/dong-gop/actions'
import Icon from '@/components/Icon'
import IngredientPick, { loadFullList } from '@/components/IngredientPick'
import { pickOptions } from '@/lib/ingredient-pick'
import { WATER, balance, emptyItem, emptyPhase, phaseCode, toPayload, typicalText, type EditorItem, type EditorPhase, type EditorState } from '@/lib/editor'
import { autoRole, nextRole } from '@/lib/ingredients'
import { decodeRows, type LabIngredient } from '@/lib/lab'
import { onLabChange, parseLab, rawLab } from '@/lib/lab-memory'
import { CATEGORY, DIFFICULTY, LICENSE_NAME, LICENSE_URL, PRODUCT_TYPE, SKIN } from '@/lib/labels'
import { REGIONS } from '@/lib/legal'
import { fillFromLab, submitGaps, totalPct } from '@/lib/submit-recipe'

const MAX_PHASES = 10
const MAX_STEPS = 40
/** Chấp nhận dấu phẩy thập phân; chuỗi không phải số thì bỏ qua lượt gõ */
const decimal = (text: string): string | null => {
  const t = text.replace(',', '.').trim()
  return /^\d{0,3}(\.\d{0,3})?$/.test(t) ? t : null
}

type Props = {
  initial: EditorState
  /** công thức đang sửa */
  slug?: string
  /** mở trang là lấy luôn công thức trong phòng pha chế */
  fromLab?: boolean
  /** max_per_day null: không giới hạn */
  quota: { used: number; max_per_day: number | null } | null
}

/** Form đóng góp công thức gọn trong một trang. Lưu nháp trước rồi mới gửi, nên gửi chưa được thì nội dung vẫn còn. */
export default function SubmitRecipeForm({ initial, slug: firstSlug, fromLab = false, quota }: Props) {
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const [s, setS] = useState(initial)
  const [cleanState, setCleanState] = useState(initial)
  const [slug, setSlug] = useState(firstSlug)
  const [license, setLicense] = useState(false)
  const [tested, setTested] = useState(false)
  const [tried, setTried] = useState(false)
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [busy, start] = useTransition()
  const [sent, setSent] = useState(false)

  const set = <K extends keyof EditorState>(k: K, v: EditorState[K]) => setS((p) => ({ ...p, [k]: v }))
  const toggle = (k: 'skin_types' | 'target_regions', id: string) => set(k, s[k].includes(id) ? s[k].filter((x) => x !== id) : [...s[k], id])
  const setPhase = (pi: number, patch: Partial<EditorPhase>) => setS((p) => balance({ ...p, phases: p.phases.map((x, i) => (i === pi ? { ...x, ...patch } : x)) }))
  const setItem = (pi: number, ii: number, patch: Partial<EditorItem>) => setPhase(pi, { items: s.phases[pi].items.map((x, i) => (i === ii ? { ...x, ...patch } : x)) })

  // ---------------------------------------------------------------- Thư viện nguyên liệu
  const [library, setLibrary] = useState<LabIngredient[] | null>(null)
  const [failed, setFailed] = useState(false)
  const load = () => loadFullList().then((l) => { setLibrary(l); setFailed(false); return l }, () => { setFailed(true); return null })
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t) }, [])
  const options = useMemo(() => pickOptions((library ?? []).filter((i) => i.typical_max !== 0)), [library])
  const ingOf = useMemo(() => new Map((library ?? []).map((i) => [i.id, i])), [library])
  const items = s.phases.flatMap((p) => p.items)
  const autoWater = items.filter((i) => i.is_qs && i.ingredient_id === WATER).length === 1
  const pick = (pi: number, ii: number, id: string, name: string) => {
    const it = s.phases[pi].items[ii]
    const role = nextRole(it.note, ingOf.get(it.ingredient_id)?.functions ?? [], ingOf.get(id)?.functions ?? [])
    // Dòng nước đầu tiên tự bù cho đủ 100%
    const water = id === WATER && !items.some((x) => x !== it && x.ingredient_id === WATER)
    setItem(pi, ii, { ingredient_id: id, name, note: id ? role : '', is_qs: water, ...(water || it.is_qs ? { percentage: '' } : {}) })
    if (id === WATER) set('contains_water', true)
  }
  const addWater = () => {
    const at = s.phases[0].items.findIndex((i) => !i.ingredient_id && !i.percentage)
    const row: EditorItem = { ...emptyItem(), ingredient_id: WATER, name: ingOf.get(WATER)?.name_vi ?? 'Nước cất', is_qs: true, note: autoRole(ingOf.get(WATER)?.functions ?? []) }
    setPhase(0, { items: at < 0 ? [row, ...s.phases[0].items] : s.phases[0].items.map((x, i) => (i === at ? row : x)) })
    set('contains_water', true)
  }

  // ---------------------------------------------------------------- Lấy từ phòng pha chế
  const raw = useSyncExternalStore(onLabChange, rawLab, () => null)
  const lab = useMemo(() => parseLab(raw), [raw])
  const labRows = useMemo(() => decodeRows(lab?.f), [lab])
  const [before, setBefore] = useState<EditorState | null>(null)
  const [imported, setImported] = useState<string | null>(null)
  async function importLab() {
    if (!lab) return
    const list = library ?? (await load())
    if (!list) return setImported('Chưa tải được thư viện nguyên liệu. Kiểm tra mạng rồi bấm lại.')
    const known = labRows.filter((r) => list.some((i) => i.id === r.id))
    setBefore(s)
    setS((prev) => fillFromLab(prev, known, list, lab))
    setImported(`Đã lấy ${known.length} nguyên liệu, pha, pH và các bước. Xem lại rồi đặt tên.`)
  }
  const autoImport = useRef(fromLab)
  useEffect(() => {
    if (!autoImport.current || !lab) return
    autoImport.current = false
    const t = setTimeout(importLab, 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy một lần khi trang mở với ?tu=lab
  }, [lab])

  // Rời trang khi còn nội dung chưa lưu
  const dirty = !sent && s !== cleanState
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // ---------------------------------------------------------------- Gửi
  const total = totalPct(s)
  const gaps = submitGaps(s)
  const consent = license && tested
  const left = quota?.max_per_day == null ? null : Math.max(0, quota.max_per_day - quota.used)
  function goTo(at: string) {
    const el = document.getElementById(at)
    el?.scrollIntoView({ block: 'center' })
    el?.querySelector<HTMLElement>('input:not([type=checkbox]), textarea, select')?.focus({ preventScroll: true })
  }
  function send(submit: boolean) {
    if (busy) return
    setResult(null)
    if (submit) {
      setTried(true)
      if (gaps.length) return goTo(gaps[0].at)
      if (!consent) return goTo('gui-dong-y')
    } else if (s.title_vi.trim().length < 3) return goTo('gui-ten')
    start(async () => {
      const r = await submitCommunityRecipe(toPayload(s), { submit, license, tested })
        .catch((): SubmitResult => ({ ok: false, errors: ['Không gửi được. Kiểm tra mạng rồi bấm lại, nội dung vẫn còn ở đây.'] }))
      if (r.saved) {
        // Lần bấm sau sửa đúng bản nháp này, kể cả khi tải lại trang
        const next = { ...s, id: r.saved.id }
        setS((prev) => (prev === s ? next : { ...prev, id: next.id }))
        setCleanState(next)
        setSlug(r.saved.slug)
        window.history.replaceState(null, '', `/recipes/dong-gop?sua=${encodeURIComponent(r.saved.slug)}`)
      }
      if (submit && r.ok) {
        setSent(true)
        router.push('/my#cho-duyet')
        return
      }
      setResult(r)
    })
  }

  const wrong = (at: string) => (tried && gaps.some((g) => g.at === at) ? ' sf-wrong' : '')
  const labWhen = lab && new Date(lab.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })

  return (
    <form ref={form} className="editor editor-layout sf" noValidate aria-busy={busy}
      onSubmit={(e) => { e.preventDefault(); send(true) }}
      onKeyDown={(e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault() }}>
      <div className="editor-main">
        <div className="sf-lab">
          <Icon name="biotech" />
          <div>
            <strong>Phòng pha chế của tôi</strong>
            <div className="small muted">{imported ?? (lab ? `${labRows.length} nguyên liệu, lưu lúc ${labWhen}` : 'Chưa có công thức nào trên trình duyệt này.')}</div>
          </div>
          {before && <button type="button" className="btn secondary small pill" onClick={() => { setS(before); setBefore(null); setImported(null) }}>Hoàn tác</button>}
          {lab ? <button type="button" className="btn small pill" onClick={importLab}>Nhập nhanh từ Phòng pha chế của tôi</button>
            : <Link className="btn secondary small pill" href="/lab">Mở phòng pha chế</Link>}
        </div>

        <fieldset>
          <legend>Thông tin</legend>
          <label className={`wide${wrong('gui-ten')}`} id="gui-ten">Tên công thức
            <input value={s.title_vi} maxLength={120} onChange={(e) => set('title_vi', e.target.value)} placeholder="vd. Gel dưỡng ẩm rau má" />
          </label>
          <label>Nhóm sản phẩm
            <select value={s.category} onChange={(e) => set('category', e.target.value)}>{Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label>Cách dùng
            <select value={s.product_type} onChange={(e) => set('product_type', e.target.value)}>{Object.entries(PRODUCT_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label>Độ khó
            <select value={s.difficulty} onChange={(e) => set('difficulty', e.target.value)}>{Object.entries(DIFFICULTY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <div className={`wide sf-group${wrong('gui-da')}`} id="gui-da" role="group" aria-label="Loại da">
            <span className="small">Loại da</span>
            <div className="check-chips">
              {Object.entries(SKIN).map(([k, v]) => <label key={k} className="check-chip"><input type="checkbox" checked={s.skin_types.includes(k)} onChange={() => toggle('skin_types', k)} /><span>{v}</span></label>)}
            </div>
          </div>
          <label className="wide">Mô tả ngắn
            <textarea rows={2} maxLength={2000} value={s.description_vi} onChange={(e) => set('description_vi', e.target.value)} placeholder="Công dụng, cảm giác trên da, điều cần lưu ý" />
          </label>
        </fieldset>

        <fieldset id="gui-pha" className={wrong('gui-pha')}>
          <legend>Nguyên liệu theo pha</legend>
          {s.phases.map((p, pi) => (
            <div key={p.key} className="sf-phase wide">
              <div className="sf-phase-head">
                <span className={`phase-badge p-${phaseCode(pi).toLowerCase()}`}>{phaseCode(pi)}</span>
                <input value={p.name_vi} maxLength={120} onChange={(e) => setPhase(pi, { name_vi: e.target.value })} placeholder="Tên pha, vd. Pha nước" aria-label={`Tên pha ${phaseCode(pi)}`} />
                {(['temp_min', 'temp_max'] as const).map((k) => (
                  <input key={k} className="sf-temp" inputMode="decimal" value={p[k].replace('.', ',')} placeholder={k === 'temp_min' ? 'Từ °C' : 'Đến °C'} title={k === 'temp_min' ? 'Nhiệt độ thấp nhất của pha, °C' : 'Nhiệt độ cao nhất của pha, °C'}
                    aria-label={`${k === 'temp_min' ? 'Nhiệt độ thấp nhất' : 'Nhiệt độ cao nhất'} của pha ${phaseCode(pi)}, độ C`} onChange={(e) => { const v = decimal(e.target.value); if (v !== null) setPhase(pi, { [k]: v }) }} />
                ))}
                {s.phases.length > 1 && <button type="button" className="icon-btn" aria-label={`Xoá pha ${phaseCode(pi)}`} title="Xoá pha" onClick={() => setS((x) => balance({ ...x, phases: x.phases.filter((_, i) => i !== pi) }))}><Icon name="delete" /></button>}
              </div>
              <ul className="sf-rows">
                {p.items.map((it, ii) => {
                  const ing = ingOf.get(it.ingredient_id)
                  const auto = autoWater && it.is_qs && it.ingredient_id === WATER
                  const usual = ing && typicalText(ing.typical_min, ing.typical_max)?.replaceAll('.', ',')
                  return (
                    <li key={it.key}>
                      <div>
                        <IngredientPick options={options} value={it.ingredient_id} name={it.name ?? ing?.name_vi ?? ''} onPick={(id, name) => pick(pi, ii, id, name)}
                          onOpen={() => { if (failed) load() }} status={library ? undefined : failed ? 'Chưa tải được danh sách. Bấm ra ngoài rồi bấm lại.' : 'Đang tải danh sách…'} />
                        {(auto || usual) && <div className="tiny muted">{auto ? 'Tự bù cho đủ 100%' : `Thường dùng ${usual}`}</div>}
                      </div>
                      <span className="sf-pct">
                        <input inputMode="decimal" readOnly={auto} value={it.percentage.replace('.', ',')} aria-label="Tỷ lệ phần trăm" placeholder="0"
                          onChange={(e) => { const v = decimal(e.target.value); if (v !== null) setItem(pi, ii, { percentage: v }) }} /> %
                      </span>
                      <button type="button" className="icon-btn" aria-label="Xoá dòng" title="Xoá dòng" onClick={() => setPhase(pi, { items: p.items.length > 1 ? p.items.filter((_, i) => i !== ii) : [emptyItem()] })}><Icon name="close" /></button>
                    </li>
                  )
                })}
              </ul>
              <button type="button" className="add-row" onClick={() => setPhase(pi, { items: [...p.items, emptyItem()] })}><Icon name="add_circle" /> Thêm nguyên liệu</button>
            </div>
          ))}
          <div className="wide sf-foot">
            {s.phases.length < MAX_PHASES && <button type="button" className="btn secondary pill small" onClick={() => set('phases', [...s.phases, emptyPhase(`Pha ${phaseCode(s.phases.length)}`)])}><Icon name="layers" /> Thêm pha</button>}
            {!items.some((i) => i.ingredient_id === WATER) && <button type="button" className="btn secondary pill small" onClick={addWater}><Icon name="water_drop" /> Nước cất, tự bù đủ 100%</button>}
            <div className={`total-meter${Math.abs(total - 100) <= 0.001 ? ' ok' : total > 100 ? ' over' : ''}`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, total)} aria-label="Tổng tỷ lệ">
              <span style={{ width: `${Math.min(100, total)}%` }} /><strong>Tổng {String(total).replace('.', ',')}%</strong>
            </div>
          </div>
        </fieldset>

        <fieldset id="gui-ph" className={wrong('gui-ph')}>
          <legend>pH mục tiêu</legend>
          <label className="check wide"><input type="checkbox" checked={s.contains_water} onChange={(e) => set('contains_water', e.target.checked)} /> Sản phẩm có nước, cần chất bảo quản và pH</label>
          {(['ph_min', 'ph_max'] as const).map((k) => (
            <label key={k}>{k === 'ph_min' ? 'Thấp nhất' : 'Cao nhất'}
              <input inputMode="decimal" value={s[k].replace('.', ',')} placeholder={k === 'ph_min' ? 'vd. 5' : 'vd. 5,5'}
                onChange={(e) => { const v = decimal(e.target.value); if (v !== null && Number(v || 0) <= 14) set(k, v) }} />
            </label>
          ))}
        </fieldset>

        <fieldset id="gui-buoc" className={wrong('gui-buoc')}>
          <legend>Các bước thực hiện</legend>
          {s.steps.map((st, i) => (
            <div key={i} className="step-row wide">
              <span className="step-no mono">{i + 1}</span>
              <textarea className="step-input" rows={1} value={st} aria-label={`Bước ${i + 1}`} onChange={(e) => set('steps', s.steps.map((x, j) => (j === i ? e.target.value : x)))} />
              <button type="button" className="icon-btn" aria-label={`Xoá bước ${i + 1}`} title="Xoá bước" onClick={() => set('steps', s.steps.length > 1 ? s.steps.filter((_, j) => j !== i) : [''])}><Icon name="close" /></button>
            </div>
          ))}
          {s.steps.length < MAX_STEPS && <button type="button" className="add-row wide" onClick={() => set('steps', [...s.steps, ''])}><Icon name="add_circle" /> Thêm bước</button>}
        </fieldset>

        <fieldset id="gui-khu-vuc" className={wrong('gui-khu-vuc')}>
          <legend>Khu vực pháp lý</legend>
          <div className="check-chips wide">
            {REGIONS.map((g) => <label key={g.code} className="check-chip"><input type="checkbox" checked={s.target_regions.includes(g.code)} onChange={() => toggle('target_regions', g.code)} /><span>{g.name}</span></label>)}
          </div>
        </fieldset>
      </div>

      <aside className="editor-side">
        <div className="panel sf-send">
          <h2>Gửi kiểm duyệt</h2>
          {gaps.length > 0 ? (
            <ul className="live-checks">
              {gaps.map((g) => <li key={g.text} className={tried ? 'fail' : 'info'}><Icon name={tried ? 'error' : 'edit'} /> <button type="button" className="link-btn" onClick={() => goTo(g.at)}>{g.text}</button></li>)}
            </ul>
          ) : <p className="small sf-ready"><Icon name="check_circle" /> Đã đủ thông tin</p>}
          <div id="gui-dong-y" className={`sf-consent${tried && !gaps.length && !consent ? ' sf-wrong' : ''}`}>
            <label><input type="checkbox" checked={license} onChange={(e) => setLicense(e.target.checked)} /> <span>Tôi đồng ý chia sẻ theo giấy phép <a href={LICENSE_URL} target="_blank" rel="noreferrer">{LICENSE_NAME}</a>: ai cũng được dùng và sửa, miễn là ghi tên tôi.</span></label>
            <label><input type="checkbox" checked={tested} onChange={(e) => setTested(e.target.checked)} /> <span>Tôi đã tự làm thử công thức này.</span></label>
            {tried && !gaps.length && !consent && <p className="small error-text" role="alert">Cần tích cả hai ô để gửi.</p>}
          </div>
          {result && !result.ok && (
            <div className="error small" role="alert">
              <strong>{result.saved ? 'Đã lưu nháp nhưng chưa gửi được:' : 'Chưa gửi được:'}</strong>
              <ul>{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
          )}
          {result?.ok && s === cleanState && <p className="ok small" role="status">Đã lưu nháp. <Link href={`/recipes/${slug}`}>Xem trang công thức</Link></p>}
          <button className="btn pill block" type="submit" disabled={busy || sent || left === 0}>{busy || sent ? 'Đang gửi…' : 'Gửi kiểm duyệt'}</button>
          <button className="btn secondary pill block" type="button" disabled={busy || sent} onClick={() => send(false)}>Lưu nháp</button>
          {left !== null && <p className={`small ${left ? 'muted' : 'quota-out'}`}>{left ? `Hôm nay còn ${left}/${quota!.max_per_day} lượt gửi.` : 'Hôm nay đã hết lượt gửi. Lưu nháp rồi mai gửi tiếp.'}</p>}
        </div>
      </aside>
    </form>
  )
}
