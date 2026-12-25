export const WATER = 'ing_aqua'

/**
 * Dòng “vừa đủ” không cần ghi con số: nước (thêm cho tới đủ 100%) và chất thêm từng chút, ví dụ axit citric khi chỉnh pH.
 * Nguyên liệu khác được bù phần còn thiếu, như dầu nền của công thức khan, có tỷ lệ thật nên vẫn phải hiện ra để cân và kiểm giới hạn.
 */
export const isOpenQs = (i: { is_qs: boolean; percentage: number | string }, id: string) => i.is_qs && (id === WATER || !Number(i.percentage))
