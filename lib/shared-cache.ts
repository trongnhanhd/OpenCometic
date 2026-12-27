import { unstable_cache } from 'next/cache'

/**
 * unstable_cache dùng chung giữa các trang. Next ghép cả mã đã rút gọn của hàm vào khoá đệm, mà mỗi trang được đóng gói riêng nên cùng một hàm
 * ở hai trang lại ra hai khoá: sau mỗi lần cập nhật, trang nào cũng phải tự đọc lại cả thư viện, và phần trang này đọc sẵn thì trang khác không dùng được.
 * Ở đây khoá chỉ gồm tên (`keyParts`, không được trùng nhau: scripts/check-cache.mts kiểm tra) và mã của lần build, vì kiểu dữ liệu có thể đổi giữa hai bản.
 */
export const sharedCache: typeof unstable_cache = (cb, keyParts, options) => {
  const named = ((...args: Parameters<typeof cb>) => cb(...args)) as typeof cb
  named.toString = () => `shared@${process.env.BUILD_STAMP}`
  return unstable_cache(named, keyParts, options)
}
