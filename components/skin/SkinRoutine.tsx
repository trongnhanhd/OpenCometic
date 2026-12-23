import Icon from '@/components/Icon'
import {
  DAYS, RATING, SLOT, SYMPTOM, active, bestSlot, bestTimes, daysSince, isStrong, ramp, routineNotes, trend, weekPlan,
  type CheckIn, type RoutineItem,
} from '@/lib/routine'
import { ACTIVES, type ProfileInput } from '@/lib/skin-research'
import { addRoutineItem, deleteCheckIn, deleteRoutineItem, logCheckIn, resumeRoutineItem, stopRoutineItem } from '@/app/my/skin/actions'

const LEVEL = {
  serious: { icon: 'error', label: 'Cần sửa', cls: 'sev-serious' },
  warning: { icon: 'warning', label: 'Nên sửa', cls: 'sev-warning' },
  info: { icon: 'lightbulb', label: 'Gợi ý', cls: 'sev-info' },
  good: { icon: 'check_circle', label: 'Đạt', cls: 'sev-good' },
} as const

const vnDate = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7)
const sign = (n: number) => (n > 0 ? `+${n.toString().replace('.', ',')}` : n.toString().replace('.', ','))

/** Biểu đồ điểm da theo ngày, có vạch đánh dấu ngày bắt đầu mỗi hoạt chất */
function TrendChart({ points, marks }: { points: { date: string; rating: number }[]; marks: { date: string; label: string }[] }) {
  if (points.length < 2) return null
  const day = (iso: string) => Math.floor(new Date(`${iso}T00:00:00Z`).getTime() / 86400000)
  const d0 = day(points[0].date)
  const d1 = day(points[points.length - 1].date)
  const span = Math.max(1, d1 - d0)
  const W = 320, H = 110, L = 20, R = 6, T = 10, B = 22
  const x = (iso: string) => L + ((day(iso) - d0) / span) * (W - L - R)
  const y = (r: number) => T + ((5 - r) / 4) * (H - T - B)
  const line = points.map((p) => `${x(p.date).toFixed(1)},${y(p.rating).toFixed(1)}`).join(' ')
  const inRange = marks.filter((m) => day(m.date) >= d0 && day(m.date) <= d1)
  return (
    <figure className="trend-chart m-xs">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Điểm da từ ${vnDate(points[0].date)} đến ${vnDate(points[points.length - 1].date)}`}>
        {[1, 2, 3, 4, 5].map((r) => (
          <g key={r}>
            <line x1={L} x2={W - R} y1={y(r)} y2={y(r)} className="tc-grid" />
            <text x={L - 4} y={y(r) + 3} textAnchor="end" className="tc-ax">{r}</text>
          </g>
        ))}
        {inRange.map((m, i) => (
          <g key={`${m.date}-${i}`}>
            <line x1={x(m.date)} x2={x(m.date)} y1={T} y2={H - B} className="tc-mark" />
            <text x={x(m.date) + 3} y={T + 8} className="tc-ax">{m.label}</text>
          </g>
        ))}
        <polyline points={line} className="tc-line" />
        {points.map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.rating)} r={2.6} className="tc-dot" />)}
        <text x={L} y={H - 6} className="tc-ax">{vnDate(points[0].date)}</text>
        <text x={W - R} y={H - 6} textAnchor="end" className="tc-ax">{vnDate(points[points.length - 1].date)}</text>
      </svg>
      <figcaption className="small muted">Điểm 1 rất tệ đến 5 rất tốt. Vạch đứng là ngày bắt đầu một hoạt chất.</figcaption>
    </figure>
  )
}

/**
 * Lịch dùng hoạt chất của một hồ sơ da và nhật ký theo dõi.
 *
 * Gồm: bảng tuần sáng / tối, đánh giá lịch (cặp xung khắc, tần suất, chu kỳ tăng dần),
 * danh sách đang dùng, form thêm mục, form ghi nhật ký và biểu đồ thay đổi theo thời gian.
 */
export default function SkinRoutine({
  p, profileId, items, checkIns, today,
}: { p: ProfileInput; profileId: string; items: RoutineItem[]; checkIns: CheckIn[]; today: string }) {
  const now = new Date(`${today}T00:00:00Z`)
  const live = items.filter((i) => active(i, now))
  const stopped = items.filter((i) => !active(i, now))
  const week = weekPlan(live)
  const notes = routineNotes(p, items, now)
  const t = trend(checkIns, items, now)
  const marks = items
    .filter((i) => i.ingredient_id && isStrong(i))
    .map((i) => ({ date: i.started_on, label: i.label.slice(0, 14) }))
  const suggestIds = Object.keys(ACTIVES)
  const no = new Map(live.map((i, n) => [i.id, n + 1]))

  return (
    <div className="skin-routine">
      <h3 className="aside-title" id={`lich-${profileId}`}><Icon name="calendar_month" /> Lịch dùng hoạt chất</h3>
      {live.length === 0 ? (
        <p className="small muted m-xs">
          Chưa có mục nào. Thêm hoạt chất hoặc sản phẩm đang dùng để trang xếp lịch tuần, cảnh báo cặp không nên dùng chung
          và theo dõi thay đổi của da.
        </p>
      ) : (
        <>
          <div className="routine-grid" role="table" aria-label="Lịch tuần">
            <div className="rt-head" role="row" aria-hidden="true"><span /> {DAYS.map((d) => <span key={d}>{d}</span>)}</div>
            {(['morning', 'evening'] as const).map((slot) => (
              <div className="rt-row" role="row" key={slot}>
                <span className="rt-slot" role="rowheader" title={SLOT[slot]}>
                  <Icon name={slot === 'morning' ? 'wb_sunny' : 'bedtime'} /> <span className="rt-slot-text">{SLOT[slot]}</span>
                </span>
                {week.map((d) => (
                  <span className="rt-cell" role="cell" key={d.day}>
                    {d[slot].length === 0 && <span className="rt-empty" aria-hidden="true">·</span>}
                    {d[slot].map((x, i) => (
                      <span key={`${x.item.id}-${i}`} className={`rt-chip${x.strong ? ' strong' : ''}`} title={`${x.label}${x.item.pct ? ` ${x.item.pct}%` : ''}`}>
                        <span className="rt-no">{no.get(x.item.id)}</span>
                        <span className="rt-chip-text">{x.label}</span>
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <p className="small muted m-xs">
            Lịch rải đều theo số lần mỗi tuần bạn đặt, chất mạnh tránh trùng ngày với chất xung khắc. Giữ ẩm và kem chống nắng
            dùng hằng ngày, không cần giãn.
          </p>
        </>
      )}

      {notes.length > 0 && (
        <ul className="opt-check-list">
          {notes.map((n, i) => (
            <li key={i} className={LEVEL[n.level].cls}>
              <span className="opt-badge"><Icon name={LEVEL[n.level].icon} /> {LEVEL[n.level].label}</span>
              <div><p className="small mt-0 mb-0">{n.text}{n.fix && <> <span className="muted">→ {n.fix}</span></>}</p></div>
            </li>
          ))}
        </ul>
      )}

      {live.length > 0 && (
        <ul className="rt-list">
          {live.map((it) => {
            const r = ramp(it, now)
            const days = daysSince(it.started_on, now)
            return (
              <li key={it.id}>
                <div className="rt-main">
                  <strong><span className="rt-no">{no.get(it.id)}</span> {it.label}{it.pct ? <span className="mono"> {String(it.pct).replace('.', ',')}%</span> : null}</strong>
                  <span className="small muted">
                    {SLOT[it.slot]} · {it.times_per_week >= 7 ? 'hằng ngày' : `${it.times_per_week} lần/tuần`} · đã dùng {days} ngày
                  </span>
                  {r && <span className="small">{r.now}. <span className="muted">{r.next}.</span></span>}
                  {it.note && <span className="small muted">{it.note}</span>}
                </div>
                <div className="rt-act">
                  <form action={stopRoutineItem}>
                    <input type="hidden" name="id" value={it.id} /><input type="hidden" name="profile_id" value={profileId} />
                    <button className="btn pill secondary small-btn" type="submit" title="Dừng dùng từ hôm nay"><Icon name="stop_circle" /> Dừng</button>
                  </form>
                  <form action={deleteRoutineItem}>
                    <input type="hidden" name="id" value={it.id} /><input type="hidden" name="profile_id" value={profileId} />
                    <button className="btn pill secondary small-btn danger-btn" type="submit" title="Xoá khỏi lịch"><Icon name="delete" /></button>
                  </form>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {stopped.length > 0 && (
        <details className="rt-stopped">
          <summary className="small">Đã dừng ({stopped.length})</summary>
          <ul className="rt-list">
            {stopped.map((it) => (
              <li key={it.id}>
                <div className="rt-main">
                  <strong>{it.label}</strong>
                  <span className="small muted">dùng từ {vnDate(it.started_on)} đến {it.stopped_on ? vnDate(it.stopped_on) : ''}</span>
                </div>
                <div className="rt-act">
                  <form action={resumeRoutineItem}>
                    <input type="hidden" name="id" value={it.id} /><input type="hidden" name="profile_id" value={profileId} />
                    <button className="btn pill secondary small-btn" type="submit"><Icon name="replay" /> Dùng lại</button>
                  </form>
                  <form action={deleteRoutineItem}>
                    <input type="hidden" name="id" value={it.id} /><input type="hidden" name="profile_id" value={profileId} />
                    <button className="btn pill secondary small-btn danger-btn" type="submit"><Icon name="delete" /></button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}

      <details className="rt-add">
        <summary><Icon name="add" /> Thêm hoạt chất hoặc sản phẩm</summary>
        <form action={addRoutineItem} className="rt-form">
          <input type="hidden" name="profile_id" value={profileId} />
          <label>Hoạt chất<br />
            <select name="ingredient_id" className="w-full" defaultValue="">
              <option value="">Khác (ghi tên bên dưới)</option>
              {suggestIds.map((id) => (
                <option key={id} value={id}>
                  {ACTIVES[id].name}
                  {bestSlot(id) !== 'both' ? ` · ${SLOT[bestSlot(id)].toLowerCase()}` : ''}
                  {` · nên ${bestTimes(id, p.sensitivity)} lần/tuần`}
                </option>
              ))}
            </select>
          </label>
          <label>Tên hiển thị<br />
            <input name="label" maxLength={80} className="w-full" placeholder="Ví dụ: Kem chống nắng SPF 50, Serum B5 của hãng X" />
          </label>
          <div className="rt-form-row">
            <label>Nồng độ (%)<br /><input name="pct" inputMode="decimal" className="w-full" placeholder="2" /></label>
            <label>Buổi<br />
              <select name="slot" className="w-full" defaultValue="evening">
                {(Object.keys(SLOT) as (keyof typeof SLOT)[]).map((k) => <option key={k} value={k}>{SLOT[k]}</option>)}
              </select>
            </label>
            <label>Số lần/tuần<br /><input name="times_per_week" type="number" min={1} max={14} defaultValue={3} className="w-full" /></label>
            <label>Bắt đầu<br /><input name="started_on" type="date" defaultValue={today} className="w-full" /></label>
          </div>
          <label>Ghi chú<br /><input name="note" maxLength={500} className="w-full" placeholder="Ví dụ: dùng sau bước dưỡng ẩm" /></label>
          <div><button className="btn pill" type="submit">Thêm vào lịch</button></div>
        </form>
      </details>

      <h3 className="aside-title" id={`nhat-ky-${profileId}`}><Icon name="timeline" /> Theo dõi thay đổi của da</h3>
      {t.points.length === 0 ? (
        <p className="small muted m-xs">
          Mỗi ngày ghi một dòng để nhìn được da đổi thế nào khi thêm hoặc bỏ hoạt chất. Có khoảng 7 dòng là đã thấy xu hướng.
        </p>
      ) : (
        <>
          <TrendChart points={t.points} marks={marks} />
          <p className="small m-0">
            {t.recent != null && <>Trung bình 14 ngày gần nhất <strong className="mono">{String(t.recent).replace('.', ',')}/5</strong>. </>}
            {t.delta != null && <>So với 14 ngày trước đó: <strong className="mono">{sign(t.delta)}</strong>. </>}
            {t.topSymptoms.length > 0 && <>Hay gặp: {t.topSymptoms.map((s) => `${s.label.toLowerCase()} ${s.count} lần`).join(', ')}.</>}
          </p>
          {t.effects.some((e) => e.delta != null) && (
            <ul className="small tight-list m-xs">
              {t.effects.filter((e) => e.delta != null).map((e) => (
                <li key={e.id}>
                  <strong>{e.label}</strong>: {String(e.before).replace('.', ',')} → {String(e.after).replace('.', ',')} điểm
                  trong 14 ngày sau khi bắt đầu <span className="mono">({sign(e.delta as number)})</span>
                  {(e.delta as number) <= -0.5 && <span className="muted"> · da tệ hơn, cân nhắc giảm số lần mỗi tuần</span>}
                  {(e.delta as number) >= 0.5 && <span className="muted"> · da tốt lên, giữ nguyên cách dùng</span>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <details className="rt-add">
        <summary><Icon name="add" /> Ghi nhật ký hôm nay</summary>
        <form action={logCheckIn} className="rt-form">
          <input type="hidden" name="profile_id" value={profileId} />
          <div className="rt-form-row">
            <label>Ngày<br /><input name="logged_on" type="date" defaultValue={today} max={today} className="w-full" /></label>
            <label>Tình trạng da<br />
              <select name="rating" className="w-full" defaultValue="3">
                {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} · {RATING[r]}</option>)}
              </select>
            </label>
          </div>
          <fieldset className="rt-sym">
            <legend className="small">Dấu hiệu hôm nay</legend>
            {Object.entries(SYMPTOM).map(([code, lb]) => (
              <label key={code} className="chip-check"><input type="checkbox" name="symptoms" value={code} /> {lb}</label>
            ))}
          </fieldset>
          <label>Ghi chú<br /><input name="note" maxLength={500} className="w-full" placeholder="Ví dụ: rát nhẹ sau khi dùng BHA buổi tối" /></label>
          <div><button className="btn pill" type="submit">Lưu nhật ký</button></div>
        </form>
      </details>

      {t.points.length > 0 && (
        <details className="rt-stopped">
          <summary className="small">Nhật ký đã ghi ({t.points.length})</summary>
          <ul className="rt-list">
            {[...checkIns].sort((a, b) => b.logged_on.localeCompare(a.logged_on)).slice(0, 30).map((c) => (
              <li key={c.id}>
                <div className="rt-main">
                  <strong>{vnDate(c.logged_on)} · {c.rating}/5 {RATING[c.rating]}</strong>
                  {c.symptoms.length > 0 && <span className="small muted">{c.symptoms.map((s) => SYMPTOM[s] ?? s).join(', ')}</span>}
                  {c.note && <span className="small muted">{c.note}</span>}
                </div>
                <div className="rt-act">
                  <form action={deleteCheckIn}>
                    <input type="hidden" name="id" value={c.id} /><input type="hidden" name="profile_id" value={profileId} />
                    <button className="btn pill secondary small-btn danger-btn" type="submit" title="Xoá dòng"><Icon name="delete" /></button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
