import type { SupabaseClient } from '@supabase/supabase-js'

type Row = Record<string, string | number | boolean | null>

/**
 * Lưu dòng của chính người đang đăng nhập: có rồi thì sửa, chưa có thì thêm.
 * Không dùng .upsert() cho các bảng chỉ cho thành viên sửa cột nội dung: upsert ghi lại cả cột khoá
 * nên cơ sở dữ liệu từ chối ("permission denied for table"), kể cả khi dòng đó chưa có.
 * @param owner cột chủ sở hữu, chỉ dùng để lọc; khi thêm thì cơ sở dữ liệu tự điền
 * @param key các cột khoá còn lại, chỉ gửi khi thêm
 * @param touch cột chỉ ghi khi sửa, ví dụ updated_at
 */
export async function saveOwn(db: SupabaseClient, table: string, owner: Row, key: Row, values: Row, touch: Row = {}) {
  const edit = () => db.from(table).update({ ...values, ...touch }).match({ ...owner, ...key }).select(Object.keys(owner)[0])
  const first = await edit()
  if (first.error || first.data.length) return { error: first.error }
  const added = await db.from(table).insert({ ...key, ...values } as Record<string, unknown>)
  // Bấm hai lần liền nhau: lượt kia vừa thêm xong thì lượt này thành sửa.
  return { error: added.error?.code === '23505' ? (await edit()).error : added.error }
}
