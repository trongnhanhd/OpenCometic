import Link from 'next/link'
import type { Metadata } from 'next'
import JsonLd from '@/components/JsonLd'
import MotionToggle from '@/components/MotionToggle'
import ShareButtons from '@/components/ShareButtons'
import { CourseDone, CourseMeter, CourseStart, LessonMark } from '@/components/course/CourseBits'
import Vial from '@/components/recipes/Vial'
import { loadRecipeLinks, recipeArts } from '@/lib/blog/load'
import { minutes } from '@/lib/blog/markup'
import { COURSE_DESCRIPTION, COURSE_PATH, COURSE_TITLE, LESSONS, lessonHref, lessonNo, STAGES } from '@/lib/course'
import { courseLd } from '@/lib/seo'
import { SITE_URL } from '@/lib/supabase/env'

export const metadata: Metadata = {
  title: 'Khoá học làm mỹ phẩm miễn phí cho người mới',
  description: COURSE_DESCRIPTION,
  alternates: { canonical: COURSE_PATH },
}

/** Lọ ở đầu trang là chính mẻ toner người học sẽ làm ở bài 7 */
const PIC = 'toner-niacinamide-4'

export default async function CoursePage() {
  const art = (await loadRecipeLinks([PIC]).then(recipeArts))[PIC]
  return (
    <>
      <JsonLd data={courseLd({ name: COURSE_TITLE, description: COURSE_DESCRIPTION, path: COURSE_PATH, lessons: LESSONS.map((l) => ({ name: l.title, path: lessonHref(l.slug) })) })} />
      <header className="blog-hero course-hero">
        <div className="blog-hero-text">
          <h1>{COURSE_TITLE}</h1>
          <p>AI đang làm thay dần việc trên máy tính. Học thêm một nghề cần đôi tay, qua {LESSONS.length} bài ngắn. Mỗi bài có một việc làm được ngay trên trang.</p>
          <CourseStart />
          <p className="small">Không cần nền tảng hoá học. Đọc bài không cần tài khoản.</p>
          <CourseMeter next={COURSE_PATH} />
        </div>
        {art && <div className="blog-hero-pic"><Vial layers={art.layers} plants={art.plants} shape={art.shape} live /></div>}
        {art && <MotionToggle corner />}
      </header>

      <CourseDone />

      {STAGES.map((s, i) => (
        <section key={s.key} className="course-stage" aria-labelledby={s.key}>
          <div className="course-stage-head">
            <p className="small muted m-0">{s.when}</p>
            <h2 id={s.key}>Chặng {i + 1}: {s.title}</h2>
            <p>{s.gain}</p>
          </div>
          <ol className="course-list">
            {s.lessons.map((l) => (
              <li key={l.id}>
                <Link href={lessonHref(l.slug)} prefetch={false}>
                  <LessonMark id={l.id} no={lessonNo(l)} />
                  <span><strong>{l.title}</strong><span className="small muted">{minutes(l.body)} phút đọc, khoảng {l.task.minutes} phút làm</span></span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}

      <section className="course-who" aria-labelledby="hop-voi-ai">
        <h2 id="hop-voi-ai">Khoá này hợp với ai</h2>
        <ul>
          <li>
            <h3>Bạn lo việc của mình bị AI làm thay</h3>
            <p>Bạn làm văn thư, nhập liệu, soạn nội dung, bán hàng và muốn có thêm một kỹ năng trước khi cần tới nó. Theo Tổ chức Lao động Quốc tế, cứ năm người đi làm ở Việt Nam thì có một người làm nghề mà AI có thể chạm tới. <Link href={lessonHref(LESSONS[0].slug)}>Đọc bài 1</Link></p>
          </li>
          <li>
            <h3>Bạn muốn hiểu thứ mình bôi lên da</h3>
            <p>Chỉ cần học chặng 1. Bốn bài, không phải mua gì, đủ để tự đọc nhãn của mọi lọ trong nhà.</p>
          </li>
          <li>
            <h3>Bạn định bán mỹ phẩm</h3>
            <p>Hãy học bài 10 và 11 trước khi bỏ vốn, để biết giá vốn thật và những giấy tờ bắt buộc phải có.</p>
          </li>
          <li>
            <h3>Bạn tư vấn mỹ phẩm cho khách</h3>
            <p>Bạn làm spa, KOL, KOC hoặc bán hàng. Học bài 2 và bài 3 để trả lời được câu “chất này là gì, có hợp da em không”. <Link href="/danh-cho/nghe-lam-dep">Công cụ cho nghề của bạn</Link></p>
          </li>
          <li>
            <h3>Bạn muốn món hợp riêng với da mình</h3>
            <p>Làm hai mẻ ở chặng 2, rồi học bài 9 để chỉnh công thức theo da của bạn. <Link href="/danh-cho/lam-rieng-cho-da">Tìm chất hợp với da</Link></p>
          </li>
          <li>
            <h3>Bạn có cả tủ mỹ phẩm đang mở dở</h3>
            <p>Bài 8 chỉ cách nhận ra lọ đã hỏng. Kho mỹ phẩm giúp bạn biết lọ nào cần dùng trước. <Link href="/danh-cho/kho-my-pham">Tính hạn một lọ</Link></p>
          </li>
        </ul>
      </section>

      <div className="course-fair">
        <section aria-labelledby="can-gi">
          <h2 id="can-gi">Cần chuẩn bị gì</h2>
          <ul>
            <li>Chặng 1 chỉ cần điện thoại và một lọ mỹ phẩm đang dùng.</li>
            <li>Chặng 2 cần cân bước 0,01 g, vài dụng cụ bếp chịu nhiệt và nguyên liệu cho hai mẻ nhỏ. Bài 5 có danh sách.</li>
            <li>Khoảng một giờ mỗi tuần, chưa kể lúc đi mua nguyên liệu. Học lúc nào cũng được.</li>
          </ul>
        </section>
        <section aria-labelledby="khong-hua">
          <h2 id="khong-hua">Khoá này không hứa gì</h2>
          <ul>
            <li>Không hứa việc làm hay thu nhập, không cấp chứng chỉ.</li>
            <li>Không khuyên bạn nghỉ việc hay vay tiền để học.</li>
            <li>Mẻ pha ở bếp chỉ để mình và người nhà dùng, không để bán.</li>
          </ul>
        </section>
      </div>

      <ShareButtons url={`${SITE_URL}${COURSE_PATH}`} title={COURSE_TITLE} text={COURSE_TITLE} label="Gửi khoá học cho người đang cần" />
    </>
  )
}
