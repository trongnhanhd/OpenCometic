'use server'

import { revalidatePath } from 'next/cache'
import { refreshTag } from '@/lib/shared-cache'
import { redirect } from 'next/navigation'
import { invalidateTopIngredients } from '@/lib/api/ingredients.service'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { PHOTO_BUCKET } from '@/lib/photos'
import type { BulkResult } from '@/components/admin/BulkList'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(error: { message: string } | null, ok: string, hash = ''): Promise<never> {
  await setFlash(error ? 'err' : 'ok', error ? error.message : ok)
  revalidatePath('/admin')
  revalidatePath('/')
  redirect('/admin' + hash)
}

const clean = (ids: unknown) => (Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string').slice(0, 100) : [])

/** Kiểm duyệt một hoặc nhiều công thức. Mỗi công thức có kết quả riêng; quyền và quy tắc xuất bản do CSDL kiểm tra. */
export async function moderateRecipes(action: string, ids: string[], note: string, approved: string[]): Promise<BulkResult> {
  const supabase = await createClient()
  if (action === 'regions') {
    const { data, error } = await supabase.rpc('fill_recipe_regions', { p_ids: clean(ids) })
    if (error) return { done: 0, failed: [], error: error.message }
    const rows = (data ?? []) as { title: string; ok: boolean; message: string }[]
    revalidatePath('/', 'layout')
    return { done: rows.filter((r) => r.ok).length, failed: rows.filter((r) => !r.ok) }
  }
  const { data, error } = await supabase.rpc('moderate_recipes', {
    p_ids: clean(ids), p_action: String(action), p_note: String(note ?? '').trim() || null, p_approve_system: approved.includes('preservation'), p_confirm_legal: approved.includes('legal'),
  })
  if (error) return { done: 0, failed: [], error: error.message }
  const rows = (data ?? []) as { title: string; ok: boolean; message: string | null; photo_paths: string[] | null }[]
  // Ảnh của công thức đã xoá: dọn luôn tệp trong kho
  const paths = rows.flatMap((r) => (r.ok ? r.photo_paths ?? [] : []))
  if (action === 'delete' && paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths)
  revalidatePath('/', 'layout')
  invalidateTopIngredients()
  refreshTag('ingredients') // trang nguyên liệu lưu đệm cảnh báo và công thức đang dùng
  return { done: rows.filter((r) => r.ok).length, failed: rows.filter((r) => !r.ok).map((r) => ({ title: r.title, message: r.message ?? 'Không rõ lý do' })) }
}

/**
 * Duyệt hoặc trả về một công thức từ bảng đối chiếu. seen là updated_at của bản người duyệt đang xem: tác giả rút về sửa rồi gửi lại,
 * hoặc người khác đã duyệt trước, thì không làm gì.
 */
export async function decideReview(id: string, seen: string, action: 'published' | 'rejected', note: string, approved: string[]): Promise<{ ok: boolean; message?: string }> {
  if (action !== 'published' && action !== 'rejected') return { ok: false, message: 'Thao tác không hợp lệ.' }
  if (action === 'rejected' && !String(note ?? '').trim()) return { ok: false, message: 'Ghi chú cho tác giả biết cần sửa gì.' }
  const supabase = await createClient()
  const { data, error } = await supabase.from('recipes').select('status, updated_at').eq('id', String(id)).maybeSingle()
  if (error) return { ok: false, message: error.message }
  if (data?.status !== 'pending_review' || data.updated_at !== seen) {
    revalidatePath('/admin/recipes')
    return { ok: false, message: 'Công thức vừa được sửa hoặc đã có người xử lý. Bảng đối chiếu đã tải lại, hãy xem lại trước khi quyết định.' }
  }
  const r = await moderateRecipes(action, [id], note, approved)
  return { ok: r.done === 1, message: r.error ?? r.failed[0]?.message }
}

export async function moderateWarnings(status: string, ids: string[], note: string): Promise<BulkResult> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('moderate_warnings', { p_ids: clean(ids), p_status: String(status), p_note: String(note ?? '').trim() || null })
  if (error) return { done: 0, failed: [], error: error.message }
  const rows = (data ?? []) as { warning_id: string; ok: boolean; message: string | null }[]
  revalidatePath('/', 'layout')
  refreshTag('ingredients') // trang nguyên liệu lưu đệm cảnh báo và công thức đang dùng
  return { done: rows.filter((r) => r.ok).length, failed: rows.filter((r) => !r.ok).map((r) => ({ title: r.warning_id, message: r.message ?? 'Không rõ lý do' })) }
}

export async function setExpert(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_expert', { p_user: str(form, 'id'), p_title: str(form, 'expert_title').slice(0, 80) })
  await done(error, 'Đã cập nhật danh hiệu chuyên gia.', '#thanh-vien')
}

export async function setRole(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.from('profiles').update({ role: str(form, 'role') }).eq('id', str(form, 'id'))
  await done(error, 'Đã cập nhật vai trò.', '#thanh-vien')
}
