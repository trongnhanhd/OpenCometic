'use client'

import { useMemo, useState, useTransition } from 'react'
import { saveRecipeAction } from '@/app/recipes/editor-actions'
import { CATEGORY, COST, DIFFICULTY, PRODUCT_TYPE, SKIN } from '@/lib/labels'
import { REGIONS } from '@/lib/legal'
import { checkHazards } from '@/lib/hazards'
import Hazards from './Hazards'
import HazardRules from './HazardRules'
import {
  AUTO_TAGS, emptyItem, emptyPhase, phaseCode, toPayload,
  type EditorItem, type EditorPhase, type EditorState, type Option,
} from '@/lib/editor'

type Props = {
  initial: EditorState
  ingredients: (Option & { phase_hint: string | null; typical?: string; inci?: string })[]
  equipment: Option[]
  tags: Option[]
}

export default function RecipeEditor({ initial, ingredients, equipment, tags }: Props) {
  const [s, setS] = useState<EditorState>(initial)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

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

  const allItems = s.phases.flatMap((p) => p.items).filter((i) => i.ingredient_id)
  const total = useMemo(() => allItems.reduce((sum, i) => sum + (parseFloat(i.percentage) || 0), 0), [allItems])
  const qsCount = allItems.filter((i) => i.is_qs && i.ingredient_id === 'ing_aqua').length
  const ingById = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients])

  const hazards = useMemo(
    () =>
      checkHazards(
        allItems.map((i) => {
          const o = ingById.get(i.ingredient_id)
          const pct = parseFloat(i.percentage)
          return { name: o?.inci ?? o?.label ?? '', pct: i.is_qs || !Number.isFinite(pct) ? null : pct }
        }),
        s.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on',
        s.ph_min === '' ? null : Number(s.ph_min),
      ),
    [allItems, ingById, s.product_type, s.ph_min],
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
    startTransition(async () => {
      const res = await saveRecipeAction(toPayload(s))
      if (res?.error) setError(res.error)
    })
  }

  const totalOk = Math.abs(total - 100) < 0.001

  return (
    <form onSubmit={submit} className="editor">
      <fieldset>
        <legend>Thông tin chung</legend>
        <label>Tên công thức *<input required minLength={3} value={s.title_vi} onChange={(e) => set('title_vi', e.target.value)} /></label>
        <label>Tên tiếng Anh<input value={s.title_en} onChange={(e) => set('title_en', e.target.value)} /></label>
        <label className="wide">Mô tả<textarea value={s.description_vi} onChange={(e) => set('description_vi', e.target.value)} /></label>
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
        <label>Độ khó
          <select value={s.difficulty} onChange={(e) => set('difficulty', e.target.value)}>
            {Object.entries(DIFFICULTY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Mẻ mặc định (g)<input type="number" min={1} step="any" value={s.default_batch_g} onChange={(e) => set('default_batch_g', e.target.value)} /></label>
        <label className="check wide">
          <input type="checkbox" checked={s.contains_water} onChange={(e) => set('contains_water', e.target.checked)} />
          Chứa nước (bắt buộc có chất bảo quản phổ rộng và pH mục tiêu)
        </label>
        <label>pH tối thiểu<input type="number" min={0} max={14} step="0.1" value={s.ph_min} onChange={(e) => set('ph_min', e.target.value)} /></label>
        <label>pH tối đa<input type="number" min={0} max={14} step="0.1" value={s.ph_max} onChange={(e) => set('ph_max', e.target.value)} /></label>
        <label>Hạn dùng ước tính (tháng)<input type="number" min={0} value={s.estimated_shelf_life_months} onChange={(e) => set('estimated_shelf_life_months', e.target.value)} /></label>
        <label>Thời gian làm (phút)<input type="number" min={0} value={s.active_time_min} onChange={(e) => set('active_time_min', e.target.value)} /></label>
        <label>Chi phí
          <select value={s.cost_tier} onChange={(e) => set('cost_tier', e.target.value)}>
            <option value="">Không rõ</option>
            {Object.entries(COST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Bảo quản<input value={s.storage_vi} onChange={(e) => set('storage_vi', e.target.value)} placeholder="vd. Nơi khô mát, tránh nắng" /></label>
      </fieldset>

      <fieldset>
        <legend>Công dụng và đối tượng sử dụng</legend>
        <p className="muted small wide">
          Không bắt buộc với công thức mở, nhưng giúp người đọc chọn đúng công thức. Công thức premium phải điền đủ phần này.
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
        <label className="wide">Không dùng cho / thận trọng
          <textarea maxLength={2000} value={s.contraindications_vi} onChange={(e) => set('contraindications_vi', e.target.value)}
            placeholder="Ai không nên dùng (dị ứng, mang thai, da tổn thương…) và cách thử phản ứng" />
        </label>
      </fieldset>

      <fieldset>
        <legend>Thành phần</legend>
        <p className="muted small wide">
          Ghi theo phần trăm khối lượng. Nước nên đánh dấu “vừa đủ” để bù phần còn lại. Chỉ chọn được nguyên liệu đã có trong thư viện;
          cần thêm nguyên liệu mới, hãy nhắn quản trị viên.
        </p>
        {s.phases.map((p, pi) => (
          <div key={p.key} className="phase wide">
            <div className="row">
              <strong>Pha {phaseCode(pi)}</strong>
              <input placeholder="Tên pha, vd. Pha nước" value={p.name_vi} onChange={(e) => setPhase(pi, { name_vi: e.target.value })} style={{ flex: '1 1 200px' }} />
              <input type="number" placeholder="Từ °C" value={p.temp_min} onChange={(e) => setPhase(pi, { temp_min: e.target.value })} style={{ width: 90 }} />
              <input type="number" placeholder="Đến °C" value={p.temp_max} onChange={(e) => setPhase(pi, { temp_max: e.target.value })} style={{ width: 90 }} />
              {s.phases.length > 1 && (
                <button type="button" className="btn secondary small" onClick={() => set('phases', s.phases.filter((_, i) => i !== pi))}>Xoá pha</button>
              )}
            </div>
            <table style={{ marginTop: '0.4rem' }}>
              <thead><tr><th>Nguyên liệu</th><th className="num">%</th><th>Vừa đủ</th><th>Tùy chọn</th><th>Vai trò / ghi chú</th><th /></tr></thead>
              <tbody>
                {p.items.map((it, ii) => {
                  const ing = ingById.get(it.ingredient_id)
                  return (
                    <tr key={it.key}>
                      <td>
                        <select value={it.ingredient_id} onChange={(e) => setItem(pi, ii, { ingredient_id: e.target.value })} style={{ maxWidth: 280 }}>
                          <option value="">– Chọn –</option>
                          {ingredients.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                        </select>
                        {ing?.typical && <div className="muted small">Thường dùng {ing.typical}</div>}
                      </td>
                      <td className="num">
                        <input type="number" min={0} max={100} step="any" value={it.percentage} onChange={(e) => setItem(pi, ii, { percentage: e.target.value })} style={{ width: 90 }} />
                      </td>
                      <td><input type="checkbox" checked={it.is_qs} onChange={(e) => setItem(pi, ii, { is_qs: e.target.checked })} /></td>
                      <td><input type="checkbox" checked={it.is_optional} onChange={(e) => setItem(pi, ii, { is_optional: e.target.checked })} /></td>
                      <td><input value={it.note} onChange={(e) => setItem(pi, ii, { note: e.target.value })} style={{ width: '100%' }} /></td>
                      <td>
                        <button type="button" className="btn secondary small" aria-label="Xoá dòng"
                          onClick={() => setPhase(pi, { items: p.items.length > 1 ? p.items.filter((_, j) => j !== ii) : [emptyItem()] })}>×</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <button type="button" className="btn secondary small" style={{ marginTop: '0.3rem' }} onClick={() => setPhase(pi, { items: [...p.items, emptyItem()] })}>
              + Thêm nguyên liệu
            </button>
          </div>
        ))}
        <div className="row wide">
          {s.phases.length < 10 && (
            <button type="button" className="btn secondary small" onClick={() => set('phases', [...s.phases, emptyPhase(`Pha ${phaseCode(s.phases.length)}`)])}>+ Thêm pha</button>
          )}
          <span className={totalOk ? 'ok' : 'error'} style={{ padding: '0.2rem 0.6rem' }}>Tổng: {Math.round(total * 1000) / 1000}%</span>
          {qsCount > 0 && !totalOk && <button type="button" className="btn small" onClick={fillQs}>Tính nước vừa đủ</button>}
        </div>
        {hazards.length > 0 && (
          <div style={{ marginTop: '0.6rem' }}>
            <strong className="small">Chất cấm và phối hợp cần xem lại</strong>
            <Hazards hazards={hazards} />
            {hazards.some((h) => h.level === 'fail') && (
              <details className="small"><summary>Xem quy tắc chất cấm và giới hạn cộng dồn</summary><HazardRules heading="h3" /></details>
            )}
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend>Cách làm</legend>
        {s.steps.map((st, i) => (
          <div key={i} className="row wide" style={{ alignItems: 'flex-start' }}>
            <strong style={{ width: 24 }}>{i + 1}.</strong>
            <textarea value={st} onChange={(e) => set('steps', s.steps.map((x, j) => (j === i ? e.target.value : x)))} style={{ flex: 1, minHeight: 44 }} />
            <button type="button" className="btn secondary small" disabled={i === 0}
              onClick={() => { const a = [...s.steps]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set('steps', a) }}>↑</button>
            <button type="button" className="btn secondary small" onClick={() => set('steps', s.steps.length > 1 ? s.steps.filter((_, j) => j !== i) : [''])}>×</button>
          </div>
        ))}
        <button type="button" className="btn secondary small" onClick={() => set('steps', [...s.steps, ''])}>+ Thêm bước</button>
      </fieldset>

      <fieldset>
        <legend>Dụng cụ</legend>
        <div className="checks wide">
          {equipment.map((e) => (
            <label key={e.id} className="check"><input type="checkbox" checked={s.equipment_ids.includes(e.id)} onChange={() => toggle('equipment_ids', e.id)} />{e.label}</label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Tuân thủ pháp lý</legend>
        <p className="muted small wide">
          Chọn khu vực bạn muốn công thức tuân thủ. Người xem sẽ thấy khung pháp lý áp dụng của các khu vực này; thành viên premium xem được
          kết luận đạt hay không theo giới hạn thành phần của từng khu vực.
        </p>
        <div className="checks wide">
          {REGIONS.map((g) => (
            <label key={g.code} className="check"><input type="checkbox" checked={s.target_regions.includes(g.code)} onChange={() => toggle('target_regions', g.code)} />{g.name}</label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Phân loại</legend>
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

      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="btn" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu'}</button>
        <span className="muted small">Sau khi lưu, bạn xem kết quả kiểm tra tự động và bấm “Gửi duyệt” trên trang công thức.</span>
      </div>
    </form>
  )
}
