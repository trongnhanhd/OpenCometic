/** Lỗi khi chờ quá lâu, để phân biệt với mất mạng */
export class TooSlow extends Error {}

/** Chờ một việc tối đa ms mili giây, quá thì báo TooSlow. Việc đó không bị huỷ, chỉ là không chờ nữa. */
export function inTime<T>(job: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new TooSlow()), ms)
    job.then(resolve, reject).finally(() => clearTimeout(t))
  })
}
