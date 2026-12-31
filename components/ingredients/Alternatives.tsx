import AutoSubmitSelect from '@/components/AutoSubmitSelect'
import Empty from '@/components/Empty'
import Icon, { type IconName } from '@/components/Icon'
import Link from '@/components/Link'
import { ShowMore } from '@/components/NavIcon'
import Form from 'next/form'
import { ALL_CRITS, CRIT_MAX, critLabel, critsOf, findAlternatives, gradeOf, moveCrit, partText, prioParam, readPrio, type Alternative, type Versus } from '@/lib/alternatives'
import type { ApprovedIngredient } from '@/lib/approved-ingredients'
import { loadCatalogFunctions, withExtraFns } from '@/lib/catalog-functions'
import { EXTRA_FUNCTION, doseRange } from '@/lib/ingredients'
import { inciKey } from '@/lib/propose-suggest'
import { readAll } from '@/lib/read-all'
import { sharedCache } from '@/lib/shared-cache'
import { PRICE_STAT_SELECT, cheapestByIngredient, per100g, type PriceStat } from '@/lib/suppliers'
import { createPublicClient } from '@/lib/supabase/server'

const PAGE = 8
const PHASE: Record<string, string> = { water: 'pha nước', cool_down: 'pha nguội', oil: 'pha dầu', solid: 'chất rắn' }
const SHOW_MAX = 80
const LOOK: Record<Versus, { icon: IconName; cls: string }> = {
  better: { icon: 'arrow_upward', cls: 'up' },
  equal: { icon: 'check', cls: 'up' },
  same: { icon: 'check', cls: '' },
  worse: { icon: 'arrow_downward', cls: 'down' },
  none: { icon: 'close', cls: 'down' },
}

function VerdictChip({ a }: { a: Alternative }) {
  // Có rủi ro hơn ô 1 thì không gọi là tốt hơn hay tương đương, chỉ nói đạt mấy chức năng
  if (a.danger || a.harsher) return <span className="chip">Đạt {a.met}/{a.parts.length} chức năng</span>
  if (a.verdict === 'better') return <span className="chip mint">Tốt hơn</span>
  if (a.verdict === 'equal') return <span className="chip mint">Tương đương</span>
  if (a.verdict === 'same') return <span className="chip">Cùng chức năng</span>
  return <span className="chip">Đạt {a.met}/{a.parts.length} chức năng</span>
}

/** Mã các chất có cảnh báo mức nguy hiểm đã duyệt. Lỗi thì ném ra để không lưu đệm danh sách thiếu */
const loadDanger = sharedCache(async (): Promise<string[]> => {
  const { data, error } = await readAll<{ target_id: string }>((a, b) => createPublicClient().from('safety_warnings').select('target_id').eq('scope', 'ingredient').eq('status', 'approved').eq('severity', 'danger').order('id').range(a, b))
  if (error) throw error
  return data.map((w) => w.target_id)
}, ['danger-ingredients'], { revalidate: 3600, tags: ['ingredients'] })

