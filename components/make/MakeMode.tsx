'use client'

import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { IconButton, IconLink, StepNav } from '@/components/NavIcon'
import { useEffect, useMemo, useState } from 'react'
import { analyzeStep, type PhaseKind } from '@/lib/process'
import { EQUIP_GUIDE, techniqueById } from '@/lib/equipment-guide'
import EquipIcon from './EquipIcon'
import { logMake } from '@/app/recipes/[slug]/actions'
import { DEFAULT_CODES, SAMPLE_CODES, SAMPLES } from '@/lib/stability'

export type MakeItem = { key: string; name: string; pct: number; is_qs: boolean; is_optional: boolean; note: string | null }
export type MakePhase = { code: string; name: string; kind: PhaseKind; temp: [number, number] | null; items: MakeItem[] }
export type MakeEquip = { id: string; name: string; note: string | null }

const vn = (x: number, d = 2) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const T_MIN = 20
const T_MAX = 90

/** Thước nhiệt: dải mục tiêu trên thang 20–90 °C, vạch 40 °C */
function TempGauge({ t }: { t: [number, number] }) {
  const at = (c: number) => `${((Math.min(T_MAX, Math.max(T_MIN, c)) - T_MIN) / (T_MAX - T_MIN)) * 100}%`
  const cool = t[1] <= 45
  return (
    <div className="gauge" role="img" aria-label={`Nhiệt độ mục tiêu ${t[0]}–${t[1]} °C`}>
      <div className="gauge-track">
        <span className={`gauge-band${cool ? ' cool' : ''}`} style={{ left: at(t[0]), width: `calc(${at(Math.max(t[1], t[0] + 1))} - ${at(t[0])})` }} />
        <span className="gauge-40" style={{ left: at(40) }} />
      </div>
      <div className="gauge-ticks tiny">{[20, 40, 60, 80].map((c) => <span key={c} style={{ left: at(c) }}>{c}°</span>)}</div>
      <div className="small"><strong>{t[0] === t[1] ? `${t[0]} °C` : `${t[0]}–${t[1]} °C`}</strong> {cool ? 'đo trong cốc, chờ tới khi xuống dưới mức này' : 'đo trong cốc pha, không đo nước nồi'}</div>
    </div>
  )
}

function Timer({ seconds, label }: { seconds: number; label: string }) {
  const [left, setLeft] = useState(seconds)
  const [running, setRunning] = useState(false)
  useEffect(() => {
    if (!running) return
    const end = Date.now() + left * 1000
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000))
      setLeft(s)
      if (s === 0) {
        setRunning(false)
        try { navigator.vibrate?.(400) } catch { /* không hỗ trợ rung */ }
      }
    }, 250)
    return () => window.clearInterval(id)
    // left chỉ đọc lúc bắt đầu chạy
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])
  const pct = 1 - left / seconds
  return (
    <div className={`timer${left === 0 ? ' done' : ''}`}>
      <svg viewBox="0 0 40 40" className="timer-ring" aria-hidden>
        <circle cx="20" cy="20" r="17" className="timer-bg" />
        <circle cx="20" cy="20" r="17" className="timer-fg" strokeDasharray={`${(pct * 106.8).toFixed(1)} 106.8`} transform="rotate(-90 20 20)" />
      </svg>
      <div>
        <div className="timer-time" aria-live="polite">{left === 0 ? 'Hết giờ' : mmss(left)}</div>
        <div className="tiny muted">Hẹn giờ theo bước: {label}</div>
      </div>
      <div className="row">
        {left > 0 && <button type="button" className="btn small" onClick={() => setRunning((r) => !r)}>{running ? 'Tạm dừng' : 'Bắt đầu'}</button>}
        <button type="button" className="btn secondary small" onClick={() => { setRunning(false); setLeft(seconds) }}>Đặt lại</button>
      </div>
    </div>
  )
}

