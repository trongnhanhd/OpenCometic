import { cache } from 'react'
import { SHARE_CODE, type LabelCard } from './label-card'
import { createPublicClient } from './supabase/server'

/** Bản tóm tắt đứng sau một liên kết chia sẻ; null là mã sai hoặc đã thu hồi. Đọc bằng quyền khách nên không lộ ai đã chia sẻ. */
export const loadLabelShare = cache(async (code: string): Promise<LabelCard | null> => {
  if (!SHARE_CODE.test(code)) return null
  const { data, error } = await createPublicClient().rpc('label_share', { p_code: code })
  if (error) throw error
  return data as LabelCard | null
})
