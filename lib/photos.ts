import type { SupabaseClient } from '@supabase/supabase-js'

export const PHOTO_BUCKET = 'recipe-photos'
export const PHOTO_MAX_BYTES = 3 * 1024 * 1024

export type Photo = {
  id: number
  recipe_id: string
  make_id: number | null
  user_id: string
  path: string
  caption: string | null
  status: string
  created_at: string
  author?: { display_name: string } | null
}

export const PHOTO_SELECT = 'id, recipe_id, make_id, user_id, path, caption, status, created_at, author:profiles(display_name)'

/** Đường dẫn ký tạm thời (1 giờ) cho các ảnh người xem được phép xem (theo quyền của kho ảnh). */
export async function signPhotos(supabase: SupabaseClient, paths: string[]): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map()
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600)
  return new Map((data ?? []).flatMap((d) => (d.signedUrl && d.path ? [[d.path, d.signedUrl] as [string, string]] : [])))
}

/** Nhận dạng định dạng ảnh qua byte đầu tệp, không tin phần mở rộng hay Content-Type do trình duyệt gửi. */
export function sniffImage(bytes: Uint8Array): 'jpg' | 'png' | 'webp' | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg'
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png'
  if (String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'webp'
  return null
}

export const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const
