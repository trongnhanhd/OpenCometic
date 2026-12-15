import type { SupabaseClient } from '@supabase/supabase-js'

export const PIF_BUCKET = 'pif'
export const PIF_MAX_BYTES = 10 * 1024 * 1024
export const PIF_MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png' } as const

/** Nhận dạng PDF, JPEG, PNG qua byte đầu tệp, không tin phần mở rộng hay Content-Type do trình duyệt gửi. */
export function sniffDoc(bytes: Uint8Array): keyof typeof PIF_MIME | null {
  if (String.fromCharCode(...bytes.slice(0, 5)) === '%PDF-') return 'pdf'
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg'
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png'
  return null
}

/** Đường dẫn ký 1 giờ cho tệp của chủ hồ sơ (kho riêng tư, chỉ chủ thư mục đọc được) */
export async function signPif(supabase: SupabaseClient, paths: (string | null | undefined)[]): Promise<Map<string, string>> {
  const list = [...new Set(paths.filter((p): p is string => !!p))]
  if (!list.length) return new Map()
  const { data } = await supabase.storage.from(PIF_BUCKET).createSignedUrls(list, 3600)
  return new Map((data ?? []).flatMap((d) => (d.signedUrl && d.path ? [[d.path, d.signedUrl] as [string, string]] : [])))
}
