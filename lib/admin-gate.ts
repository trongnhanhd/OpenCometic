export type Role = 'member' | 'moderator' | 'admin'

/** Trang điều hành viên cũng dùng được. Trang quản trị mới không khai ở đây thì chỉ quản trị viên vào được. */
const MODERATOR_PAGES = ['community', 'disputes', 'errors', 'guides', 'ingredients', 'photos', 'recipes', 'reports', 'requests', 'shops', 'suppliers', 'warnings']

export const isAdminPath = (pathname: string) => /^\/admin(\/|$)/.test(pathname)

/** Vai trò này có vào được địa chỉ trong khu quản trị không. role trống: chưa có hồ sơ. */
export function canOpenAdmin(pathname: string, role: Role | null | undefined): boolean {
  if (role === 'admin') return true
  const page = pathname.split('/')[2] ?? ''
  return role === 'moderator' && (page === '' || MODERATOR_PAGES.includes(page))
}
