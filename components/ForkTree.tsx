import Link from '@/components/Link'
import type { ForkNode, ForkTree as Tree } from '@/lib/recipes'
import { RECIPE_STATUS, label } from '@/lib/labels'

function Node({ n, currentId, currentSlug }: { n: ForkNode; currentId: string; currentSlug: string }) {
  const current = n.id === currentId
  const title = n.is_new_version ? `Phiên bản ${n.version}` : n.title_vi
  return (
    <li>
      <span className={current ? 'fork-current' : undefined}>
        {current ? <strong>{title}</strong> : <Link href={`/recipes/${n.slug}`}>{title}</Link>}
        <span className="muted small">
          {' '}– {n.author_display}
          {!n.is_new_version && n.version > 1 && ` · phiên bản ${n.version}`}
          {n.status !== 'published' && ` · ${n.status === 'archived' ? 'đã có phiên bản mới' : label(RECIPE_STATUS, n.status)}`}
          {current && ' · bạn đang xem'}
        </span>
        {!current && <> · <Link className="small" href={`/recipes/${currentSlug}/compare?with=${n.slug}`}>so sánh</Link></>}
      </span>
      {n.children.length > 0 && (
        <ul>
          {n.children.map((c) => <Node key={c.id} n={c} currentId={currentId} currentSlug={currentSlug} />)}
        </ul>
      )}
    </li>
  )
}

/** Cây phái sinh: bản gốc, các bản phái sinh và phiên bản mới, đánh dấu công thức đang xem. */
export default function ForkTree({ tree, currentId, currentSlug }: { tree: Tree; currentId: string; currentSlug: string }) {
  const forks = tree.size - 1
  return (
    <section id="cay-phai-sinh" className="fork-tree">
      <h2>Cây phái sinh</h2>
      <p className="muted small">
        {forks} bản phái sinh và phiên bản liên quan tới công thức gốc. Mỗi bản phái sinh ghi nguồn bản trước nó theo giấy phép. Bấm “so sánh” để xem thành phần, tỷ lệ và quy trình khác công thức đang xem thế nào.
        {tree.truncated && ' Cây quá lớn nên chỉ hiện một phần.'}
      </p>
      <ul className="fork-root">
        <Node n={tree.root} currentId={currentId} currentSlug={currentSlug} />
      </ul>
    </section>
  )
}
