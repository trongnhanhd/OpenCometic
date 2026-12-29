import Link from '@/components/Link'
import Icon, { type IconName } from '@/components/Icon'
import { KNOT_LABEL, pageHref, pageName, type Knot, type KnotKind } from '@/lib/ux-insight'

const ICON: Record<KnotKind, IconName> = {
  goal: 'flag', exit: 'arrow_forward', off: 'lock', dead: 'error', rage: 'warning', form: 'edit', error: 'error', wall: 'lock',
  back: 'replay', slow: 'monitoring', empty: 'search', zoom: 'visibility', missing: 'warning',
}
/** Số nút thắt hiện ngay; phần còn lại gập lại để không loãng */
const TOP = 6

function Card({ k, no, link, known }: { k: Knot; no: number; link?: (page: string) => string; known: Set<string> }) {
  const href = pageHref(k.page)
  return (
    <li className="card ux-knot">
      <span className="ux-no" aria-hidden="true">{no}</span>
      <div className="stack">
        <h3 className="m-0">{k.title}</h3>
        <p className="m-0 small"><span className="chip"><Icon name={ICON[k.kind]} /> {KNOT_LABEL[k.kind]}</span> {k.proof}</p>
        <p className="m-0 ux-fix"><strong>Hướng sửa:</strong> {k.fix}</p>
        {(link || href) && (
          <p className="m-0 small row-actions">
            {link && known.has(k.page) && <Link href={link(k.page)}>Xem số liệu của {pageName(k.page).toLowerCase()}</Link>}
            {href && <Link href={href} target="_blank">Mở trang để nhìn tận mắt</Link>}
          </p>
        )}
      </div>
    </li>
  )
}

/** Những chỗ cần gỡ trước, nặng nhất đứng đầu */
export default function UxKnots({ knots, link, known, title = 'Nút thắt cần gỡ trước' }: { knots: Knot[]; link?: (page: string) => string; known: Set<string>; title?: string }) {
  const [top, rest] = [knots.slice(0, TOP), knots.slice(TOP)]
  return (
    <section aria-labelledby="nut-that">
      <div className="section-head"><h2 id="nut-that">{title}</h2>{knots.length > 0 && <span className="count-pill">{knots.length} chỗ</span>}</div>
      {knots.length === 0 ? <p className="muted">Chưa thấy chỗ nào vướng rõ rệt. Mỗi chỗ cần ít nhất ba lượt gặp mới được nêu ở đây.</p> : (
        <>
          <p className="small muted m-0">Xếp theo số lượt gặp nhân với mức cản trở. Hướng sửa là gợi ý theo loại vướng, bạn nên mở trang ra xem trước khi quyết.</p>
          <ol className="ux-knots">{top.map((k, i) => <Card key={k.id} k={k} no={i + 1} link={link} known={known} />)}</ol>
          {rest.length > 0 && (
            <details>
              <summary>Xem {rest.length} chỗ nhẹ hơn</summary>
              <ol className="ux-knots" start={TOP + 1}>{rest.map((k, i) => <Card key={k.id} k={k} no={TOP + i + 1} link={link} known={known} />)}</ol>
            </details>
          )}
        </>
      )}
    </section>
  )
}