/** Chất ngang hoặc hơn chất ở ô 1, theo các chức năng người dùng xếp thứ tự ưu tiên */
export default async function Alternatives({ baseId, library, chosen, max, prio, add, show, link }: {
  baseId: string
  library: ApprovedIngredient[]
  /** các chất đang ở trong ô, để đánh dấu và để biết còn chỗ không */
  chosen: string[]
  max: number
  /** thứ tự ưu tiên trên địa chỉ trang */
  prio?: string
  /** chức năng vừa chọn thêm */
  add?: string
  show: number
  /** địa chỉ trang với danh sách chất, thứ tự ưu tiên và số dòng đang hiện */
  link: (ids: string[], prio: string, show?: number) => string
}) {
  const rows = await withExtraFns(library, Object.keys(EXTRA_FUNCTION))
  // Hạng phổ biến chỉ để xếp các chất bằng điểm: đọc lỗi thì bỏ qua
  const rank = new Map((await loadCatalogFunctions().catch(() => [])).map((c) => [c.inci_key, c.popularity_rank]))
  const danger = await loadDanger().then((x) => new Set(x), (e) => { console.error(e); return null })
  const ranked = rows.map((i) => ({ ...i, danger: danger?.has(i.id), rank: rank.get(inciKey(i.inci_name)) }))
  const base = ranked.find((i) => i.id === baseId)
  if (!base) return null

  const { crits, custom } = readPrio(prio, base, add)
  const own = critsOf(base)
  const all = findAlternatives(base, ranked, crits)
  const count = Math.min(SHOW_MAX, Math.max(PAGE, Math.floor(show) || PAGE))
  const list = all.slice(0, count)
  const { data: priceData } = list.length ? await createPublicClient().from('supplier_price_stats').select(PRICE_STAT_SELECT).in('ingredient_id', list.map((a) => a.ing.id)) : { data: [] }
  const price = cheapestByIngredient((priceData ?? []) as PriceStat[])

  const now = prioParam(base.id, crits)
  const to = (next: string[]) => link(chosen, prioParam(base.id, next))
  const more = own.filter((c) => !crits.includes(c))
  const others = ALL_CRITS.filter((c) => !crits.includes(c) && !own.includes(c))
  const step = (at: number, by: -1 | 1) => {
    const text = `Đưa ${critLabel(crits[at])} ${by < 0 ? 'lên' : 'xuống'} một bậc`
    const next = moveCrit(crits, at, by)
    return next === crits
      ? <span className="icon-btn off" aria-hidden="true" />
      : <Link className="icon-btn" href={to(next)} scroll={false} title={text} aria-label={text}><Icon name={by < 0 ? 'arrow_upward' : 'arrow_downward'} /></Link>
  }

  return (
    <details className="card alt-box" id="goi-y-thay-the" open={chosen.length < 2 || !!prio || !!add}>
      <summary><h2>Gợi ý thay cho {base.name_vi}</h2></summary>
      <p className="small muted mt-s">{crits.length
        ? <>Trang tìm các chất ngang hoặc hơn {base.name_vi} ở chức năng số 1, rồi xét tiếp các chức năng sau. Đổi thứ tự hoặc thêm chức năng bạn cần, danh sách tự đổi theo.</>
        : <>Thư viện chưa ghi chức năng cụ thể của {base.name_vi}. Chọn chức năng bạn cần để trang tìm chất có chức năng đó.</>}</p>
      <div className="alt-prio">
        {crits.length > 0 && (
          <ol aria-label="Chức năng so sánh, ưu tiên từ cao đến thấp">
            {crits.map((c, k) => {
              const g = gradeOf(base, c)
              return (
                <li key={c}>
                  <span className="alt-no" aria-hidden="true">{k + 1}</span>
                  <span className="alt-name"><strong>{critLabel(c)}</strong> <span className="small muted">{!g ? 'ô 1 không có' : g.value === null ? 'ô 1 chưa có số liệu' : `ô 1: ${g.detail ?? `${g.value}/100`}`}</span></span>
                  {step(k, -1)}
                  {step(k, 1)}
                  {crits.length > 1 && <Link className="icon-btn" href={to(crits.filter((x) => x !== c))} scroll={false} title={`Bỏ ${critLabel(c)}`} aria-label={`Bỏ ${critLabel(c)}`}><Icon name="close" /></Link>}
                </li>
              )
            })}
          </ol>
        )}
        <div className="cmp-fn-bar">
          {crits.length < CRIT_MAX && (
            <Form action="/ingredients/compare" scroll={false} prefetch={false}>
              {chosen.map((id) => <input key={id} type="hidden" name="id" value={id} />)}
              {crits.length > 0 && <input type="hidden" name="uu" value={now} />}
              <AutoSubmitSelect key={now} className="pick" name="them" aria-label="Thêm chức năng để so sánh">
                <option value="">Thêm chức năng…</option>
                {more.length > 0 && <optgroup label={`Của ${base.name_vi}`}>{more.map((c) => <option key={c} value={c}>{critLabel(c)}</option>)}</optgroup>}
                <optgroup label="Chức năng khác">{others.map((c) => <option key={c} value={c}>{critLabel(c)}</option>)}</optgroup>
              </AutoSubmitSelect>
              <noscript><button className="btn secondary small" type="submit">Thêm chức năng</button></noscript>
            </Form>
          )}
          {custom && own.length > 0 && <Link className="small" href={to(readPrio(undefined, base).crits)} scroll={false}>Về thứ tự ban đầu</Link>}
        </div>
      </div>
      {crits.length > 0 && (list.length ? (
        <>
          <div className="table-wrap data-table alt-table">
            <table>
              <thead><tr><th>Nguyên liệu</th><th>So với {base.name_vi}</th><th className="num">Liều dùng</th><th className="num">Giá/100 g</th><th><span className="sr-only">Chọn để so sánh</span></th></tr></thead>
              <tbody>
                {list.map((a) => {
                  const i = a.ing
                  const on = chosen.includes(i.id)
                  const c = price.get(i.id)
                  return (
                    <tr key={i.id} className={on ? 'in-tray' : undefined}>
                      <td>
                        <Link className="row-title" href={`/ingredients/${i.id}`}>{i.name_vi}</Link>
                        <div className="row-sub">{i.inci_name}</div>
                        <div className="alt-notes">
                          <VerdictChip a={a} />
                          {i.danger && <span className="chip danger">Có cảnh báo nguy hiểm</span>}
                          {a.harsher && <span className="chip danger">Dễ kích ứng hơn</span>}
                          {a.otherPhase && <span className="chip warn">Khác pha: {PHASE[i.phase_hint!] ?? i.phase_hint}</span>}
                        </div>
                      </td>
                      <td>
                        <ul className="alt-parts">
                          {a.parts.map((p) => <li key={p.crit} className={LOOK[p.vs].cls}><Icon name={LOOK[p.vs].icon} /><span><strong>{critLabel(p.crit)}</strong>: {partText(p)}</span></li>)}
                        </ul>
                      </td>
                      <td className="num" data-label="Liều dùng">{doseRange(i.typical_use_min, i.typical_use_max) || <Empty />}</td>
                      <td className="num" data-label="Giá/100 g">{c ? <span className="mono">{per100g(c.vndPerG)}</span> : <Empty />}</td>
                      <td className="tray-cell">
                        {on ? <Link className="btn secondary small on hold-l" href={link(chosen.filter((x) => x !== i.id), now, count)} scroll={false} aria-label={`Bỏ ${i.name_vi} khỏi so sánh`}><Icon name="check" /> Đang so sánh</Link>
                          : chosen.length < max ? <Link className="btn secondary small hold-l" href={link([...chosen, i.id], now, count)} scroll={false} aria-label={`Thêm ${i.name_vi} vào so sánh`}><Icon name="add" /> So sánh</Link>
                            : <span className="tiny muted">Đủ {max} chất</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {all.length > count && count < SHOW_MAX && <ShowMore noun="chất" left={all.length - count} href={link(chosen, now, count + PAGE)} />}
          {chosen.length >= 2 && <p className="m-0 mt-s"><a className="btn secondary small" href="#bang-so-sanh"><Icon name="compare_arrows" /> Xem bảng so sánh {chosen.length} nguyên liệu</a></p>}
          <p className="small muted mt-s mb-0">Điểm trên 100 nói nghiên cứu về công dụng đó chắc đến đâu, không phải tác dụng mạnh đến đâu. Chênh dưới 10 điểm coi như ngang. “Cùng chức năng” là chưa đủ số liệu để nói hơn kém.{!danger && ' Hiện chưa tải được cảnh báo an toàn, hãy xem trang từng chất trước khi dùng.'}</p>
        </>
      ) : <p className="m-0 mt-s">Chưa tìm thấy chất nào ngang hoặc hơn {base.name_vi} về {critLabel(crits[0]).toLowerCase()}. Đưa chức năng khác lên số 1 để tìm tiếp.</p>)}
    </details>
  )
}
