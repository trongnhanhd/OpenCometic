import type { User } from '@supabase/supabase-js'

/** Dấu chìm nhận diện người xem trên nội dung trả phí: tên hiển thị và 8 ký tự đầu mã tài khoản */
export function viewerMark(user: User | null, profile: { display_name: string } | null) {
  if (!user) return 'Khách'
  return `${profile?.display_name || 'Thành viên'} #${user.id.slice(0, 8)}`
}
