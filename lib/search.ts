/** Bỏ dấu tiếng Việt và chữ hoa, khớp với hàm vn_fold trong CSDL (cột search_plain). */
export function foldVi(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
}

/** Mẫu ILIKE an toàn cho PostgREST: bỏ dấu, bỏ ký tự đặc biệt của ILIKE và cú pháp or(). */
export function plainPattern(q: string): string {
  return `%${foldVi(q).replace(/[%_,()*\\:."']/g, ' ').replace(/\s+/g, ' ').trim()}%`
}
