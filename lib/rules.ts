/**
 * Quy tắc cộng đồng: thành viên đọc bài quy tắc và bình luận "Đồng ý" một lần, rồi mới đăng bài, bình luận, đánh giá.
 * Cờ đồng ý đi cùng hồ sơ người xem (getViewer().agreed). CSDL chặn việc ghi: supabase/migrations/20270218000000_community_rules.sql.
 */

/** Bài "Quy tắc cộng đồng OpenCosmetic". Phải khớp hàm rules_post_id() ở CSDL. */
export const RULES_POST_ID = 1
export const RULES_PATH = `/community/${RULES_POST_ID}`

/** Trang quy tắc, đồng ý xong thì quay lại `next` */
export const rulesHref = (next?: string) => (next && next !== RULES_PATH ? `${RULES_PATH}?next=${encodeURIComponent(next)}` : RULES_PATH)

/** "Đồng ý", "em đồng ý ạ", "dong y", "I agree" (trang tiếng Anh); "chưa đồng ý" thì không tính. Phải khớp hàm says_agree() ở CSDL. */
export function saysAgree(body: string): boolean {
  const s = body.normalize('NFC').toLowerCase()
  return /đồng ý|dong y($|[^a-z])|(^|[^a-z])i agree/.test(s) && !/(không|khong|ko|chưa|chua|chẳng|chang)\s+(đồng ý|dong y)/.test(s)
}
