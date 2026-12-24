import { CONFLICT_FIX, type skinConflicts } from '@/lib/skin-research'

/** Xung đột hoạt chất theo làn da: cặp không pha chung, chất nên loại, chất cần thận trọng */
export default function ConflictList({ c }: { c: ReturnType<typeof skinConflicts> }) {
  return (
    <div className="conflicts small">
      {c.excluded.length > 0 && <><h4>Không hợp với da bạn</h4>
        <ul>{c.excluded.map((x) => <li key={x.active.id}><strong>{x.active.name}</strong>: {x.reason.charAt(0).toLowerCase() + x.reason.slice(1)}.</li>)}</ul></>}
      {c.pairs.length > 0 && <><h4>Không pha chung một sản phẩm</h4>
        <ul>{c.pairs.map((x) => <li key={x.a.id + x.b.id}><strong>{x.a.name} + {x.b.name}</strong>{x.mine && <span className="chip mint">thuộc mục tiêu của bạn</span>}<br />{x.why}</li>)}</ul>
        <p>{CONFLICT_FIX}</p></>}
      {c.caution.length > 0 && <><h4>Dùng thận trọng</h4>
        <ul>{c.caution.map((x) => <li key={x.active.id}><strong>{x.active.name}</strong>: {x.reason}.</li>)}</ul></>}
    </div>
  )
}
