/**
 * Đọc hết các dòng của một truy vấn PostgREST theo từng trang 1000 dòng.
 * Supabase giới hạn mỗi phản hồi tối đa 1000 dòng, nên bảng lớn (nguyên liệu,
 * hướng dẫn, danh mục INCI…) phải đọc nhiều lượt; truy vấn nên có `order` ổn định.
 */
export async function readAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>,
  size = 1000,
): Promise<{ data: T[]; error: unknown }> {
  const rows: T[] = []
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1)
    if (error) return { data: rows, error }
    rows.push(...((data ?? []) as T[]))
    if ((data ?? []).length < size) return { data: rows, error: null }
  }
}
