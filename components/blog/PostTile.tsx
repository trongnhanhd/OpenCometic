import Link from '@/components/Link'
import Plant from '@/components/Plant'
import Vial from '@/components/recipes/Vial'
import { GROUPS, postHref, type Post } from '@/lib/blog'
import type { Art } from '@/lib/blog/load'
import { minutes } from '@/lib/blog/markup'

/** Thẻ một bài, cùng dáng với thẻ công thức trong thư viện mở */
export default function PostTile({ post: p, art, grouped }: { post: Post; art?: Art; /** đang nằm dưới tiêu đề của nhóm nên không nhắc lại tên nhóm */ grouped?: boolean }) {
  return (
    <article className="recipe-tile blog-tile">
      <Link className="tile-pic" data-cat={art?.cat} href={postHref(p)} prefetch={false} tabIndex={-1} aria-hidden="true">{art ? <Vial layers={art.layers} plants={art.plants} shape={art.shape} /> : <Plant id="hoa-sen" />}</Link>
      <div className="tile-text">
        <p className="tile-meta">{!grouped && `${GROUPS[p.group]} · `}{minutes(p.body)} phút đọc</p>
        <h3><Link className="title" href={postHref(p)} prefetch={false}>{p.title}</Link></h3>
        <p className="tile-desc">{p.description}</p>
      </div>
    </article>
  )
}
