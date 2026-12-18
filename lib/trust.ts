import type { SupabaseClient } from '@supabase/supabase-js'

/** Uy tín trao đổi nguyên liệu (view member_trust) */
export type Trust = { user_id: string; positive: number; negative: number; people: number }
export type FeedbackKind = 'offer' | 'group_buy' | 'wanted' | 'kit'
export type Feedback = {
  id: number
  kind: FeedbackKind
  ref_id: number
  from_user: string
  to_user: string
  positive: boolean
  comment: string | null
  status: string
  hidden_reason: string | null
  created_at: string
  author?: { display_name: string } | null
}
export const FEEDBACK_SELECT = 'id, kind, ref_id, from_user, to_user, positive, comment, status, hidden_reason, created_at, author:profiles!exchange_feedback_from_user_fkey(display_name)'
export const FEEDBACK_KIND: Record<string, string> = { offer: 'Chia lẻ', group_buy: 'Mua chung', wanted: 'Tin cần', kit: 'Bộ kit' }
export const feedbackLink = (kind: string, ref: number) =>
  (kind === 'offer' ? '/sharing/' : kind === 'group_buy' ? '/group-buys/' : kind === 'kit' ? '/kits/' : '/sharing/wanted/') + ref

export async function loadTrust(supabase: SupabaseClient, ids: (string | null | undefined)[]) {
  const uniq = [...new Set(ids.filter((x): x is string => !!x))]
  if (!uniq.length) return new Map<string, Trust>()
  const { data } = await supabase.from('member_trust').select('user_id, positive, negative, people').in('user_id', uniq)
  return new Map(((data ?? []) as Trust[]).map((t) => [t.user_id, t]))
}

/** Đánh giá của người xem trong một lần trao đổi, theo người được đánh giá */
export async function myFeedback(supabase: SupabaseClient, uid: string | undefined | null, kind: FeedbackKind, ref: number) {
  if (!uid) return new Map<string, Feedback>()
  const { data } = await supabase.from('exchange_feedback').select(FEEDBACK_SELECT).eq('kind', kind).eq('ref_id', ref).eq('from_user', uid)
  return new Map(((data ?? []) as unknown as Feedback[]).map((f) => [f.to_user, f]))
}
