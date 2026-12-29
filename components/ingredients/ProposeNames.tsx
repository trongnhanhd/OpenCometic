'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { PickList, loadFullList, usePick } from '@/components/IngredientPick'
import { foldName, ingLabel } from '@/lib/ingredient-names'
import type { PickOption } from '@/lib/ingredient-pick'
import { GROUPS } from '@/lib/ingredient-library'
import { ING_FUNCTION, ING_PHASE, fnLabel } from '@/lib/ingredients'
import { NEW_NAMES, fnFromName, inciKey, newNames, type HaveByFn, type NewName } from '@/lib/propose-suggest'

const NEW_ID = 'moi:'
const option = (id: string, name_vi: string, name_en: string | null, inci: string, banned = false): PickOption => ({
  ing: { id, name_vi, name_en, inci, typical_max: banned ? 0 : null }, used: 0, banned, keys: [name_vi, inci, name_en ?? ''].filter(Boolean).map(foldName),
})
const isNew = (o: PickOption) => o.ing.id.startsWith(NEW_ID)

/** Ô gõ tự do có danh sách gợi ý. Chưa gõ gì thì hiện `idle`, đang gõ thì tìm trong `all` */
function NameBox({ value, onType, onPick, onOpen, idle, all, head, status, ...input }: {
  value: string
  onType: (t: string) => void
  onPick: (o: PickOption) => void
  onOpen: () => void
  idle: PickOption[]
  all: PickOption[]
  head: string
  status: string
  name: string
  maxLength: number
  minLength?: number
  required?: boolean
  placeholder?: string
}) {
  const { open, found, active, show, close, type, move, inputProps, list } = usePick(value.trim() ? all : idle, {})
  // Đang gõ tên chưa có gợi ý nào thì đóng danh sách: tên lạ vẫn gửi được
  const listed = open && (found.length > 0 || !value.trim())
  const begin = () => { onOpen(); if (!open) type(value) }
  return (
    <div className="ing-pick">
      <input
        {...input} {...inputProps} role="combobox" aria-expanded={listed} aria-controls={list.id} value={value}
        onFocus={begin} onClick={begin}
        onChange={(e) => { type(e.target.value); onType(e.target.value) }}
        onBlur={close}
        onKeyDown={(e: KeyboardEvent) => {
          if (e.key === 'ArrowDown' && !open) { show(); type(value); return }
          if (move(e)) return
          if (e.key === 'Enter' && listed && found[active]) { e.preventDefault(); close(); onPick(found[active]) }
        }}
      />
      {listed && <PickList {...list} popular={!value.trim()} head={head} status={status} tag={(o) => (o.banned ? undefined : isNew(o) ? 'Chưa có' : 'Đã có')} onPick={(o) => { close(); onPick(o) }} />}
    </div>
  )
}

type Known = { all: PickOption[]; byInci: Map<string, PickOption> }

