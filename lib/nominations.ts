export const NOMINATION_STATUS: Record<string, string> = {
  open: 'Đang mở',
  approved: 'Đã trở thành điều hành viên',
  rejected: 'Không được chấp nhận',
  withdrawn: 'Đã rút',
}

export type Nomination = {
  id: number
  nominee_id: string
  nominated_by: string
  statement: string
  accepted: boolean
  status: string
  closes_at: string
  decision_note: string | null
  decided_at: string | null
  created_at: string
  nominee: { display_name: string } | null
  nominator: { display_name: string } | null
}

export type NominationVote = { nomination_id: number; voter_id: string; support: boolean; comment: string | null; voter: { display_name: string } | null }

export const NOMINATION_SELECT =
  'id, nominee_id, nominated_by, statement, accepted, status, closes_at, decision_note, decided_at, created_at, ' +
  'nominee:profiles!moderator_nominations_nominee_id_fkey(display_name), nominator:profiles!moderator_nominations_nominated_by_fkey(display_name)'

export const VOTE_SELECT = 'nomination_id, voter_id, support, comment, voter:profiles!nomination_votes_voter_id_fkey(display_name)'

export function tally(votes: NominationVote[], id: number) {
  const mine = votes.filter((v) => v.nomination_id === id)
  return { support: mine.filter((v) => v.support).length, oppose: mine.filter((v) => !v.support).length, votes: mine }
}
