export type Substitute = {
  id: number
  ingredient_id: string
  substitute_id: string
  note: string
  user_id: string
  status: string
  created_at: string
  a: { id: string; name_vi: string } | null
  b: { id: string; name_vi: string } | null
  author: { display_name: string } | null
}

export const SUBSTITUTE_SELECT =
  'id, ingredient_id, substitute_id, note, user_id, status, created_at, ' +
  'a:ingredients!ingredient_substitutes_ingredient_id_fkey(id, name_vi), ' +
  'b:ingredients!ingredient_substitutes_substitute_id_fkey(id, name_vi), ' +
  'author:profiles(display_name)'

/** Nguyên liệu "bên kia" của cặp, nhìn từ trang nguyên liệu `id`. */
export function otherSide(s: Substitute, id: string) {
  return s.ingredient_id === id ? s.b : s.a
}
