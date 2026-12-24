/** Bỏ dấu tiếng Việt và chữ hoa, khớp với hàm vn_fold trong CSDL (cột search_plain). */
export function foldVi(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
}

/** Tên gọi khác của cùng một thứ (đã bỏ dấu), để gõ tên nào cũng tìm thấy. Sửa ở đây thì sửa cả hàm search_patterns() trong CSDL. */
const SYNONYMS: [string, string][] = [['lo hoi', 'nha dam'], ['ruou beo', 'con beo']]

/** Mẫu ILIKE an toàn cho PostgREST: bỏ dấu, bỏ ký tự đặc biệt của ILIKE và cú pháp or(). */
export function plainPattern(q: string): string {
  return `%${foldVi(q).replace(/[%_,(){}*\\:."']/g, ' ').replace(/\s+/g, ' ').trim()}%`
}

/** Như plainPattern, thêm mẫu theo tên gọi khác. Dùng với ilikeAnyOf(). */
export function plainPatterns(q: string): string[] {
  const p = plainPattern(q)
  const out = [p]
  for (const [a, b] of SYNONYMS) {
    if (p.includes(a)) out.push(p.replaceAll(a, b))
    if (p.includes(b)) out.push(p.replaceAll(b, a))
  }
  return out
}
