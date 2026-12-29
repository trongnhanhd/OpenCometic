'use server'

import { loadApproved } from '@/lib/approved-ingredients'
import { findSources, nameIndex, type NameIndex, type SourceHit, type SourceQuery } from '@/lib/post-sources'
import { SITE_URL } from '@/lib/supabase/env'

let names: { at: number; index: NameIndex } | null = null

/** Bảng tên của cả thư viện, dựng lại mỗi giờ */
async function ingredientNames(): Promise<NameIndex> {
  if (names && Date.now() - names.at < 3_600_000) return names.index
  const { data } = await loadApproved()
  if (!data.length) return names?.index ?? new Map() // thư viện chưa đọc được: vẫn tìm theo văn bản và bài viết
  names = { at: Date.now(), index: nameIndex(data) }
  return names.index
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

/** Tìm liên kết nguồn cho bài đang viết. Chỉ đọc dữ liệu công khai và không lưu gì. */
export async function findPostSources(q: SourceQuery): Promise<SourceHit[]> {
  const query = { category: text(q?.category, 20), title: text(q?.title, 200), body: text(q?.body, 20_000), ingredientId: text(q?.ingredientId, 80) || null }
  return findSources(query, await ingredientNames(), SITE_URL)
}