export default function MakeMode(props: {
  slug: string
  title: string
  batch: number
  phases: MakePhase[]
  steps: { step_no: number; text_vi: string }[]
  equipment: MakeEquip[]
  containsWater: boolean
  owned: string[]
  recipeId: string
  canLog: boolean
  phRange: [number, number] | null
  /** trang hồ sơ sản phẩm của công thức; null khi công thức này không lập được hồ sơ */
  pifHref: string | null
  sources?: { ingredientId: string; ingredientName: string; sourceId: number; sourceName: string; testing: boolean }[]
}) {
  const { phases, steps } = props
  const codes = phases.map((p) => p.code)
  const [batchText, setBatchText] = useState(String(props.batch))
  const batch = Math.min(100000, Math.max(1, Number(batchText.replace(',', '.')) || props.batch))
  const [cur, setCur] = useState(0) // 0: chuẩn bị dụng cụ, 1..n: bước
  const [done, setDone] = useState<Set<number>>(new Set())
  const [weighed, setWeighed] = useState<Set<string>>(new Set())
  const [ready, setReady] = useState<Set<string>>(() => new Set(props.owned))
  const owned = new Set(props.owned)

  // Dụng cụ: của công thức + bắt buộc (bảo hộ, vệ sinh, cân, nhiệt kế; bút pH nếu có nước)
  const tools = useMemo(() => {
    const ids = new Map(props.equipment.map((e) => [e.id, e]))
    const extra = Object.values(EQUIP_GUIDE).filter((g) => g.essential === 'all' || (g.essential === 'water' && props.containsWater)).map((g) => g.id)
    const used = new Set(steps.flatMap((s) => analyzeStep(s.text_vi, codes).equipment))
    return [...new Set([...props.equipment.map((e) => e.id), ...used, ...extra])].map((id) => ({
      id, name: ids.get(id)?.name ?? NAMES[id] ?? id, note: ids.get(id)?.note ?? null, fromRecipe: ids.has(id),
    }))
  }, [props.equipment, props.containsWater, steps, codes])

  const infos = useMemo(() => steps.map((s) => analyzeStep(s.text_vi, codes)), [steps, codes])
  const total = steps.length
  const go = (i: number) => {
    setCur(Math.max(0, Math.min(total + 1, i)))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const finish = (i: number) => {
    setDone((d) => new Set(d).add(i))
    go(i + 1)
  }
  const toggle = (set: Set<string>, setter: (s: Set<string>) => void, k: string) => {
    const n = new Set(set)
    if (n.has(k)) n.delete(k)
    else n.add(k)
    setter(n)
  }
  const g = (pct: number) => vn((pct * batch) / 100)

  const info = cur > 0 ? infos[cur - 1] : null
  const step = cur > 0 ? steps[cur - 1] : null
  const tech = info?.technique ? techniqueById(info.technique) : null
  // Bước cân chung ("cân riêng từng nguyên liệu") không nêu pha nào: hiện lượng cân của mọi pha
  const weighAll = !!step && !info?.phases.length && /(^|\s)cân\s.*(nguyên liệu|từng (chất|pha))/i.test(step.text_vi)
  const shownPhases = info && info.technique !== 't_emulsify' ? phases.filter((p) => weighAll || info.phases.includes(p.code)) : []
  const allDone = done.size === total && total > 0
  const toPif = allDone ? props.pifHref : null
  // Mở thẻ mới để không mất các dấu đã đánh trong lúc làm
  const helpers = (
    <div className="nav-icons">
      <IconLink href="/my/equipment" icon="handyman" label="Bộ dụng cụ của tôi" newTab />
      <IconLink href="/equipment" icon="menu_book" label="Cách dùng từng dụng cụ" newTab />
    </div>
  )
  const backEnd = (
    <>
      <IconButton onClick={() => go(total)} icon="arrow_back" label={`Về bước ${total}`} />
      <IconButton onClick={() => go(0)} icon="replay" label="Làm lại từ đầu" />
    </>
  )

  return (
    <div className="make">
      <aside className="make-side card">
        <label className="small">Khối lượng mẻ (g)<br />
          <input inputMode="decimal" value={batchText} onChange={(e) => setBatchText(e.target.value)} className="w-full" />
        </label>
        <div className="make-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done.size} aria-label="Tiến độ">
          <span style={{ width: `${total ? (done.size / total) * 100 : 0}%` }} />
        </div>
        <div className="tiny muted">{done.size}/{total} bước xong</div>
        <ol className="make-steps">
          <li className={cur === 0 ? 'on' : ready.size >= tools.length ? 'ok' : ''}>
            <button type="button" onClick={() => go(0)}>Chuẩn bị dụng cụ</button>
          </li>
          {steps.map((s, i) => (
            <li key={s.step_no} className={cur === i + 1 ? 'on' : done.has(i + 1) ? 'ok' : ''}>
              <button type="button" onClick={() => go(i + 1)}>
                <span className="make-n">{done.has(i + 1) ? <Icon name="check" label="Đã xong" /> : i + 1}</span> {s.text_vi.length > 48 ? `${s.text_vi.slice(0, 46)}…` : s.text_vi}
              </button>
            </li>
          ))}
        </ol>
      </aside>

      <section className="make-main">
        {cur === 0 ? (
          <div className="card make-card">
            <div className="make-head"><div className="make-eyebrow">Bước 0 · Chuẩn bị</div>{helpers}</div>
            <h2 className="mt-0">Chuẩn bị và sát khuẩn</h2>
            <p className="small muted">Đánh dấu khi đã có và đã sát khuẩn. Dụng cụ có dấu sao do tác giả ghi; còn lại là dụng cụ an toàn nên có hoặc được nhắc tới trong các bước.{props.owned.length > 0 ? ' Dụng cụ trong bộ của bạn đã được đánh dấu sẵn.' : ''}</p>
            <ul className="tool-grid">
              {tools.map((t) => (
                <li key={t.id}>
                  <label className={`tool${ready.has(t.id) ? ' on' : ''}`}>
                    <input type="checkbox" checked={ready.has(t.id)} onChange={() => toggle(ready, setReady, t.id)} />
                    <EquipIcon id={t.id} size={44} />
                    <span className="small"><strong>{t.fromRecipe && <><Icon name="star" fill /> </>}{t.name}</strong>{owned.has(t.id) && <span className="tiny accent block">có trong bộ dụng cụ của bạn</span>}{(t.note || EQUIP_GUIDE[t.id]?.use[0]) && <span className="tiny muted block">{t.note ?? EQUIP_GUIDE[t.id]?.use[0]}</span>}</span>
                  </label>
                </li>
              ))}
            </ul>
            <StepNav back={<IconLink href={`/recipes/${props.slug}`} icon="arrow_back" label="Về trang công thức" />}>
              <button type="button" className="btn" onClick={() => go(1)}>{ready.size >= tools.length ? 'Đủ dụng cụ, bắt đầu' : 'Bắt đầu'} <Icon name="arrow_forward" /></button>
            </StepNav>
          </div>
        ) : step && info ? (
          <div className="card make-card">
            <div className="make-head"><div className="make-eyebrow">Bước {cur}/{total}{tech && <> · <Link href={`/equipment#${tech.id}`}>{tech.name}</Link></>}</div>{helpers}</div>
            <p className="make-text">{step.text_vi}</p>
            {info.equipment.length > 0 && (
              <div className="make-tools">
                {info.equipment.map((id) => (
                  <span key={id} className="make-tool"><EquipIcon id={id} size={36} /><span className="tiny">{NAMES[id] ?? id}</span></span>
                ))}
              </div>
            )}
            {info.temp && <TempGauge t={info.temp} />}
            {info.seconds && <Timer key={`${cur}-${info.seconds}`} seconds={info.seconds} label={info.durationText ?? ''} />}
            {shownPhases.map((p) => (
              <div key={p.code} className="make-phase">
                <h3>Pha {p.code} · {p.name}</h3>
                <ul className="weigh-list">
                  {p.items.map((it) => (
                    <li key={it.key}>
                      <label className={weighed.has(it.key) ? 'on' : ''}>
                        <input type="checkbox" checked={weighed.has(it.key)} onChange={() => toggle(weighed, setWeighed, it.key)} />
                        <span>{it.name}{it.is_optional && <span className="muted tiny"> (tuỳ chọn)</span>}{it.note && <span className="muted tiny block">{it.note}</span>}</span>
                        <strong className="mono">{it.is_qs && it.pct === 0 ? 'vừa đủ' : `${g(it.pct)} g`}</strong>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {tech && tech.mistakes.length > 0 && (
              <div className="make-tip small">
                <strong>Lỗi hay gặp:</strong> {tech.mistakes.join(' ')}
              </div>
            )}
            <StepNav back={<IconButton onClick={() => go(cur - 1)} icon="arrow_back" label={cur === 1 ? 'Về phần chuẩn bị' : `Về bước ${cur - 1}`} />}>
              <button type="button" className="btn" onClick={() => finish(cur)}>{cur === total ? 'Hoàn tất' : 'Xong bước này'} <Icon name={cur === total ? 'check_circle' : 'arrow_forward'} /></button>
            </StepNav>
          </div>
        ) : (
          <div className="card make-card">
            <div className="make-eyebrow">{allDone ? 'Hoàn tất' : 'Kết thúc'}</div>
            <h2 className="mt-0">{allDone ? 'Bạn đã làm xong mẻ này' : 'Còn bước chưa đánh dấu xong'}</h2>
            <p className="small">Dán nhãn ngày làm, để riêng một mẫu nhỏ theo dõi 2–4 tuần và thử trên vùng da nhỏ 24–48 giờ trước khi dùng thường xuyên.</p>
            {props.canLog ? (
              <form action={logMake} className="make-log">
                <input type="hidden" name="slug" value={props.slug} />
                <input type="hidden" name="recipe_id" value={props.recipeId} />
                <input type="hidden" name="batch_g" value={batch} />
                <input type="hidden" name="open" value="batch" />
                <h3 className="mt-0">Ghi lại mẻ {vn(batch)} g</h3>
                {props.containsWater && (
                  <label className="small">pH đo được{props.phRange && <span className="muted"> (mục tiêu {vn(props.phRange[0])}–{vn(props.phRange[1])})</span>}<br />
                    <input name="ph_measured" inputMode="decimal" placeholder="ví dụ 5,5" />
                  </label>
                )}
                <label className="small">Ghi chú (kết cấu, màu, mùi, điều chỉnh)<br />
                  <textarea name="note" rows={3} maxLength={1000} className="w-full" />
                </label>
                {props.sources && props.sources.length > 0 && (
                  <fieldset className="plain-fieldset make-src">
                    <legend className="small"><strong>Nguồn riêng dùng trong mẻ này</strong></legend>
                    {props.sources.map((s) => (
                      <label key={s.ingredientId} className="small row">
                        <input type="checkbox" name={`src_${s.ingredientId}`} value={s.sourceId} defaultChecked />
                        {s.ingredientName}: {s.sourceName}{s.testing && <span className="muted"> (đang thử)</span>}
                      </label>
                    ))}
                    <p className="small muted m-0">Bỏ chọn nếu lần này bạn dùng hàng mua. Mẻ có ghi nguồn mới so sánh được nguồn riêng với hàng mua.</p>
                  </fieldset>
                )}
                <label className="small row"><input type="checkbox" name="deduct" value="1" /> Trừ lượng nguyên liệu đã dùng khỏi tủ nguyên liệu</label>
                <fieldset className="plain-fieldset make-stab">
                  <label className="small row"><input type="checkbox" name="stab" value="1" defaultChecked={props.containsWater} /> Chia mẻ để thử ổn định nhanh</label>
                  <p className="small muted m-0">Chia vài lọ nhỏ (15–30 g), mỗi lọ một điều kiện. Trang mẻ sẽ nhắc ngày kiểm tra và đưa kết luận.</p>
                  <div className="check-chips roomy">
                    {SAMPLE_CODES.map((c) => (
                      <label key={c} className="check-chip" title={SAMPLES[c].how}>
                        <input type="checkbox" name={`s_${c}`} defaultChecked={DEFAULT_CODES.includes(c)} /><span>{c} · {SAMPLES[c].name}</span>
                      </label>
                    ))}
                  </div>
                  <label className="small">Khối lượng mỗi lọ (g, không bắt buộc) <input name="stab_weight" inputMode="decimal" className="input-xs" placeholder="20" /></label>
                </fieldset>
                <StepNav back={backEnd}>
                  {toPif ? (
                    <>
                      <button className="btn secondary" type="submit">Chỉ ghi mẻ</button>
                      <button className="btn" type="submit" name="next" value="pif">Ghi mẻ và sang hồ sơ <Icon name="arrow_forward" /></button>
                    </>
                  ) : <button className="btn" type="submit">Ghi mẻ này</button>}
                </StepNav>
                {toPif && <p className="small m-0 end-text"><Link href={toPif}>Sang hồ sơ sản phẩm, không ghi mẻ</Link></p>}
              </form>
            ) : (
              <>
                <p className="small muted m-0">Ghi lại mẻ mở khi công thức đã xuất bản và bạn đã đăng nhập.</p>
                <StepNav back={backEnd}>
                  {toPif && <Link className="btn" href={toPif}>Sang hồ sơ sản phẩm <Icon name="arrow_forward" /></Link>}
                </StepNav>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

const NAMES: Record<string, string> = {
  eq_scale: 'Cân 0,01 g', eq_beaker: 'Cốc chịu nhiệt', eq_water_bath: 'Nồi cách thuỷ', eq_thermometer: 'Nhiệt kế', eq_ph_meter: 'Bút đo pH',
  eq_pipette: 'Pipet', eq_hand_mixer: 'Máy đánh trứng', eq_spatula: 'Spatula', eq_stick_blender: 'Máy xay cầm tay', eq_jars: 'Chai, hũ',
  eq_goggles: 'Kính bảo hộ', eq_gloves: 'Găng tay nitrile', eq_mask: 'Khẩu trang', eq_ethanol70: 'Cồn 70%',
}
