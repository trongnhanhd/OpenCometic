import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { COURSE_PATH, LESSON_SLUGS } from '@/lib/course/slugs'

/** Lời mời học khoá miễn phí, đặt cuối các trang dành cho người mới */
export default function CourseCard() {
  return (
    <aside className="card tonal blog-cta">
      <div>
        <strong>Học từ đầu, miễn phí</strong>
        <p className="small m-0">{LESSON_SLUGS.length} bài ngắn, từ đọc nhãn tới hai mẻ đầu tiên. Đọc bài không cần tài khoản.</p>
      </div>
      <Link className="btn" href={COURSE_PATH}><Icon name="menu_book" /> Xem khoá học</Link>
    </aside>
  )
}