/** Phần tên, chức năng, pha và nguồn của biểu mẫu đề xuất: gợi ý tên tiếng Anh, tên INCI theo chức năng và báo khi thư viện đã có */
export default function ProposeNames({ children }: { children?: React.ReactNode }) {
  const [vi, setVi] = useState('')
  const [en, setEn] = useState('')
  const [inci, setInci] = useState('')
  const [fns, setFns] = useState<string[]>([])
  const [phase, setPhase] = useState('')
  const [url, setUrl] = useState('')
  const [filled, setFilled] = useState<NewName | null>(null)
  const [picked, setPicked] = useState<PickOption | null>(null)
  const [known, setKnown] = useState<Known | null>(null)
  const [have, setHave] = useState<HaveByFn>({})
  const asked = useRef(false)
  const top = useRef<HTMLDivElement>(null)

  /** Hai danh sách chỉ tải khi người dùng bắt đầu điền; lỗi thì gợi ý có sẵn vẫn dùng được và lần sau thử lại */
  const load = () => {
    if (asked.current) return
    asked.current = true
    const again = () => { asked.current = false }
    loadFullList().then((list) => {
      const all = list.map((i) => option(i.id, i.name_vi, i.name_en, i.inci, i.typical_max === 0))
      setKnown({ all, byInci: new Map(all.map((o) => [inciKey(o.ing.inci), o])) })
    }, again)
    fetch('/ingredients/propose/goi-y').then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))).then(setHave, again)
  }

  const taken = new Set(known?.byInci.keys())
  const fresh = NEW_NAMES.filter((n) => !taken.has(inciKey(n.inci)))
  const toOption = (n: NewName) => option(NEW_ID + n.inci, n.vi, n.en, n.inci)
  const spoken = fnFromName(vi)
  const want = fns.length ? fns : spoken ? [spoken] : []
  const wantText = want.map((f) => fnLabel(f)).join('; ')
  const names = newNames(want, taken)
  const already = [...new Map(want.flatMap((f) => have[f] ?? []).map((h) => [h.id, h])).values()].slice(0, 6)
  const idle = want.length ? [...names.map(toOption), ...already.map((h) => option(h.id, h.name_vi, h.name_en, h.inci))] : fresh.map(toOption)
  const all = [...fresh.map(toOption), ...(known?.all ?? [])]
  const dup = known?.byInci.get(inciKey(inci)) ?? picked

  const fill = (n: NewName) => {
    // Giữ tên tiếng Việt người dùng tự đặt; ô trống, ô ghi chức năng hoặc tên do gợi ý trước điền thì thay
    if (!vi.trim() || spoken || vi === filled?.vi) setVi(n.vi)
    setEn(n.en)
    setInci(n.inci)
    setFns([...new Set([...fns.filter((f) => !filled?.fns.includes(f)), ...n.fns])])
    if (!phase || phase === filled?.phase) setPhase(n.phase ?? '')
    if (!url || url === filled?.url) setUrl(n.url)
    setFilled(n)
    setPicked(null)
  }
  const pick = (o: PickOption) => {
    const n = isNew(o) && NEW_NAMES.find((x) => NEW_ID + x.inci === o.ing.id)
    if (n) fill(n)
    else setPicked(o)
  }
  const toggle = (f: string) => { load(); setFns(fns.includes(f) ? fns.filter((x) => x !== f) : [...fns, f]) }
  const head = want.length ? `Gợi ý theo chức năng: ${wantText}` : 'Gợi ý chung. Chọn chức năng để lọc'
  const box = { onPick: pick, onOpen: load, idle, all, head, status: 'Chưa có gợi ý cho chức năng này' }

  return (
    <>
      <div className="form-row" ref={top}>
        <label className="field"><span>Tên tiếng Việt *</span><input name="name_vi" required minLength={2} maxLength={120} value={vi} onFocus={load} onChange={(e) => setVi(e.target.value)} /></label>
        <label className="field"><span>Tên tiếng Anh</span><NameBox {...box} name="name_en" maxLength={120} value={en} onType={(t) => { setEn(t); setPicked(null) }} /></label>
      </div>
      {spoken && <p className="small muted m-0" role="status">“{vi.trim()}” là chức năng, chưa phải tên nguyên liệu. Bấm một gợi ý để điền tên, hoặc ghi tên trên nhãn.</p>}
      <label className="field"><span>Tên INCI *</span><NameBox {...box} name="inci_name" required minLength={2} maxLength={200} placeholder="Ví dụ: Centella Asiatica Extract" value={inci} onType={(t) => { setInci(t); setPicked(null) }} /></label>
      {dup && (
        <p className="small m-0 propose-dup" role="status"><Icon name="check_circle" /> <span>{ingLabel(dup.ing.name_vi, dup.ing.inci)} đã có trong thư viện, không cần đề xuất. <Link href={`/ingredients/${dup.ing.id}`} prefetch={false}>Mở trang nguyên liệu</Link></span></p>
      )}
      <fieldset className="plain-fieldset propose-fns">
        <legend>Chức năng</legend>
        {GROUPS.map((g) => (
          <div key={g.id} role="group" aria-label={g.name}>
            <p className="tiny muted">{g.name}</p>
            <div className="check-chips roomy">
              {g.fns.map((f) => (
                <label key={f} className="check-chip"><input type="checkbox" name="functions" value={f} checked={fns.includes(f)} onChange={() => toggle(f)} /> <span>{ING_FUNCTION[f]}</span></label>
              ))}
            </div>
          </div>
        ))}
      </fieldset>
      {want.length > 0 && (
        <div className="propose-tips" aria-live="polite">
          <p className="small m-0"><strong>Gợi ý theo chức năng:</strong> {wantText}</p>
          {names.length > 0 ? (
            <ul>
              {names.slice(0, 6).map((n) => (
                <li key={n.inci}><button type="button" aria-pressed={inci === n.inci} onClick={() => { fill(n); top.current?.scrollIntoView({ block: 'center' }) }}><strong>{n.inci}</strong><span className="small muted">{n.vi === n.inci ? n.fns.map(fnLabel).join(', ') : n.vi}</span></button></li>
              ))}
            </ul>
          ) : <p className="small muted m-0">Chưa có tên mới để gợi ý. Ghi tên INCI theo nhãn hoặc theo CosIng.</p>}
          {already.length > 0 && (
            <p className="small muted m-0">Thư viện đã có: {already.map((h, i) => <span key={h.id}>{i > 0 && ', '}<Link href={`/ingredients/${h.id}`} prefetch={false}>{h.name_vi}</Link></span>)}.</p>
          )}
        </div>
      )}
      <div className="form-row three">
        <label className="field"><span>Pha thêm vào</span>
          <select name="phase_hint" value={phase} onChange={(e) => setPhase(e.target.value)}>
            <option value="">Không rõ</option>
            {Object.entries(ING_PHASE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="field"><span>Liều từ (%)</span><input name="typical_use_min" inputMode="decimal" /></label>
        <label className="field"><span>đến (%)</span><input name="typical_use_max" inputMode="decimal" /></label>
      </div>
      {children}
      <label className="field"><span>Nguồn tham khảo (liên kết)</span><input name="source_url" type="url" maxLength={500} placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} /></label>
    </>
  )
}
