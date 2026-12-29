/**
 * Một lần làm việc với một công thức: bản đồ nhớ những chặng, những trang con đã đi qua để vẽ lại đường đi.
 * Mỗi công thức một đường đi riêng. Nghỉ quá TRIP_IDLE_MS, hoặc đã làm xong, thì lần sau bắt đầu lại. Chỉ lưu trên máy này.
 */
export const TRIP_IDLE_MS = 4 * 3600_000
/** Công thức mới chưa lưu nên chưa có đường dẫn. Bỏ trống: chưa theo công thức nào. */
export const NEW_TRIP = '+'
const MAX_TRIPS = 12
/** Lưu công thức mới xong thì trang mở ra trong khoảng này là của chính nó */
const SAVE_MS = 60_000

/** seen: '3' là chặng thứ tư, '3/Bảng giá' là trang con của nó. at, url: nơi dừng gần nhất. over: đã đi hết, lần sau bắt đầu lại */
export type Trip = { seen: string[]; at: number; url: string; name?: string; t: number; over?: boolean }
export type Trips = { /** công thức đang theo */ cur: string; by: Record<string, Trip>; /** lúc bấm lưu công thức mới */ saved?: number }
export type Visit = { stop: number; sub?: string; url: string; name?: string; over?: boolean }

const fresh = (t: Trip | undefined, now: number) => !!t && now - t.t < TRIP_IDLE_MS
export const seenKey = (stop: number, sub?: string) => (sub ? `${stop}/${sub}` : String(stop))

/** Đọc đường đi đã lưu, bỏ những lần làm đã nghỉ quá lâu */
export function readTrips(raw: string, now = Date.now()): Trips {
  try {
    const t = JSON.parse(raw) as Trips
    const by = Object.fromEntries(Object.entries(t.by).filter(([, x]) => fresh(x, now) && Array.isArray(x.seen)))
    return { cur: by[t.cur] ? t.cur : '', by, saved: t.saved }
  } catch {
    return { cur: '', by: {} }
  }
}

/** Ghi một trang vừa mở. visit trống: trang ngoài luồng, chỉ giữ cho lần làm đang mở khỏi hết hạn. */
export function visit(trips: Trips, key: string, v: Visit | null, now = Date.now()): Trips {
  if (!v) return trips.by[trips.cur] ? { ...trips, by: { ...trips.by, [trips.cur]: { ...trips.by[trips.cur], t: now } } } : trips
  const by = { ...trips.by }
  if (key && key !== NEW_TRIP && by[NEW_TRIP] && trips.saved && now - trips.saved < SAVE_MS) {
    by[key] = by[NEW_TRIP]
    delete by[NEW_TRIP]
  }
  const old = by[key]
  const go = old && (!old.over || v.over) ? old : undefined
  const seen = [...new Set([...(go?.seen ?? []), seenKey(v.stop), ...(v.sub ? [seenKey(v.stop, v.sub)] : [])])]
  by[key] = { seen, at: v.stop, url: v.url, name: v.name ?? go?.name, t: now, ...(v.over && { over: true }) }
  const keep = Object.entries(by).sort((a, b) => b[1].t - a[1].t).slice(0, MAX_TRIPS)
  return { cur: key, by: Object.fromEntries(keep) }
}

/** Đã lưu hồ sơ: quên đường đi của công thức đó và thôi bám theo, để bản đồ bắt đầu lại */
export function fileAway(trips: Trips, key: string): Trips {
  return { cur: '', by: restart(trips, key).by }
}

/** Bắt đầu lại đường đi của một công thức */
export function restart(trips: Trips, key: string): Trips {
  const by = { ...trips.by }
  delete by[key]
  return { ...trips, cur: trips.cur === key ? '' : trips.cur, by }
}
