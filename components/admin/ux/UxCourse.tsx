import { LESSONS } from '@/lib/course'
import { UxBar } from './UxCharts'

/** course_stats() trong cơ sở dữ liệu. lessons: số người đã xong, theo id của bài */
export type CourseStats = { learners: number; active: number; lessons: Record<string, number> }
const nf = (n: number) => n.toLocaleString('vi-VN')

/** Người học khoá miễn phí dừng ở bài nào */
export default function UxCourse({ c }: { c: CourseStats }) {
  return (
    <section aria-labelledby="khoa-hoc">
      <h2 id="khoa-hoc">Khoá học miễn phí</h2>
      <p className="small muted">{c.learners
        ? `${nf(c.learners)} tài khoản đã xong ít nhất một bài, ${nf(c.active)} trong 7 ngày qua, không tính ban quản trị. Khách chưa đăng nhập xem ở bảng Từng trang.`
        : 'Chưa có tài khoản nào học xong một bài, không tính ban quản trị. Khách chưa đăng nhập xem ở bảng Từng trang.'}</p>
      {c.learners > 0 && (
        <ol className="ux-steps">
          {LESSONS.map((l, i) => {
            const n = c.lessons[l.id] ?? 0
            return <li key={l.id}><span className="ux-step-name">Bài {i + 1}: {l.title}</span><span className="ux-num">{nf(n)}</span><UxBar part={n / c.learners} /></li>
          })}
        </ol>
      )}
    </section>
  )
}
