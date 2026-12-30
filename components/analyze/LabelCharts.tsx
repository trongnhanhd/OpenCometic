import Link from '@/components/Link'
import Icon, { type IconName } from '@/components/Icon'
import { SENSORY, absorption, fmt, sensory, structure, type OptInput } from '@/lib/optimize'
import { DEFAULT_CTX, bandsFor, ctxText } from '@/lib/optimize-ctx'
import { allFindings, sortFindings, structureLinks, suggestions, type Catalog } from '@/lib/optimize-plan'
import { KIND, interactionGrid, interactionSummary, interactions, type Kind } from '@/lib/interactions'
import { SensoryChart, StructureChart } from '@/components/optimize/OptimizeCharts'

const LEVEL = {
  serious: { icon: 'error', label: 'Cần sửa', cls: 'sev-serious' },
  warning: { icon: 'warning', label: 'Nên sửa', cls: 'sev-warning' },
  info: { icon: 'lightbulb', label: 'Gợi ý', cls: 'sev-info' },
  good: { icon: 'check_circle', label: 'Đạt', cls: 'sev-good' },
} as const
const KIND_ICON: Record<Kind, IconName> = { support: 'check_circle', needs: 'help', clash: 'close' }

/**
 * Phần biểu đồ của trang phân tích thành phần: cấu trúc của nhãn, kết cấu dự đoán,
 * ma trận tương tác giữa các chất, và những gì nên đổi nếu tự làm bản của mình.
 */
export default function LabelCharts({ inp, coverage, cat, labHref }: { inp: OptInput; coverage: number; cat: Catalog; labHref: string | null }) {
  const ctx = DEFAULT_CTX
  const st = structure(inp)
  const sens = sensory(inp)
  const { bands, notes } = bandsFor(ctx)
  const rows = SENSORY.map((s) => ({
    key: s.key, label: s.label, hint: s.hint, value: sens[s.key], target: bands[s.key] ?? null,
    drivers: sens.drivers[s.key] ?? [], parts: sens.parts[s.key],
  }))
  const pairs = interactions(inp)
  const grid = interactionGrid(inp, pairs)
  const no = new Map(grid.items.map((it, i) => [it.id, i + 1]))
  const abs = absorption(inp)
  const findings = sortFindings(allFindings(inp, ctx)).filter((f) => f.level !== 'good').slice(0, 8)
  const sugg = suggestions(inp, ctx, cat).slice(0, 6)

  return (
    <div className="label-charts">
      <div className="section-head"><h2>Cấu trúc và tương tác</h2><span className="count-pill">{st.form}</span></div>
      <p className="muted small">
        Dựng từ tỷ lệ ước lượng ở trên, nên đây là hình dung về sản phẩm chứ không phải công thức thật.
        Nhận ra {coverage}% khối lượng trong thư viện nguyên liệu.
      </p>

      <StructureChart data={st} links={structureLinks(inp)} />

      {coverage >= 50 ? (
        <SensoryChart rows={rows} goalLabel={ctxText(ctx)} notes={notes.map((n) => n.text)} />
      ) : (
        <p className="notice small">
          <Icon name="lightbulb" /> <span>Mới nhận ra {coverage}% khối lượng trong thư viện nên chưa đoán được kết cấu. Phần cấu trúc ở trên vẫn dùng được.</span>
        </p>
      )}

      <h3 className="analyze-h3" id="tuong-tac">Tương tác giữa các chất</h3>
      <p className="muted small">{interactionSummary(pairs)} Ô trong lưới là một cặp: bấm giữ hoặc trỏ chuột để xem lý do.</p>

      {grid.items.length > 0 && (
        <>
          <div className="imx" role="table" aria-label="Lưới tương tác giữa các chất" style={{ '--imx-n': grid.items.length } as React.CSSProperties}>
            <div className="imx-row imx-head" role="row">
              <span role="columnheader" />
              {grid.items.map((it, i) => <span key={it.id} role="columnheader" title={it.name}>{i + 1}</span>)}
            </div>
            {grid.items.map((a) => (
              <div className="imx-row" role="row" key={a.id}>
                <span className="imx-name" role="rowheader"><span className="rt-no">{no.get(a.id)}</span> {a.name}</span>
                {grid.items.map((b) => {
                  if (a.id === b.id) return <span key={b.id} className="imx-cell imx-self" role="cell" aria-hidden="true" />
                  const c = grid.cell(a.id, b.id)
                  if (!c) return <span key={b.id} className="imx-cell" role="cell" />
                  return (
                    <span key={b.id} className={`imx-cell imx-${c.kind}`} role="cell" title={`${a.name} và ${b.name} · ${KIND[c.kind].label}: ${c.text}`}>
                      <Icon name={KIND_ICON[c.kind]} />
                      <span className="sr-only">{KIND[c.kind].label}</span>
                    </span>
                  )
                })}
              </div>
            ))}
          </div>
          <ul className="imx-key">
            {(Object.keys(KIND) as Kind[]).map((k) => (
              <li key={k} className={`imx-${k}`}><Icon name={KIND_ICON[k]} /> {KIND[k].label} <span className="muted">· {KIND[k].hint.toLowerCase()}</span></li>
            ))}
          </ul>
          <ul className="imx-list small">
            {pairs.map((p, i) => (
              <li key={i} className={`imx-${p.kind}`}>
                <Icon name={KIND_ICON[p.kind]} />
                <span>
                  <strong className="mono">{no.get(p.a) ?? '·'}–{no.get(p.b) ?? '·'}</strong> {p.text}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {abs.actives.length > 0 && (
        <>
          <h3 className="analyze-h3" id="tham">Hoạt chất vào da đến đâu</h3>
          <ul className="small tight-list">
            {abs.actives.map((a) => (
              <li key={a.id}>
                <strong>{a.name} {fmt(a.pct)}%</strong>
                {a.index != null && <span className="mono"> · vào da {a.index}/100</span>}
                <span className="muted"> · {a.verdict.toLowerCase()}</span>
              </li>
            ))}
          </ul>
          <p className="muted small">Ước lượng theo khối lượng phân tử và độ tan trong dầu của từng chất, với tỷ lệ đoán từ nhãn.</p>
        </>
      )}

      {(findings.length > 0 || sugg.length > 0) && (
        <>
          <h3 className="analyze-h3" id="cai-tien">Nếu bạn tự làm bản của mình</h3>
          {findings.length > 0 && (
            <ul className="opt-check-list">
              {findings.map((f) => (
                <li key={f.id} className={LEVEL[f.level].cls}>
                  <span className="opt-badge"><Icon name={LEVEL[f.level].icon} /> {LEVEL[f.level].label}</span>
                  <div>
                    <strong className="small">{f.role}</strong>
                    <p className="small mt-0 mb-0">{f.text}{f.fix && <> <span className="muted"><Icon name="arrow_forward" /> {f.fix}</span></>}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {sugg.length > 0 && (
            <p className="small m-xs"><strong>Có thể chỉnh:</strong> {sugg.map((x) => x.title.toLowerCase()).join('; ')}.</p>
          )}
          {labHref && (
            <p className="small m-0"><Link className="btn small" href={labHref}><Icon name="science" /> Mở bản ước lượng trong phòng pha chế</Link></p>
          )}
        </>
      )}
    </div>
  )
}
