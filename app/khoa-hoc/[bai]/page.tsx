import Link from '@/components/Link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import JsonLd from '@/components/JsonLd'
import NavPending from '@/components/NavPending'
import LoginLink from '@/components/auth/LoginLink'
import Inline from '@/components/blog/Inline'
import PostBody from '@/components/blog/PostBody'
import Invite from '@/components/campaign/Invite'
import { LessonEnd, LessonMark } from '@/components/course/CourseBits'
import LessonTask from '@/components/course/LessonTask'
import Quiz from '@/components/course/Quiz'
import { minutes } from '@/lib/blog/markup'
import { COURSE_PATH, lessonBySlug, lessonHref, lessonNo, LESSONS, STAGES, stageOf } from '@/lib/course'
import { loadProgress } from '@/lib/course/load'
import { breadcrumbLd } from '@/lib/seo'

type Props = { params: Promise<{ bai: string }> }

export const generateStaticParams = () => LESSONS.map((l) => ({ bai: l.slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = lessonBySlug((await params).bai)
  if (!l) return { title: 'Không tìm thấy bài học' }
  return { title: l.seo, description: l.description, alternates: { canonical: lessonHref(l.slug) } }
}

export default async function LessonPage({ params }: Props) {
  const l = lessonBySlug((await params).bai)
  if (!l) notFound()
  const { signedIn } = await loadProgress()
  const no = lessonNo(l)
  const list = STAGES.map((s) => (
    <div key={s.key}>
      <p className="doc-toc-title">{s.title}</p>
      <ol>
        {s.lessons.map((x) => (
          <li key={x.id}><Link href={lessonHref(x.slug)} prefetch={false} aria-current={x === l ? 'page' : undefined}><LessonMark id={x.id} no={lessonNo(x)} /> {x.title}</Link></li>
        ))}
      </ol>
    </div>
  ))
  const { task } = l
  const go = <>{task.label} <Icon name="arrow_forward" /></>
  return (
    <>
      <JsonLd data={breadcrumbLd([['Khoá học miễn phí', COURSE_PATH], [l.title, lessonHref(l.slug)]])} />
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href={COURSE_PATH}>Khoá học miễn phí</Link><span aria-hidden="true">/</span><span>Bài {no} trên {LESSONS.length}</span>
      </nav>
      <div className="doc-layout blog-layout lesson-layout">
        <nav className="doc-toc" aria-label="Các bài trong khoá">{list}</nav>
        <article>
          <header className="page-head lesson-head">
            <h1>{l.title}</h1>
            <p className="lead">{l.lead}</p>
            <p className="small muted">{stageOf(l).when} · {minutes(l.body)} phút đọc, khoảng {task.minutes} phút làm</p>
          </header>
          <details className="blog-toc-fold lesson-fold"><summary>Bài {no} trên {LESSONS.length}: xem mọi bài</summary>{list}</details>
          <div className="prose"><PostBody body={l.body} /></div>
          <LessonTask lesson={{ no, slug: l.slug, title: l.title }}>
            <h2 id="lam-ngay"><Icon name="handyman" /> Làm ngay</h2>
            <p><Inline text={task.text} /></p>
            {task.login && !signedIn
              ? <LoginLink className="btn" why={task.login} next={task.href}>{go}</LoginLink>
              : <Link className="btn" href={task.href} prefetch={false}>{go}<NavPending /></Link>}
          </LessonTask>
          <Quiz questions={l.quiz} />
          <LessonEnd id={l.id} />
          {!signedIn && <Invite segment="learner" />}
          {l.links && (
            <section className="lesson-src" aria-labelledby="nguon">
              <h2 id="nguon">Nguồn tham khảo</h2>
              <ol>{l.links.map(([title, url]) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{title}</a></li>)}</ol>
            </section>
          )}
        </article>
      </div>
    </>
  )
}
