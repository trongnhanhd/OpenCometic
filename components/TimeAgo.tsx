import { fmtTime } from '@/lib/forum'
import { relTime } from '@/lib/forum-feed'

/** "5 ngày trước"; rê chuột vào thì thấy ngày giờ đầy đủ theo giờ Việt Nam. */
export default function TimeAgo({ at }: { at: string }) {
  return <time className="time-ago" dateTime={at} title={fmtTime(at)}>{relTime(at)}</time>
}
