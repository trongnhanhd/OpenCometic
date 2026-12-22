'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { parseResult, progress, type TestKind } from '@/lib/pif'
import { DOSSIER_SELECT, loadReadiness, normSnapshot, type DossierRow } from '@/lib/pif-load'
import { addDays, shortDay, vnToday, WAIT_DAYS } from '@/lib/reminders'
import { PIF_BUCKET, PIF_MAX_BYTES, PIF_MIME, sniffDoc } from '@/lib/pif-files'

const str = (f: FormData, k: string, max = 300) => String(f.get(k) ?? '').trim().slice(0, max)
const orNull = (s: string) => (s === '' ? null : s)
const UUID = /^[0-9a-f-]{36}$/
const ING = /^ing_[a-z0-9_]+$/
const isoDate = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null)

async function auth(back: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(back)}`)
  return { supabase, uid: data.user.id }
}

/** Mục đã đạt thì bỏ ngày hẹn, để không báo hẹn việc đã xong */
async function pruneReminders(id: string) {
  const supabase = await createClient()
  const { data } = await supabase.from('pif_dossiers').select(DOSSIER_SELECT).eq('id', id).maybeSingle()
  const d = data as unknown as DossierRow | null
  if (!d?.reminders || !Object.keys(d.reminders).length) return
  const { rules } = await loadReadiness(supabase, normSnapshot(d.snapshot), d)
  const open = new Set(rules.filter((r) => r.status !== 'ok').map((r) => String(r.no)))
  const keep = Object.fromEntries(Object.entries(d.reminders).filter(([no]) => open.has(no)))
  if (Object.keys(keep).length !== Object.keys(d.reminders).length) await supabase.from('pif_dossiers').update({ reminders: keep }).eq('id', id)
}

async function done(id: string, kind: 'ok' | 'err', msg: string, hash = ''): Promise<never> {
  if (kind === 'ok') await pruneReminders(id)
  await setFlash(kind, msg)
  revalidatePath(`/my/pif/${id}`)
  redirect(`/my/pif/${id}${hash}`)
}

/** Lưu từ bảng bổ sung của một mục (back = muc-<số>) thì quay về mục đó, còn lại về thẻ tương ứng */
function backHash(form: FormData, fallback: string) {
  const b = str(form, 'back', 10)
  return /^muc-\d{1,2}$/.test(b) ? `#${b}` : fallback
}

function dossierId(form: FormData) {
  const id = str(form, 'id', 40)
  if (!UUID.test(id)) redirect('/my/pif')
  return id
}

