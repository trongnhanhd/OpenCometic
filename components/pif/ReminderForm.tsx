import { setReminder } from '@/app/my/pif/actions'
import { WAIT_DAYS, addDays, shortDay, vnToday } from '@/lib/reminders'

/** Dưới bảng bổ sung của mục phải chờ (phòng thí nghiệm, nơi bán, người đánh giá): hẹn ngày làm tiếp */
export default function ReminderForm({ id, no, day }: { id: string; no: number; day?: string }) {
  if (!WAIT_DAYS[no]) return null
  const today = vnToday()
  const coming = day && day > today ? day : undefined
  return (
    <div className="row small pif-later">
      <form action={setReminder} className="row">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="no" value={no} />
        <label className="row"><span>{coming ? `Đã hẹn ngày ${shortDay(coming)}. Đổi sang` : 'Chưa có? Hẹn lại ngày'}</span>
          <input name="day" type="date" required min={addDays(today, 1)} max={addDays(today, 366)} defaultValue={coming ?? addDays(today, WAIT_DAYS[no])} />
        </label>
        <button className="btn secondary small pill" type="submit">{coming ? 'Đổi ngày' : 'Đặt hẹn'}</button>
      </form>
      {day && (
        <form action={setReminder}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="no" value={no} />
          <input type="hidden" name="clear" value="1" />
          <button className="linkish" type="submit">Bỏ hẹn</button>
        </form>
      )}
    </div>
  )
}
