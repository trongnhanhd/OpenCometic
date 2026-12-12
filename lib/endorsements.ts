export type Endorsement = {
  id: number
  recipe_id: string
  expert_id: string
  version: number
  note: string
  created_at: string
  expert: { display_name: string; expert_title: string | null } | null
}

export const ENDORSEMENT_SELECT = 'id, recipe_id, expert_id, version, note, created_at, expert:profiles(display_name, expert_title)'