/** Lập hồ sơ từ một công thức (chụp lại phiên bản đang có) */
export async function createDossier(form: FormData) {
  const recipeId = str(form, 'recipe_id', 60)
  const slug = str(form, 'slug', 200)
  const { supabase } = await auth(`/my/pif?recipe=${slug}`)
  const { data, error } = await supabase.rpc('create_pif_dossier', { p_recipe_id: recipeId })
  if (error) {
    await setFlash('err', error.message)
    redirect(`/my/pif?recipe=${encodeURIComponent(slug)}`)
  }
  await setFlash('ok', 'Đã lập hồ sơ nháp từ phiên bản hiện tại của công thức. Điền từng thẻ theo danh mục kiểm tra bên dưới.')
  revalidatePath('/my/pif')
  const focus = str(form, 'focus', 2)
  redirect(`/my/pif/${data as string}${/^\d{1,2}$/.test(focus) ? `#muc-${focus}` : ''}`)
}

/**
 * Thẻ I: thông tin hành chính, nhãn. Chỉ ghi những ô có trong form, để bảng bổ sung gửi vài ô mà không xoá ô khác.
 * Thẻ I đầy đủ gửi kèm full=1 (ô chọn không đánh dấu thì trình duyệt không gửi).
 */
export async function saveAdmin(form: FormData) {
  const id = dossierId(form)
  const hash = backHash(form, '#the-1')
  const full = form.get('full') === '1'
  const { supabase } = await auth(`/my/pif/${id}`)
  const patch: Record<string, unknown> = {}
  for (const [k, max] of [['brand', 120], ['product_name', 200], ['net_content', 60], ['batch_code_rule', 300], ['notification_no', 60], ['benefits_vi', 1000], ['usage_vi', 1000]] as const) {
    if (form.has(k)) patch[k] = orNull(str(form, k, max))
  }
  if (form.has('shelf_life_months')) {
    const shelf = Number(str(form, 'shelf_life_months', 3))
    patch.shelf_life_months = Number.isInteger(shelf) && shelf >= 1 && shelf <= 60 ? shelf : null
  }
  if (full) {
    patch.sensitive_use = form.get('sensitive_use') === 'on'
    patch.responsible = { name: str(form, 'resp_name', 200), address: str(form, 'resp_address', 300), representative: str(form, 'resp_rep', 200) }
    patch.manufacturer = { name: str(form, 'mfr_name', 200), address: str(form, 'mfr_address', 300) }
  } else if (form.has('resp_name')) {
    const { data } = await supabase.from('pif_dossiers').select('responsible').eq('id', id).maybeSingle()
    if (!data) redirect('/my/pif')
    patch.responsible = { ...(data.responsible as Record<string, string> | null), name: str(form, 'resp_name', 200) }
  }
  if (Object.keys(patch).length === 0) await done(id, 'err', 'Chưa có ô nào để lưu.', hash)
  const { error } = await supabase.from('pif_dossiers').update(patch).eq('id', id)
  if (error) await done(id, 'err', `Không lưu được: ${error.message}`, hash)
  await done(id, 'ok', 'Đã lưu thông tin nhãn và hành chính.', hash)
}

/** Thẻ I: lời quảng cáo và căn cứ từng lời */
export async function saveClaims(form: FormData) {
  const id = dossierId(form)
  const hash = backHash(form, '#loi-quang-cao')
  const { supabase } = await auth(`/my/pif/${id}`)
  const evidence: Record<string, string> = {}
  for (const [k, v] of form.entries()) {
    if (k.startsWith('ev:') && typeof v === 'string' && v.trim()) evidence[k.slice(3).slice(0, 200)] = v.trim().slice(0, 500)
  }
  const { error } = await supabase.from('pif_dossiers').update({ claim_text: orNull(str(form, 'claim_text', 500)), claim_evidence: evidence }).eq('id', id)
  if (error) await done(id, 'err', `Không lưu được: ${error.message}`, hash)
  await done(id, 'ok', 'Đã lưu lời quảng cáo và căn cứ.', hash)
}

/** Thẻ II: nơi mua và số lô */
export async function saveMaterial(form: FormData) {
  const id = dossierId(form)
  const ing = str(form, 'ingredient_id', 80)
  if (!ING.test(ing)) redirect(`/my/pif/${id}`)
  const { supabase } = await auth(`/my/pif/${id}`)
  const { error } = await supabase.from('pif_materials')
    .update({ supplier_name: orNull(str(form, 'supplier_name', 200)), lot_no: orNull(str(form, 'lot_no', 100)) })
    .eq('dossier_id', id).eq('ingredient_id', ing)
  if (error) await done(id, 'err', `Không lưu được: ${error.message}`, '#the-2')
  await done(id, 'ok', 'Đã lưu nguyên liệu.', '#the-2')
}

const DOSSIER_FILES = { gmp: 'gmp_path', safety: 'safety_report_path', cv: 'assessor_cv_path', efficacy: 'efficacy_path' } as const
const MATERIAL_FILES = { coa: 'coa_path', sds: 'sds_path', ifra: 'ifra_path', spec: 'spec_path' } as const

/** Tải một tệp vào thư mục riêng của chủ hồ sơ, ghi đường dẫn vào hồ sơ hoặc dòng nguyên liệu, xoá tệp cũ. */
export async function uploadFile(form: FormData) {
  const id = dossierId(form)
  const target = str(form, 'target', 120)
  const hash = backHash(form, target.startsWith('mat:') ? '#the-2' : target === 'gmp' ? '#the-1' : '#the-4')
  const { supabase, uid } = await auth(`/my/pif/${id}`)
  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) await done(id, 'err', 'Chọn một tệp để tải lên.', hash)
  const f = file as File
  if (f.size > PIF_MAX_BYTES) await done(id, 'err', 'Tệp tối đa 10 MB.', hash)
  const bytes = new Uint8Array(await f.arrayBuffer())
  const ext = sniffDoc(bytes)
  if (!ext) await done(id, 'err', 'Chỉ nhận PDF, JPEG hoặc PNG.', hash)

  let column: string
  let oldPath: string | null = null
  let ing: string | null = null
  if (target.startsWith('mat:')) {
    const [, kind, ingId] = target.split(':')
    if (!(kind in MATERIAL_FILES) || !ING.test(ingId ?? '')) redirect(`/my/pif/${id}`)
    column = MATERIAL_FILES[kind as keyof typeof MATERIAL_FILES]
    ing = ingId
    const { data } = await supabase.from('pif_materials').select(column).eq('dossier_id', id).eq('ingredient_id', ing).maybeSingle()
    if (!data) await done(id, 'err', 'Không tìm thấy nguyên liệu trong hồ sơ.', hash)
    oldPath = (data as unknown as Record<string, string | null> | null)?.[column] ?? null
  } else {
    if (!(target in DOSSIER_FILES)) redirect(`/my/pif/${id}`)
    column = DOSSIER_FILES[target as keyof typeof DOSSIER_FILES]
    const { data } = await supabase.from('pif_dossiers').select(column).eq('id', id).maybeSingle()
    if (!data) redirect('/my/pif')
    oldPath = (data as unknown as Record<string, string | null> | null)?.[column] ?? null
  }

  const path = `${uid}/${id}/${target.replace(/:/g, '-')}-${randomUUID().slice(0, 8)}.${ext}`
  const { error: upErr } = await supabase.storage.from(PIF_BUCKET).upload(path, bytes, { contentType: PIF_MIME[ext!], upsert: false })
  if (upErr) await done(id, 'err', `Không tải được tệp: ${upErr.message}`, hash)
  const q = ing
    ? supabase.from('pif_materials').update({ [column]: path }).eq('dossier_id', id).eq('ingredient_id', ing)
    : supabase.from('pif_dossiers').update({ [column]: path }).eq('id', id)
  const { error } = await q
  if (error) {
    await supabase.storage.from(PIF_BUCKET).remove([path])
    await done(id, 'err', `Không lưu được: ${error.message}`, hash)
  }
  if (oldPath) await supabase.storage.from(PIF_BUCKET).remove([oldPath])
  await done(id, 'ok', 'Đã tải tệp lên.', hash)
}

