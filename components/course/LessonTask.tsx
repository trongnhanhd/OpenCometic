'use client'

import type { ReactNode } from 'react'
import { writeNow, type LessonNow } from './lesson-now'

/** Khung Làm ngay: bấm liên kết nào trong khung thì trang mở ra có thanh quay lại bài này */
export default function LessonTask({ lesson, children }: { lesson: LessonNow; children: ReactNode }) {
  return (
    <section className="lesson-task" aria-labelledby="lam-ngay" onClickCapture={(e) => { if ((e.target as Element).closest('a')) writeNow(lesson) }}>
      {children}
    </section>
  )
}
