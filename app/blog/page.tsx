import Link from '@/components/Link'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import JsonLd from '@/components/JsonLd'
import MotionToggle from '@/components/MotionToggle'
import PostTile from '@/components/blog/PostTile'
import Vial from '@/components/recipes/Vial'
import { GROUPS, POSTS, postHref, type Group } from '@/lib/blog'
import { postArts } from '@/lib/blog/load'
import { minutes } from '@/lib/blog/markup'
import { blogLd } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Blog tự làm mỹ phẩm và hoạt chất dưỡng da',
  description: 'Bài viết về hoạt chất đang được quan tâm, cách tự làm toner, serum tại nhà, lộ trình học làm mỹ phẩm và kiến thức cho spa. Có nguồn khoa học và công thức làm theo được.',
  alternates: { canonical: '/blog' },
}

export default async function BlogPage() {
  const arts = await postArts(POSTS)
  const [top, ...rest] = POSTS
  const art = arts[top.slug]
  const groups = (Object.keys(GROUPS) as Group[]).map((key) => [key, GROUPS[key], rest.filter((p) => p.group === key)] as const).filter(([, , posts]) => posts.length)
  return (
    <>
      <JsonLd data={blogLd(POSTS.map((p) => ({ title: p.title, path: postHref(p), published: p.published, updated: p.updated })))} />
      <header className="page-head">
        <h1>Blog tự làm mỹ phẩm và hoạt chất dưỡng da</h1>
        <p className="lead">Cho người học làm mỹ phẩm, người tự pha tại nhà và spa chăm sóc da. Mỗi bài có nguồn để kiểm lại và công thức để làm theo.</p>
      </header>
      <article className="blog-hero blog-top">
        <div className="blog-hero-text">
          <p className="blog-meta">{GROUPS[top.group]} · {minutes(top.body)} phút đọc</p>
          <h2><Link href={postHref(top)}>{top.title}</Link></h2>
          <p>{top.lead}</p>
          <Link className="btn" href={postHref(top)} tabIndex={-1} aria-hidden="true">Đọc bài <Icon name="arrow_forward" /></Link>
        </div>
        {art && <div className="blog-hero-pic"><Vial layers={art.layers} plants={art.plants} shape={art.shape} live /></div>}
        {art && <MotionToggle corner />}
      </article>
      <nav className="blog-jump" aria-label="Nhóm bài viết">
        {groups.map(([key, name, posts]) => <a key={key} className="btn secondary small" href={`#${key}`}>{name} <span className="muted">{posts.length}</span></a>)}
      </nav>
      {groups.map(([key, name, posts]) => (
        <section key={key} className="blog-group" aria-labelledby={key}>
          <h2 id={key}>{name}</h2>
          <div className="blog-grid">{posts.map((p) => <PostTile key={p.slug} post={p} art={arts[p.slug]} grouped />)}</div>
        </section>
      ))}
    </>
  )
}
