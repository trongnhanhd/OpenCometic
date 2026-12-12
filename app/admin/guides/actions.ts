'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const ING = /^ing_[a-z0-9_]+$/
const text = (f: FormData, k: string, max = 2000) => str(f, k).slice(0, max) || null

function num(f: FormData, k: string, lo: number, hi: number): number | null | 'bad' {
  const raw = str(f, k).replace(',', '.')
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= lo && n <= hi ? n : 'bad'
}

async function done(id: string, kind: 'ok' | 'err', msg: string, hash = ''): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath(`/admin/guides/${id}`)
  revalidatePath(`/ingredients/${id}`)
  redirect(`/admin/guides/${id}${hash}`)
}

async function admin() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/admin/guides')
  return supabase
}

export async function saveGuide(form: FormData) {
  const supabase = await admin()
  const id = str(form, 'ingredient_id')
  if (!ING.test(id)) redirect('/admin/guides')
  const role = str(form, 'role_vi').slice(0, 500)
  if (!role) await done(id, 'err', 'Cần ghi vai trò của nguyên liệu.')
  const phMin = num(form, 'ph_min', 0, 14)
  const phMax = num(form, 'ph_max', 0, 14)
  if (phMin === 'bad' || phMax === 'bad') await done(id, 'err', 'pH phải là số từ 0 đến 14.')
  if (typeof phMin === 'number' && typeof phMax === 'number' && phMin > phMax) await done(id, 'err', 'pH thấp nhất phải nhỏ hơn hoặc bằng pH cao nhất.')
  const pairs = str(form, 'pairs_with').split(/[\s,]+/).filter(Boolean)
  if (pairs.some((p) => !ING.test(p))) await done(id, 'err', 'Danh sách nguyên liệu kết hợp phải là mã dạng ing_…, cách nhau bởi dấu phẩy.')
  const urls = str(form, 'source_urls').split(/\s+/).filter(Boolean)
  if (urls.some((u) => !/^https:\/\/\S+$/.test(u))) await done(id, 'err', 'Mỗi nguồn phải là một đường dẫn https, mỗi dòng một nguồn.')
  const row = {
    ingredient_id: id,
    role_vi: role,
    ph_min: phMin,
    ph_max: phMax,
    ph_note_vi: text(form, 'ph_note_vi'),
    add_phase_vi: text(form, 'add_phase_vi'),
    pairs_with: [...new Set(pairs)],
    pairs_note_vi: text(form, 'pairs_note_vi'),
    avoid_vi: text(form, 'avoid_vi'),
    protection_vi: text(form, 'protection_vi'),
    notes_vi: text(form, 'notes_vi'),
    source_urls: [...new Set(urls)],
  }
  const { data, error } = await supabase.from('ingredient_guides').upsert(row, { onConflict: 'ingredient_id' }).select('ingredient_id')
  await done(id, error || !data?.length ? 'err' : 'ok', error ? error.message : data?.length ? 'Đã lưu hướng dẫn.' : 'Không lưu được (chỉ quản trị viên được sửa).')
}

export async function deleteGuide(form: FormData) {
  const supabase = await admin()
  const id = str(form, 'ingredient_id')
  const { error } = await supabase.from('ingredient_guides').delete().eq('ingredient_id', id)
  await done(id, error ? 'err' : 'ok', error ? error.message : 'Đã xoá hướng dẫn. Có thể khôi phục từ lịch sử bên dưới.')
}

export async function saveRange(form: FormData) {
  const supabase = await admin()
  const id = str(form, 'ingredient_id')
  if (!ING.test(id)) redirect('/admin/guides')
  const effect = str(form, 'effect_vi').slice(0, 200)
  const min = num(form, 'min_pct', 0, 100)
  const max = num(form, 'max_pct', 0, 100)
  if (!effect) await done(id, 'err', 'Cần ghi tác dụng.', '#khoang')
  if (typeof min !== 'number' || typeof max !== 'number' || min > max) await done(id, 'err', 'Khoảng nồng độ không hợp lệ (0–100%, thấp ≤ cao).', '#khoang')
  const rangeId = str(form, 'id')
  const row = {
    ingredient_id: id,
    effect_vi: effect,
    min_pct: min as number,
    max_pct: max as number,
    note_vi: text(form, 'note_vi', 1000),
    source_url: /^https:\/\/\S+$/.test(str(form, 'source_url')) ? str(form, 'source_url') : null,
    position: Number(str(form, 'position')) || 0,
  }
  const { data, error } = rangeId
    ? await supabase.from('ingredient_effect_ranges').update(row).eq('id', rangeId).select('id')
    : await supabase.from('ingredient_effect_ranges').insert({ ...row, id: `er_${id.slice(4)}_${crypto.randomUUID().slice(0, 8)}` }).select('id')
  await done(id, error || !data?.length ? 'err' : 'ok', error ? error.message : data?.length ? 'Đã lưu khoảng tác dụng.' : 'Không lưu được.', '#khoang')
}

export async function deleteRange(form: FormData) {
  const supabase = await admin()
  const id = str(form, 'ingredient_id')
  const { error } = await supabase.from('ingredient_effect_ranges').delete().eq('id', str(form, 'id'))
  await done(id, error ? 'err' : 'ok', error ? error.message : 'Đã xoá khoảng tác dụng.', '#khoang')
}

/** Đưa bản ghi về trạng thái trước lần sửa đã chọn */
export async function restoreRevision(form: FormData) {
  const supabase = await admin()
  const id = str(form, 'ingredient_id')
  const { data: rev } = await supabase.from('guide_revisions').select('table_name, row_id, op, old_row').eq('id', Number(str(form, 'rev'))).maybeSingle()
  if (!rev) await done(id, 'err', 'Không tìm thấy bản lưu.', '#lich-su')
  const table = rev!.table_name as 'ingredient_guides' | 'ingredient_effect_ranges'
  const key = table === 'ingredient_guides' ? 'ingredient_id' : 'id'
  const { error } = rev!.old_row
    ? await supabase.from(table).upsert(rev!.old_row as Record<string, unknown>, { onConflict: key })
    : await supabase.from(table).delete().eq(key, rev!.row_id)
  await done(id, error ? 'err' : 'ok', error ? error.message : 'Đã khôi phục về trước lần sửa đó.', '#lich-su')
}