/** Thẻ IV: người đánh giá an toàn và ngày ký */
export async function saveAssessor(form: FormData) {
  const id = dossierId(form)
  const hash = backHash(form, '#the-4')
  const { supabase } = await auth(`/my/pif/${id}`)
  const signed = isoDate(str(form, 'safety_signed_on', 10))
  const { error } = await supabase.from('pif_dossiers').update({ assessor_name: orNull(str(form, 'assessor_name', 200)), safety_signed_on: signed }).eq('id', id)
  if (error) await done(id, 'err', `Không lưu được: ${error.message}`, hash)
  await done(id, 'ok', 'Đã lưu người đánh giá an toàn.', hash)
}

/** Thẻ III: thêm phiếu kiểm nghiệm */
export async function addTest(form: FormData) {
  const id = dossierId(form)
  const hash = backHash(form, '#the-3')
  const { supabase, uid } = await auth(`/my/pif/${id}`)
  const kind = str(form, 'kind', 20) as TestKind
  if (!['micro', 'heavy_metal', 'ph', 'stability', 'challenge'].includes(kind)) redirect(`/my/pif/${id}`)
  const results: Record<string, number | boolean> = {}
  const numKeys = kind === 'micro' ? ['tamc'] : kind === 'heavy_metal' ? ['hg', 'pb', 'as', 'cd'] : kind === 'ph' ? ['ph'] : []
  for (const k of numKeys) {
    const v = parseResult(str(form, k, 20))
    if (v !== null) results[k] = v
  }
  if (kind === 'micro') for (const k of ['pa', 'sa', 'ca']) {
    const v = str(form, k, 10)
    if (v === 'absent') results[k] = false
    if (v === 'present') results[k] = true
  }
  if (kind === 'challenge') {
    const v = str(form, 'verdict', 10)
    if (v === 'A' || v === 'B' || v === 'fail') results.criteria_a = v === 'A'
  }

  let reportPath: string | null = null
  const file = form.get('file')
  if (file instanceof File && file.size > 0) {
    if (file.size > PIF_MAX_BYTES) await done(id, 'err', 'Tệp tối đa 10 MB.', hash)
    const bytes = new Uint8Array(await file.arrayBuffer())
    const ext = sniffDoc(bytes)
    if (!ext) await done(id, 'err', 'Chỉ nhận PDF, JPEG hoặc PNG.', hash)
    reportPath = `${uid}/${id}/test-${kind}-${randomUUID().slice(0, 8)}.${ext}`
    const { error: upErr } = await supabase.storage.from(PIF_BUCKET).upload(reportPath, bytes, { contentType: PIF_MIME[ext!], upsert: false })
    if (upErr) await done(id, 'err', `Không tải được tệp: ${upErr.message}`, hash)
  }
  const { error } = await supabase.from('pif_tests').insert({
    dossier_id: id, kind, lab_name: orNull(str(form, 'lab_name', 200)), tested_on: isoDate(str(form, 'tested_on', 10)), report_path: reportPath, results,
  })
  if (error) {
    if (reportPath) await supabase.storage.from(PIF_BUCKET).remove([reportPath])
    await done(id, 'err', `Không lưu được: ${error.message}`, hash)
  }
  await done(id, 'ok', 'Đã thêm phiếu kiểm nghiệm.', hash)
}

