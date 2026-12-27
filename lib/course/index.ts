/**
 * Khoá học miễn phí: 12 bài chia ba chặng, mỗi bài gắn với một việc làm ngay trên trang. Ai cũng đọc được, không cần tài khoản;
 * đăng nhập thì tiến độ theo sang máy khác (bảng course_progress). Kiểm thử: node scripts/check-course.mts
 */
import { STAGE_1 } from './stage-1.ts'
import { STAGE_2 } from './stage-2.ts'
import { STAGE_3 } from './stage-3.ts'
import type { Lesson, Stage } from './types.ts'

export type { Lesson, Question, Stage } from './types.ts'
export { COURSE_PATH, LESSON_SLUGS, lessonHref } from './slugs.ts'

export const COURSE_TITLE = 'Khoá học miễn phí: đọc nhãn và tự pha mỹ phẩm'
export const COURSE_DESCRIPTION = 'Khoá học làm mỹ phẩm miễn phí cho người mới: 12 bài từ đọc bảng thành phần, làm son dưỡng và toner tới tính giá vốn, giấy tờ. Không cần nền tảng hoá học.'

export const STAGES: Stage[] = [STAGE_1, STAGE_2, STAGE_3]
/** Mọi bài theo đúng thứ tự học; số bài hiện ra là vị trí ở đây, không phải id */
export const LESSONS: Lesson[] = STAGES.flatMap((s) => s.lessons)
export const lessonBySlug = (slug: string) => LESSONS.find((l) => l.slug === slug)
export const lessonNo = (l: Lesson) => LESSONS.indexOf(l) + 1
export const stageOf = (l: Lesson) => STAGES.find((s) => s.lessons.includes(l))!

/** Phần gọn của mỗi bài gửi cho trình duyệt: đủ để vẽ danh sách và nút học tiếp */
export type LessonRef = { id: number; no: number; slug: string; title: string }
export const LESSON_REFS: LessonRef[] = LESSONS.map((l, i) => ({ id: l.id, no: i + 1, slug: l.slug, title: l.title }))
