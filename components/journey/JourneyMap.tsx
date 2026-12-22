import Link from 'next/link'
import type { ReactNode } from 'react'
import Icon from '@/components/Icon'
import { EDITOR_STOPS, STOPS, type Stop } from '@/lib/journey'

const stateText = (s: Stop, optional?: boolean) => (s.now ? 'bạn đang ở đây' : s.wait ? 'đang chờ duyệt' : s.left ? `còn ${s.left} việc` : s.done ? 'xong' : optional ? 'không bắt buộc' : 'chưa làm')

/**
 * Bản đồ 9 chặng. line: một hàng ngang ở đầu trang; list: cột dọc trong trình soạn và khung mở ra.
 * onGo: trong trình soạn, bấm một chặng đầu để mở bước đó mà không rời trang.
 */
export default function JourneyMap({ stops, layout = 'list', onGo, children }: { stops: Stop[]; layout?: 'line' | 'list'; onGo?: (step: number) => void; children?: ReactNode }) {
  return (
    <ol className={`jmap ${layout}`} aria-label="Bản đồ tạo công thức">
      {stops.map((s, i) => {
        const meta = STOPS[i]
        const body = (
          <>
            <span className="jmap-dot" aria-hidden="true">{s.done && !s.now ? <Icon name="check_circle" fill /> : s.wait ? <Icon name="history" /> : i + 1}</span>
            <span className="jmap-text">
              <strong>{meta.title}</strong>
              <span className="jmap-hint">{s.wait ? 'Đang chờ duyệt' : layout === 'list' && !s.now ? (s.left ? `Còn ${s.left} việc` : meta.optional && !s.done ? `${meta.hint}. Không bắt buộc` : meta.hint) : meta.hint}</span>
            </span>
            <span className="sr-only">, {stateText(s, meta.optional)}</span>
          </>
        )
        return (
          <li key={s.key} className={[s.now ? 'now' : '', s.done ? 'done' : '', s.left && !s.now ? 'left' : '', s.wait ? 'wait' : ''].filter(Boolean).join(' ')} aria-current={s.now ? 'step' : undefined}>
            {onGo && i < EDITOR_STOPS ? <button type="button" onClick={() => onGo(i)}>{body}</button>
              : s.href ? <Link href={s.href}>{body}</Link>
                : <span className="jmap-row">{body}</span>}
            {s.now && children}
          </li>
        )
      })}
    </ol>
  )
}