export async function deleteTest(form: FormData) {
  const id = dossierId(form)
  const testId = Number(str(form, 'test_id', 20))
  const { supabase } = await auth(`/my/pif/${id}`)
  const { data } = await supabase.from('pif_tests').select('report_path').eq('id', testId).eq('dossier_id', id).maybeSingle()
  await supabase.from('pif_tests').delete().eq('id', testId).eq('dossier_id', id)
  if (data?.report_path) await supabase.storage.from(PIF_BUCKET).remove([data.report_path])
  await done(id, 'ok', 'Đã xoá phiếu.', '#the-3')
}

/** Nút Lưu hồ sơ: chưa có hồ sơ thì lập, gắn bộ mẫu của mẻ, rồi về Công thức của tôi (công thức của người khác thì về danh sách hồ sơ) */
export async function saveDossier(form: FormData) {
  const slug = str(form, 'slug', 200)
  const recipeId = str(form, 'recipe_id', 60)
  const makeId = Number(str(form, 'make_id', 20))
  const back = `/my/pif?recipe=${encodeURIComponent(slug)}`
  const { supabase, uid } = await auth(back)
  const fail = async (msg: string): Promise<never> => {
    await setFlash('err', msg)
    redirect(back)
  }
  let id = str(form, 'id', 40)
  if (!UUID.test(id)) {
    const { data, error } = await supabase.rpc('create_pif_dossier', { p_recipe_id: recipeId })
    if (error) await fail(error.message)
    id = data as string
  }
  if (Number.isInteger(makeId) && makeId > 0) {
    const { data, error } = await supabase.from('pif_dossiers').update({ stability_make_id: makeId }).eq('id', id).select('id')
    if (error || !data?.length) await fail(error?.message ?? 'Cần gói Pro để lưu hồ sơ.')
  }
  await pruneReminders(id)
  const { data: r } = await supabase.from('recipes').select('author_id').eq('id', recipeId).maybeSingle()
  await setFlash('ok', 'Đã lưu hồ sơ. Bấm “Mở hồ sơ” ở công thức để bổ sung tiếp bất cứ lúc nào.')
  revalidatePath('/my', 'layout')
  redirect(r?.author_id === uid ? '/my#cong-thuc-cua-toi' : '/my/pif')
}

