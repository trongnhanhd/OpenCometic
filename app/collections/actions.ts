'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SLUG = /^[\w-]{1,200}$/
/** Chỉ quay về đường dẫn nội bộ đã biết */
const safeBack = (b: string, fallback: string) => (/^\/(recipes|collections|u|my)\/[\w/#-]*$/.test(b) ? b : fallback)

async function done(path: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath(path.split('#')[0])
  redirect(path)
}

async function requireUser(next: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return supabase
}

export async function createCollection(form: FormData) {
  const supabase = await requireUser('/my/collections')
  const title = str(form, 'title').slice(0, 100)
  if (title.length < 2) await done('/my/collections', 'err', 'Tên bộ sưu tập cần ít nhất 2 ký tự.')
  const { data, error } = await supabase
    .from('collections')
    .insert({ title, description: str(form, 'description').slice(0, 500) || null, is_public: form.get('is_public') === 'on' })
    .select('id')
    .single()
  if (error) await done('/my/collections', 'err', error.message)
  await done(`/collections/${data!.id}`, 'ok', 'Đã tạo bộ sưu tập.')
}

export async function updateCollection(form: FormData) {
  const id = Number(str(form, 'id'))
  const supabase = await requireUser(`/collections/${id}`)
  const title = str(form, 'title').slice(0, 100)
  if (title.length < 2) await done(`/collections/${id}`, 'err', 'Tên bộ sưu tập cần ít nhất 2 ký tự.')
  const { error } = await supabase
    .from('collections')
    .update({ title, description: str(form, 'description').slice(0, 500) || null, is_public: form.get('is_public') === 'on' })
    .eq('id', id)
  await done(`/collections/${id}`, error ? 'err' : 'ok', error ? error.message : 'Đã lưu bộ sưu tập.')
}

export async function deleteCollection(form: FormData) {
  const supabase = await requireUser('/my/collections')
  const { data, error } = await supabase.from('collections').delete().eq('id', Number(str(form, 'id'))).select('id')
  await done('/my/collections', error || !data?.length ? 'err' : 'ok', error ? error.message : data?.length ? 'Đã xoá bộ sưu tập.' : 'Không xoá được bộ sưu tập này.')
}

/** Thêm công thức vào bộ có sẵn, hoặc tạo bộ mới (new_title) rồi thêm. */
export async function addToCollection(form: FormData) {
  const slug = str(form, 'slug')
  if (!SLUG.test(slug)) redirect('/')
  const back = `/recipes/${slug}`
  const supabase = await requireUser(back)
  let id = Number(str(form, 'collection_id'))
  const newTitle = str(form, 'new_title').slice(0, 100)
  if (newTitle) {
    if (newTitle.length < 2) await done(back, 'err', 'Tên bộ sưu tập cần ít nhất 2 ký tự.')
    const { data, error } = await supabase.from('collections').insert({ title: newTitle }).select('id').single()
    if (error) await done(back, 'err', error.message)
    id = data!.id
  }
  if (!(id > 0)) await done(back, 'err', 'Chọn bộ sưu tập hoặc đặt tên bộ mới.')
  const { error } = await supabase.from('collection_items').insert({ collection_id: id, recipe_id: str(form, 'recipe_id'), note: str(form, 'note').slice(0, 300) || null })
  if (error?.code === '23505') await done(back, 'ok', 'Công thức đã có trong bộ sưu tập này.')
  await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã thêm vào bộ sưu tập.')
}

export async function removeFromCollection(form: FormData) {
  const id = Number(str(form, 'collection_id'))
  const supabase = await requireUser(`/collections/${id}`)
  const { error } = await supabase.from('collection_items').delete().eq('collection_id', id).eq('recipe_id', str(form, 'recipe_id'))
  await done(`/collections/${id}`, error ? 'err' : 'ok', error ? error.message : 'Đã bỏ công thức khỏi bộ.')
}

export async function toggleFollow(form: FormData) {
  const author = str(form, 'author_id')
  if (!UUID.test(author)) redirect('/')
  const back = safeBack(str(form, 'back'), `/u/${author}`)
  const supabase = await requireUser(back)
  const on = str(form, 'on') === '1'
  const { error } = on
    ? await supabase.from('author_follows').insert({ author_id: author })
    : await supabase.from('author_follows').delete().eq('author_id', author)
  if (error?.code === '23505') await done(back, 'ok', 'Bạn đã theo dõi tác giả này.')
  await done(back, error ? 'err' : 'ok', error ? error.message : on ? 'Đã theo dõi. Bạn sẽ nhận thông báo khi tác giả xuất bản công thức mới.' : 'Đã bỏ theo dõi.')
}
