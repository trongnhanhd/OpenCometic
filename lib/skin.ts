import { SKIN_TYPE } from './labels.ts'

export type SkinReason = { label: string; names?: string | null; pts: number }
export type SkinScore = { skin_type: string; score: number; verdict: string; pros: SkinReason[]; cons: SkinReason[] }

export const SKIN_ORDER = Object.keys(SKIN_TYPE)

/** Lớp màu theo mức tương thích */
export const verdictClass = (score: number) =>
  score >= 80 ? 'fit-high' : score >= 65 ? 'fit-good' : score >= 50 ? 'fit-mid' : 'fit-low'

/** Điểm hợp da của một công thức với người xem (recipe_skin_match). score null: sản phẩm tóc, môi không chấm điểm da */
export type SkinMatch = { score: number | null; warning: string | null }
/** Ba màu của huy hiệu: từ 80 hợp, 50–79 khá hợp, dưới 50 hoặc có chất cần tránh thì không khuyên dùng */
export type MatchTier = 'high' | 'mid' | 'low'
export const scoreTier = (score: number): MatchTier => (score >= 80 ? 'high' : score >= 50 ? 'mid' : 'low')
/** Nhóm tóc và môi không có điểm, nhưng có chất cần tránh thì vẫn là không khuyên dùng: nhận ra bằng câu cảnh báo của recipe_skin_match */
export const matchTier = (m: SkinMatch): MatchTier | null =>
  m.warning?.includes('bạn đang tránh') ? 'low' : m.score == null ? null : scoreTier(m.score)

export const NO_SKIN_SCORE = ['hair_care', 'lip_care']

export const SKIN_METHOD_VI =
  'Điểm được tính tự động từ bảng thành phần: mỗi nguyên liệu mang các đặc tính với da (hút ẩm, khoá ẩm, làm dịu, kiểm soát dầu, ' +
  'axit tẩy da chết, tinh dầu, hương liệu…) và chỉ số gây bít tắc lỗ chân lông. Đặc tính được tính theo tỷ lệ % so với mức cho tác dụng đầy đủ, ' +
  'sản phẩm rửa trôi chỉ tính khoảng một phần ba; dầu, bơ dễ bít tắc và pH dưới 4 bị trừ điểm. Thang 5–98: từ 80 rất phù hợp, 65–79 phù hợp, ' +
  '50–64 cân nhắc, dưới 50 không khuyến nghị. Đây là gợi ý tham khảo, hãy thử trên một vùng da nhỏ trước khi dùng.'
