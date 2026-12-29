import Link from '@/components/Link'
import type { Appointment } from '@/lib/journey'
import { shortDay } from '@/lib/reminders'

/** Danh sách ngày hẹn sắp tới, bấm vào là tới đúng chỗ cần làm */
export default function DateList({ dates }: { dates: (Appointment & { note?: string })[] }) {
  return (
    <ul className="finish-list card">
      {dates.map((d) => (
        <li key={`${d.href}-${d.day}`}>
          <time className="when" dateTime={d.day}>{shortDay(d.day)}</time>
          <Link href={d.href}>{d.text}</Link>
          {d.note && <span className="small muted">{d.note}</span>}
        </li>
      ))}
    </ul>
  )
}
