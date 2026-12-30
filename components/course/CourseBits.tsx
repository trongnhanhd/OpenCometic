'use client'

import Link from '@/components/Link'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'
import NavPending from '@/components/NavPending'
import { COURSE_PATH, lessonHref } from '@/lib/course/slugs'
import { useCourse } from './CourseProvider'

/** Số thứ tự của bài, đổi thành dấu tích khi đã học xong */
export function LessonMark({ id, no }: { id: number; no: number }) {
  const done = useCourse().done.has(id)
  return <span className={`lesson-mark${done ? ' done' : ''}`}>{done ? <Icon name="check_circle" label="Đã xong" /> : no}</span>
}

/** Thanh tiến độ, kèm lời mời đăng nhập khi tiến độ mới chỉ nằm trên máy này */
export function CourseMeter({ next: back }: { /** nơi quay lại sau khi đăng nhập */ next: string }) {
  const { lessons, done, local, failed } = useCourse()
  if (!done.size && !failed) return null
  return (
    <div className="course-meter">
      {done.size > 0 && <>
        <p className="m-0"><strong>Đã xong {done.size} trên {lessons.length} bài</strong></p>
        <progress max={lessons.length} value={done.size} aria-label={`Đã xong ${done.size} trên ${lessons.length} bài`} />
      </>}
      {failed && <p className="small error m-0" role="alert">Chưa lưu được tiến độ. Kiểm tra mạng rồi bấm lại.</p>}
      {local && done.size > 0 && <p className="small m-0">Tiến độ đang lưu trên máy này. <LoginLink why="course" next={back}>Đăng nhập miễn phí</LoginLink> để học tiếp ở máy khác.</p>}
    </div>
  )
}

/** Nút chính ở đầu trang khoá học: bắt đầu, học tiếp, hoặc ôn lại */
export function CourseStart() {
  const { lessons, done, next } = useCourse()
  const to = next ?? lessons[0]
  return <Link className="btn" href={lessonHref(to.slug)}>{!done.size ? 'Bắt đầu bài 1' : next ? `Học tiếp bài ${next.no}` : 'Ôn lại từ bài 1'} <Icon name="arrow_forward" /><NavPending /></Link>
}

/** Hiện khi đã xong mọi bài */
export function CourseDone() {
  const { next, lessons } = useCourse()
  if (next) return null
  return (
    <section className="card course-done" id="xong" aria-labelledby="xong-h">
      <h2 id="xong-h"><Icon name="check_circle" /> Bạn đã học xong {lessons.length} bài</h2>
      <p>Giờ là lúc làm nhiều hơn đọc. Chọn một việc cho tuần tới:</p>
      <div className="row">
        <Link className="btn" href="/mau-cong-thuc">Chọn mẫu cho mẻ thứ ba</Link>
        <Link className="btn secondary" href="/community">Kể mẻ của bạn trong Cộng đồng</Link>
        <Link className="btn secondary" href="/recipes/dong-gop">Đóng góp công thức</Link>
      </div>
    </section>
  )
}

/** Cuối mỗi bài: một nút vừa đánh dấu xong vừa mở bài kế tiếp */
export function LessonEnd({ id }: { id: number }) {
  const router = useRouter()
  const [opening, startOpening] = useTransition()
  const { lessons, done, mark } = useCourse()
  const at = lessons.findIndex((l) => l.id === id)
  const after = lessons[at + 1]
  const isDone = done.has(id)
  // Mở thẳng bài cuối khi còn bài chưa học thì chưa gọi là xong cả khoá
  const left = lessons.some((l) => l.id !== id && !done.has(l.id))
  const to = after ? lessonHref(after.slug) : `${COURSE_PATH}#xong`
  return (
    <section className="lesson-end" aria-labelledby="xong-bai">
      <h2 id="xong-bai">{after ? 'Bài kế tiếp' : 'Đây là bài cuối'}</h2>
      <p>{after ? <>Bài {after.no}: {after.title}</> : left ? 'Bạn còn vài bài chưa đánh dấu xong. Về trang khoá học để học tiếp.' : 'Đánh dấu xong để xem các việc nên làm tiếp.'}</p>
      {/* Là biểu mẫu để vẫn sang được bài sau khi trình duyệt không chạy JavaScript, và để đếm số lượt học xong một bài */}
      <form className="lesson-done row" action={to} method="get" onSubmit={(e) => { e.preventDefault(); if (!isDone) mark(id, true); startOpening(() => router.push(to)) }}>
        <button className="btn" type="submit" aria-busy={opening}>{after ? (isDone ? `Sang bài ${after.no}` : `Xong bài này, sang bài ${after.no}`) : left ? (isDone ? 'Về trang khoá học' : 'Xong bài này, về trang khoá học') : isDone ? 'Xem việc nên làm tiếp' : 'Xong cả khoá'} <Icon name="arrow_forward" />{opening && <span className="nav-pending" aria-hidden="true" />}</button>
        {isDone && <button className="small link-btn" type="button" onClick={() => mark(id, false)}>Bỏ đánh dấu bài này</button>}
      </form>
      <CourseMeter next={lessonHref(lessons[at].slug)} />
    </section>
  )
}
