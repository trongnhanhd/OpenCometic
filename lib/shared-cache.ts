import { unstable_cache, updateTag } from 'next/cache'

/**
 * unstable_cache dùng chung giữa các trang. Next ghép cả mã đã rút gọn của hàm vào khoá đệm, mà mỗi trang được đóng gói riêng nên cùng một hàm
 * ở hai trang lại ra hai khoá: sau mỗi lần cập nhật, trang nào cũng phải tự đọc lại cả thư viện, và phần đọc sẵn lúc build không ai dùng được.
 * Ở đây khoá chỉ gồm tên (`keyParts`, không được trùng nhau: scripts/check-cache.mts kiểm tra) và mã của lần build, vì kiểu dữ liệu có thể đổi giữa hai bản.
 *
 * Thêm hai lớp trong bộ nhớ của tiến trình:
 * - Bộ đệm trống mà nhiều lượt cùng hỏi thì dùng chung một lần đọc. Next không tự gộp: 30/12/2026, ngay sau khi lên bản mới, hơn 100 lượt cùng đọc lại
 *   cả thư viện, cơ sở dữ liệu quá tải nên lượt nào cũng quá giờ và không lượt nào kịp lưu.
 * - Kết quả đã giải mã được giữ thêm tối đa 30 giây, vì mỗi lần lấy từ bộ đệm của Next là một lần giải mã lại cả MB JSON.
 *   Mọi lượt xem dùng chung một đối tượng nên nơi gọi KHÔNG được sửa nó (sắp xếp thì dùng toSorted hoặc chép ra trước).
 *
 * Làm mới bằng refreshTag bên dưới, không gọi thẳng updateTag.
 */
type State = { reading: Map<string, Promise<unknown>>; kept: Map<string, { value: unknown; until: number }>; gen: Map<string, number> }
// Mỗi trang được đóng gói riêng nên biến của module có nhiều bản; globalThis thì chỉ có một
const state: State = ((globalThis as { __sharedCache?: State }).__sharedCache ??= { reading: new Map(), kept: new Map(), gen: new Map() })
const KEEP_MS = 30_000
const KEEP_MAX = 200

export const sharedCache: typeof unstable_cache = (cb, keyParts, options) => {
  const tags = options?.tags ?? []
  // Số lần làm mới của các nhãn nằm trong khoá: vừa sửa dữ liệu xong thì không dùng kết quả cũ, cũng không chờ chung lượt đọc bắt đầu từ trước khi sửa
  const keyOf = (args: unknown[]) => JSON.stringify([keyParts, tags.map((t) => state.gen.get(t) ?? 0), args])
  const named = ((...args: Parameters<typeof cb>) => {
    const key = keyOf(args)
    let p = state.reading.get(key)
    if (!p) {
      p = cb(...args)
        // Dữ liệu vừa được sửa trong lúc đọc: đọc lại, để bản cũ không ghi đè lên bản mới trong bộ đệm
        .then((value) => (keyOf(args) === key ? value : named(...args)))
        .finally(() => state.reading.delete(key))
      state.reading.set(key, p)
    }
    return p
  }) as typeof cb
  named.toString = () => `shared@${process.env.BUILD_STAMP}`
  const cached = unstable_cache(named, keyParts, options)
  // Trang dựng sẵn ghi lại nhãn và hạn của bộ đệm nó đã đọc; lấy từ bộ nhớ thì vẫn phải ghi, nên đọc một mục nhỏ mang cùng nhãn và hạn
  const mark = async () => 1
  mark.toString = named.toString
  const marked = unstable_cache(mark, [...(keyParts ?? []), 'nhan'], options)
  const keepMs = typeof options?.revalidate === 'number' ? Math.min(KEEP_MS, options.revalidate * 1000) : KEEP_MS

  return (async (...args: Parameters<typeof cb>) => {
    const key = keyOf(args)
    const hit = state.kept.get(key)
    if (hit && hit.until > Date.now()) {
      await marked()
      return hit.value
    }
    const value = await cached(...args)
    state.kept.delete(key)
    state.kept.set(key, { value, until: Date.now() + keepMs })
    // Bỏ mục cũ nhất khi đầy
    if (state.kept.size > KEEP_MAX) state.kept.delete(state.kept.keys().next().value!)
    return value
  }) as typeof cb
}

/** Gọi trong server action sau khi sửa dữ liệu: mọi bộ đệm mang nhãn này được đọc lại ngay ở lượt xem kế tiếp. */
export function refreshTag(tag: string) {
  state.gen.set(tag, (state.gen.get(tag) ?? 0) + 1)
  updateTag(tag)
}
