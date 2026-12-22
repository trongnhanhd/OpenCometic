/** Báo hẹn cho mục hồ sơ phải chờ. File này không import gì để kiểm thử chạy thẳng bằng Node. */

/** { "<số mục>": "YYYY-MM-DD" } */
export type Reminders = Record<string, string>

/** Ngày hôm nay theo giờ Việt Nam */
export const vnToday = (now = new Date()) => new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 10)
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
/** 2027-01-05 → 5/1 */
export const shortDay = (d: string) => `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`

/** Số ngày chờ thường gặp của từng mục, dùng điền sẵn ô ngày hẹn. Mục không có ở đây tự làm được ngay nên không cần hẹn. */
export const WAIT_DAYS: Record<number, number> = { 4: 14, 5: 14, 6: 30, 7: 7, 8: 14, 9: 14 }

/** Các mục còn hẹn ở sau hôm nay */
export const pendingReminders = (r: Reminders | null | undefined, today: string) =>
  Object.entries(r ?? {}).filter(([, d]) => d > today).map(([no, day]) => ({ no: Number(no), day })).sort((a, b) => a.day.localeCompare(b.day) || a.no - b.no)