/** Thẻ III: gắn mẻ có bộ mẫu thử nhanh */
export async function linkStability(form: FormData) {
  const id = dossierId(form)
  const makeId = Number(str(form, 'make_id', 20))
  const { supabase } = await auth(`/my/pif/${id}`)
  const { error } = await supabase.from('pif_dossiers').update({ stability_make_id: Number.isInteger(makeId) && makeId > 0 ? makeId : null }).eq('id', id)
  if (error) await done(id, 'err', error.message, '#the-3')
  await done(id, 'ok', makeId > 0 ? 'Đã gắn bộ mẫu tự thử.' : 'Đã bỏ gắn bộ mẫu.', '#the-3')
}

/** Hẹn ngày làm tiếp một mục phải chờ; để trống ngày là bỏ hẹn */
export async function setReminder(form: FormData) {
  const id = dossierId(form)
  const no = Number(str(form, 'no', 2))
  const { supabase } = await auth(`/my/pif/${id}`)
  if (!WAIT_DAYS[no]) redirect(`/my/pif/${id}`)
  const clear = str(form, 'clear', 1) === '1'
  const day = isoDate(str(form, 'day', 10))
  const today = vnToday()
  if (!clear && (!day || day <= today || day > addDays(today, 366))) await done(id, 'err', 'Chọn ngày hẹn từ ngày mai tới một năm sau.', `#muc-${no}`)
  const { data } = await supabase.from('pif_dossiers').select('reminders').eq('id', id).maybeSingle()
  if (!data) redirect('/my/pif')
  const reminders = { ...((data.reminders ?? {}) as Record<string, string>) }
  delete reminders[no]
  if (!clear) reminders[no] = day!
  const { data: saved, error } = await supabase.from('pif_dossiers').update({ reminders }).eq('id', id).select('id')
  if (error || !saved?.length) await done(id, 'err', error?.message ?? 'Cần gói Pro để sửa hồ sơ.', `#muc-${no}`)
  await done(id, 'ok', clear ? 'Đã bỏ hẹn.' : `Đã hẹn ngày ${shortDay(day!)}. Tới ngày trang báo ở chuông thông báo.`, clear ? `#muc-${no}` : '#san-sang')
}

/** Đổi trạng thái: chỉ 'ready' khi mọi mục kiểm tra đều đạt (CSDL chặn thêm phần đánh giá an toàn) */
export async function setStatus(form: FormData) {
  const id = dossierId(form)
  const status = str(form, 'status', 10)
  if (!['draft', 'ready', 'archived'].includes(status)) redirect(`/my/pif/${id}`)
  const { supabase } = await auth(`/my/pif/${id}`)
  if (status === 'ready') {
    const { data } = await supabase.from('pif_dossiers').select(DOSSIER_SELECT).eq('id', id).maybeSingle()
    if (!data) redirect('/my/pif')
    const d = data as unknown as DossierRow
    const { rules } = await loadReadiness(supabase, normSnapshot(d.snapshot), d)
    const p = progress(rules)
    if (!p.ready) await done(id, 'err', `Còn ${p.total - p.ok} mục chưa đạt trong danh mục kiểm tra.`)
  }
  const { error } = await supabase.from('pif_dossiers').update({ status }).eq('id', id)
  if (error) await done(id, 'err', error.message)
  await done(id, 'ok', status === 'ready' ? 'Hồ sơ đã sẵn sàng.' : status === 'archived' ? 'Đã lưu trữ hồ sơ.' : 'Hồ sơ trở về bản nháp.')
}

export async function deleteDossier(form: FormData) {
  const id = dossierId(form)
  const { supabase, uid } = await auth('/my/pif')
  const { data: files } = await supabase.storage.from(PIF_BUCKET).list(`${uid}/${id}`, { limit: 1000 })
  const { error } = await supabase.from('pif_dossiers').delete().eq('id', id)
  if (error) await done(id, 'err', error.message)
  if (files?.length) await supabase.storage.from(PIF_BUCKET).remove(files.map((f) => `${uid}/${id}/${f.name}`))
  await setFlash('ok', 'Đã xoá hồ sơ và các tệp đã tải lên.')
  revalidatePath('/my/pif')
  redirect('/my/pif')
}
