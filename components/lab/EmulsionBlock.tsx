'use client'

/**
 * Khối "Pha" trong phòng pha chế: HLB cần của pha dầu, HLB hiện tại của chất nhũ hoá, gợi ý cặp nhũ hoá,
 * và lượng chất bảo quản bị pha dầu "giữ lại". Chỉ hiện khi công thức có cả nước và dầu.
 */
import Term from '@/components/Term'
import { blendHlb, KIND_VI, preservativeDose, requiredHlb, suggestPairs, type HlbItem } from '@/lib/hlb'
import type { LabData, Merged, ProductType } from '@/lib/lab'

const vn = (x: number, d = 2) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const r2 = (x: number) => Math.round(x * 100) / 100

export default function EmulsionBlock({ items, data, pt, onApply }: {
  items: Merged[]
  data: LabData
  pt: ProductType
  onApply: (list: { id: string; pct: number }[]) => void
}) {
  const hlb = data.hlb ?? {}
  const list: HlbItem[] = items.map((m) => ({ id: m.ing.id, name: m.ing.name_vi, pct: m.pct, functions: m.ing.functions, phase_hint: m.ing.phase_hint, info: hlb[m.ing.id] ?? null }))
  const req = requiredHlb(list)
  const water = items.find((m) => m.ing.id === 'ing_aqua')
  if (!water || req.oilPct <= 0) return null

  const blend = blendHlb(list)
  const target = req.value
  const inRange = target != null && blend.value != null && Math.abs(blend.value - target) <= 1
  // Lượng nhũ hoá gợi ý: giữ lượng đang dùng, hoặc khoảng 22% pha dầu (tối thiểu 1%)
  const emTotal = blend.pct > 0 ? blend.pct : Math.max(1, Math.round(req.oilPct * 0.22 * 10) / 10)
  const library = data.ingredients.filter((i) => hlb[i.id]).map((i) => ({ id: i.id, name: i.name_vi, info: hlb[i.id] }))
  const present = items.map((m) => m.ing.id)
  const pairs = target != null && !inRange ? suggestPairs(target, emTotal, library, present) : []

  const applyPair = (p: (typeof pairs)[number]) => {
    const calcIds = new Set(list.filter((i) => i.functions.includes('emulsifier') && !blend.nonHlb.includes(i)).map((i) => i.id))
    const kept = items.filter((m) => !calcIds.has(m.ing.id) && m.ing.id !== p.low.id && m.ing.id !== p.high.id)
    const before = items.reduce((s, m) => s + m.pct, 0)
    const added = p.low.pct + p.high.pct
    const keptTotal = kept.reduce((s, m) => s + m.pct, 0)
    // Giữ tổng như cũ bằng cách bù trừ vào nước
    const next = kept.map((m) => ({ id: m.ing.id, pct: m.ing.id === 'ing_aqua' ? Math.max(0, r2(m.pct + before - keptTotal - added)) : m.pct }))
    const at = next.findIndex((r) => r.id === 'ing_aqua') + 1
    next.splice(at, 0, { id: p.low.id, pct: p.low.pct }, { id: p.high.id, pct: p.high.pct })
    onApply(next)
  }

  // Chất bảo quản có hệ số phân bố
  const waterPct = items.reduce((s, m) => s + m.pct, 0) - req.oilPct
  const preservatives = list
    .filter((i) => i.info?.partition_k != null)
    .map((i) => {
      const lim = data.limits.filter((l) => l.ingredient_id === i.id && (l.product_type === 'all' || l.product_type === pt)).map((l) => l.max_pct)
      return { item: i, dose: preservativeDose(i.pct, i.info!.partition_k!, req.oilPct, waterPct, lim.length ? Math.min(...lim) : null) }
    })
    .filter((x) => x.dose)

  return (
    <section className="card lab-emulsion" id="pha">
      <h3>Pha dầu và nước</h3>
      <dl className="emul-stats">
        <div>
          <dt>Pha dầu</dt>
          <dd><strong>{vn(req.oilPct)}%</strong></dd>
        </div>
        <div>
          <dt><Term k="hlb_can">HLB cần</Term></dt>
          <dd>{target != null ? <><strong>{vn(target, 1)}</strong> <span className="muted small">(khoảng {vn(target - 1, 1)}–{vn(target + 1, 1)})</span></> : <span className="muted">chưa đủ dữ liệu</span>}</dd>
        </div>
        <div>
          <dt><Term k="hlb">HLB chất nhũ hoá</Term></dt>
          <dd>
            {blend.value != null ? <strong>{vn(blend.value, 1)}</strong> : <span className="muted">chưa có</span>}
            {blend.value != null && target != null && (
              <span className={`small ${inRange ? 'ok-text' : 'warn-text'}`}> {inRange ? '✓ khớp' : blend.value < target ? '▼ thấp hơn cần' : '▲ cao hơn cần'}</span>
            )}
          </dd>
        </div>
      </dl>
      {req.missing.length > 0 && (
        <p className="small muted">Chưa có HLB cần cho {req.missing.join(', ')} ({Math.round((1 - req.coverage) * 100)}% pha dầu); HLB cần chỉ tính trên phần còn lại.</p>
      )}
      {blend.nonHlb.map((i) => (
        <p key={i.id} className="small">
          <strong>{i.name}</strong>{i.info ? ` (${KIND_VI[i.info.kind].toLowerCase()})` : ''}: không tính theo HLB, dùng theo liều nhà sản xuất khuyến nghị.
        </p>
      ))}

      {pairs.length > 0 && (
        <>
          <h4>Cặp nhũ hoá gợi ý cho HLB {vn(target!, 1)}, tổng {vn(emTotal)}%</h4>
          <ul className="emul-pairs">
            {pairs.map((p) => (
              <li key={`${p.low.id}-${p.high.id}`}>
                <span>
                  {p.low.name} <span className="muted small">HLB {vn(p.low.hlb, 1)}</span> <strong>{vn(p.low.pct)}%</strong>
                  {' + '}
                  {p.high.name} <span className="muted small">HLB {vn(p.high.hlb, 1)}</span> <strong>{vn(p.high.pct)}%</strong>
                </span>
                <button type="button" className="btn small secondary" onClick={() => applyPair(p)}>Dùng cặp này</button>
              </li>
            ))}
          </ul>
          <p className="small muted">Thay chất nhũ hoá tính theo HLB đang có bằng cặp đã chọn và bù trừ vào nước để tổng không đổi.</p>
        </>
      )}

      {preservatives.length > 0 && (
        <>
          <h4>Chất bảo quản khi có pha dầu</h4>
          <ul className="emul-pres">
            {preservatives.map(({ item, dose }) => (
              <li key={item.id}>
                <strong>{item.name} {vn(item.pct)}%</strong>: trường hợp xấu nhất khoảng <strong>{dose!.lostShare}%</strong> tan sang pha dầu, pha nước còn ≈ <strong>{vn(dose!.inWater)}%</strong>.
                {' '}
                {dose!.atCap
                  ? <span className="warn-text">Không bù được bằng cách tăng liều (giới hạn {vn(dose!.capped)}%): dùng kèm chất tăng hiệu lực như ethylhexylglycerin hoặc một chất bảo quản tan trong nước, và thử hiệu lực bảo quản trước khi dùng lâu.</span>
                  : <>Để pha nước đạt {vn(item.pct)}% cần ≈ <strong>{vn(dose!.needed)}%</strong>.</>}
                {item.info?.source_url && <> <a className="small" href={item.info.source_url} target="_blank" rel="noreferrer">Nguồn log P</a></>}
              </li>
            ))}
          </ul>
          <p className="small muted">Ước lượng bất lợi nhất theo hệ số phân bố octanol/nước; dầu mỹ phẩm thường giữ ít hơn. Kết quả thật cần xác nhận bằng thử hiệu lực bảo quản (ISO 11930).</p>
        </>
      )}
      <p className="small muted">HLB theo bảng <a href="https://hlbcalc.com/materials" target="_blank" rel="noreferrer">hlbcalc.com</a>. HLB là điểm khởi đầu; luôn pha thử mẻ nhỏ và theo dõi tách lớp.</p>
    </section>
  )
}
