import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'
import { getViewer } from '@/lib/supabase/server'
import type { Segment } from '@/lib/campaign'
import Invite from './Invite'

/** Lời mời cho trang chưa đọc người xem là ai (bài viết). Bản dựng không có cấu hình cơ sở dữ liệu thì bỏ qua. */
export default async function GuestInvite({ segment }: { segment?: Segment }) {
  if (!SUPABASE_URL || !SUPABASE_KEY || (await getViewer()).user) return null
  return <Invite segment={segment} />
}
