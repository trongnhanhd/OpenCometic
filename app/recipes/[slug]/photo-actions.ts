'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { MIME, PHOTO_BUCKET, PHOTO_MAX_BYTES, sniffImage } from '@/lib/photos'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const SLUG = /^[\w-]{1,200}$/

async function done(slug: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath(`/recipes/${slug}`)
  redirect(`/recipes/${slug}#anh`)
}

export async function uploadPhoto(form: FormData) {
  const slug = str(form, 'slug')
  if (!SLUG.test(slug)) redirect('/')
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=/recipes/${slug}`)
  const file = form.get('photo')
  if (!(file instanceof File) || file.size === 0) await done(slug, 'err', 'Chọn một ảnh để tải lên.')
  const f = file as File
  if (f.size > PHOTO_MAX_BYTES) await done(slug, 'err', 'Ảnh tối đa 3 MB. Hãy thu nhỏ ảnh rồi thử lại.')
  const bytes = new Uint8Array(await f.arrayBuffer())
  const ext = sniffImage(bytes)
  if (!ext) await done(slug, 'err', 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.')
  const path = `${data.user.id}/${randomUUID()}.${ext}`
  const { error: upErr } = await supabase.storage.from(PHOTO_BUCKET).upload(path, bytes, { contentType: MIME[ext!], upsert: false })
  if (upErr) await done(slug, 'err', `Không tải được ảnh: ${upErr.message}`)
  const makeId = Number(str(form, 'make_id'))
  const { error } = await supabase.from('recipe_photos').insert({
    recipe_id: str(form, 'recipe_id'),
    make_id: Number.isInteger(makeId) && makeId > 0 ? makeId : null,
    path,
    caption: str(form, 'caption').slice(0, 300) || null,
  })
  if (error) {
    await supabase.storage.from(PHOTO_BUCKET).remove([path])
    await done(slug, 'err', `Không lưu được ảnh: ${error.message}`)
  }
  await done(slug, 'ok', 'Đã tải ảnh lên. Ảnh sẽ hiện công khai sau khi điều hành viên duyệt.')
}

export async function deletePhoto(form: FormData) {
  const slug = str(form, 'slug')
  if (!SLUG.test(slug)) redirect('/')
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=/recipes/${slug}`)
  const { data: row, error } = await supabase.from('recipe_photos').delete().eq('id', Number(str(form, 'id'))).select('path').maybeSingle()
  if (row?.path) await supabase.storage.from(PHOTO_BUCKET).remove([row.path])
  await done(slug, error || !row ? 'err' : 'ok', error ? error.message : row ? 'Đã xoá ảnh.' : 'Không xoá được ảnh này.')
}

export async function moderatePhotoAction(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('moderate_photo', {
    p_id: Number(str(form, 'id')),
    p_status: str(form, 'status'),
    p_note: str(form, 'note') || null,
  })
  const back = str(form, 'back') === 'admin' ? '/admin/photos' : null
  if (back) {
    await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật ảnh.')
    revalidatePath('/admin/photos')
    redirect(back)
  }
  const slug = str(form, 'slug')
  await done(SLUG.test(slug) ? slug : '', error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật ảnh.')
}
