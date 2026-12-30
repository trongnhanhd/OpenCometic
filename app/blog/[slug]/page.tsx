import Link from '@/components/Link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import JsonLd from '@/components/JsonLd'
import MotionToggle from '@/components/MotionToggle'
import ShareButtons from '@/components/ShareButtons'
import NewsBox from '@/components/blog/NewsBox'
import PostBody from '@/components/blog/PostBody'
import PostTile from '@/components/blog/PostTile'
import GuestInvite from '@/components/campaign/GuestInvite'
import CourseCard from '@/components/course/CourseCard'
import Vial from '@/components/recipes/Vial'
import { GROUPS, POSTS, postBySlug, postDate, postHref } from '@/lib/blog'
import { postArts } from '@/lib/blog/load'
import { minutes, parse, words } from '@/lib/blog/markup'
import { ARTICLE_SOURCES } from '@/lib/ingredient-articles'
import { articleLd, BLOG_EDITOR, breadcrumbLd, fitTitle } from '@/lib/seo'
import { SITE_URL } from '@/lib/supabase/env'

type Props = { params: Promise<{ slug: string }> }

export const generateStaticParams = () => POSTS.map((p) => ({ slug: p.slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = postBySlug((await params).slug)
  if (!p) return { title: 'Không tìm thấy bài viết' }
  return {
    title: { absolute: fitTitle([p.seo]) },
    description: p.description,
    alternates: { canonical: postHref(p) },
    // Google chỉ hiện ảnh lớn ở Khám phá và kết quả tìm kiếm khi trang cho phép
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
    openGraph: { type: 'article', siteName: 'OpenCosmetic', locale: 'vi_VN', url: postHref(p), title: p.title, description: p.description, publishedTime: p.published, modifiedTime: postDate(p), section: GROUPS[p.group] },
    twitter: { card: 'summary_large_image', title: p.title, description: p.description },
  }
}

const day = (d: string) => d.split('-').reverse().join('/')

export default async function PostPage({ params }: Props) {
  const p = postBySlug((await params).slug)
  if (!p) notFound()
  const next = p.next.flatMap((s) => postBySlug(s) ?? [])
  const arts = await postArts([p, ...next])
  const art = arts[p.slug]
  const toc = parse(p.body).flatMap((b) => (b.kind === 'h2' ? [b] : []))
  const sources = [...p.src.map((k) => ({ title: ARTICLE_SOURCES[k][0], url: ARTICLE_SOURCES[k][1], lang: 'en' })), ...(p.links ?? []).map(([title, url]) => ({ title, url, lang: undefined }))]
  const list = <ol>{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.text}</a></li>)}</ol>
  return (
    <>
      <JsonLd data={articleLd({ title: p.title, description: p.description, path: postHref(p), published: p.published, updated: p.updated, section: GROUPS[p.group], words: words(p.body) })} />
      <JsonLd data={breadcrumbLd([['Blog', '/blog'], [p.title, postHref(p)]])} />
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/blog">Blog</Link><span aria-hidden="true">/</span><span>{GROUPS[p.group]}</span>
      </nav>
      <article>
        <header className="blog-hero">
          <div className="blog-hero-text">
            <h1>{p.title}</h1>
            <p>{p.lead}</p>
            <p className="blog-meta">
              Phụ trách chuyên môn: <Link href="/about#blog">{BLOG_EDITOR.name}</Link>, {BLOG_EDITOR.role}
              <br />
              Nhóm biên tập OpenCosmetic · <time dateTime={postDate(p)}>{p.updated ? 'Cập nhật ' : ''}{day(postDate(p))}</time> · {minutes(p.body)} phút đọc
            </p>
          </div>
          {art && (
            <Link className="blog-hero-pic" href={art.href} prefetch={false}>
              <Vial layers={art.layers} plants={art.plants} shape={art.shape} live />
              <span className="small">Trong hình: {art.name}</span>
            </Link>
          )}
          {art && <MotionToggle corner />}
        </header>
        <div className="doc-layout blog-layout">
          <nav className="doc-toc" aria-label="Mục lục">
            <p className="doc-toc-title">Mục lục</p>
            {list}
          </nav>
          <details className="blog-toc-fold"><summary>Mục lục</summary>{list}</details>
          <div className="prose">
            <PostBody body={p.body} />
            {sources.length > 0 && (
              <section className="blog-src" aria-labelledby="nguon">
                <h2 id="nguon">Nguồn tham khảo</h2>
                <ol>{sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" lang={s.lang}>{s.title}</a></li>)}</ol>
              </section>
            )}
            <p className="small muted">Bài viết để tham khảo, không thay lời khuyên của bác sĩ da liễu. Liều trong bài là liều mỹ phẩm bôi ngoài da.</p>
            <ShareButtons url={`${SITE_URL}${postHref(p)}`} title={p.title} text={p.title} label="Chia sẻ bài viết" />
          </div>
        </div>
      </article>
      <GuestInvite segment={p.group === 'hoc' || p.group === 'tu-lam' ? 'learner' : undefined} />
      {(p.group === 'hoc' || p.group === 'tu-lam') && <CourseCard />}
      <aside className="card tonal blog-cta">
        <div>
          <strong>Thử tỷ lệ trước khi cân thật</strong>
          <p className="small m-0">Phòng pha chế báo liều vượt giới hạn, chất kìm nhau và pH cần đạt. Miễn phí, không cần tài khoản.</p>
        </div>
        <Link className="btn" href="/lab"><Icon name="blender" /> Mở Phòng pha chế</Link>
        <Link className="btn secondary" href="/">Tìm công thức</Link>
      </aside>
      <NewsBox path={postHref(p)} />
      {next.length > 0 && (
        <section aria-labelledby="doc-tiep">
          <h2 id="doc-tiep">Đọc tiếp</h2>
          <div className="card-grid blog-next">{next.map((n) => <PostTile key={n.slug} post={n} art={arts[n.slug]} />)}</div>
        </section>
      )}
    </>
  )
}
