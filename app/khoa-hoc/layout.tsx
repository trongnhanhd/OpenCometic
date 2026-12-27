import type { ReactNode } from 'react'
import CourseProvider from '@/components/course/CourseProvider'
import { LESSON_REFS } from '@/lib/course'
import { loadProgress } from '@/lib/course/load'

/** Tiến độ giữ ở đây nên chuyển từ bài này sang bài khác không phải đọc lại */
export default async function CourseLayout({ children }: { children: ReactNode }) {
  const { signedIn, done } = await loadProgress()
  // key: đăng nhập ngay trên trang thì dựng lại, để đọc tiến độ của tài khoản
  return <CourseProvider key={signedIn ? 'tai-khoan' : 'khach'} lessons={LESSON_REFS} signedIn={signedIn} saved={done}>{children}</CourseProvider>
}
