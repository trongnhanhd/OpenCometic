import Icon from '@/components/Icon'
import { CHECK_WEEKS, weekDate, type MakeCheck } from '@/lib/batches'

/** Ba mốc theo dõi của mẻ. Tuần, trạng thái và ngày hẹn nằm chung một dòng; khung hẹp thì bỏ bớt chữ thay vì xuống dòng. */
export default function WeekTrack({ madeOn, checks, due }: { madeOn: string; checks: Pick<MakeCheck, 'week' | 'mold' | 'separated'>[]; due: number[] }) {
  return (
    <ol className="week-track" aria-label="Các mốc theo dõi">
      {CHECK_WEEKS.map((w) => {
        const done = checks.find((c) => c.week === w)
        const state = done ? (done.mold || done.separated ? 'bad' : 'done') : due.includes(w) ? 'due' : 'todo'
        return (
          <li key={w} className={state}>
            <span className="dot">{done ? <Icon name={state === 'bad' ? 'warning' : 'verified'} fill /> : w}</span>
            <span className="small week-lb">Tuần {w}<span className={`muted${done ? ' week-done' : ''}`}> · {done ? 'Đã ghi' : state === 'due' ? 'Tới hạn' : <><span className="week-soon">Sắp tới </span>{weekDate(madeOn, w)}</>}</span></span>
          </li>
        )
      })}
    </ol>
  )
}
