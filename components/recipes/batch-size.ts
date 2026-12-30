'use client'

import { useEffect, useSyncExternalStore } from 'react'

/**
 * Cỡ mẻ đang chọn ở bảng thành phần (BatchCalculator), để các nút “Làm từng bước” nằm ngoài bảng mở đúng cỡ đó (MakeLink).
 * null: chưa chọn cỡ khác mẻ chuẩn, trang làm từng bước tự lấy mẻ chuẩn.
 */
let picked: { slug: string; grams: number } | null = null
const listeners = new Set<() => void>()
const listen = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }
const put = (v: typeof picked) => { picked = v; listeners.forEach((cb) => cb()) }

/** Bảng thành phần báo cỡ mẻ đang chọn; rời trang thì bỏ, vì mở lại trang bảng cũng về mẻ chuẩn */
export function usePublishBatch(slug: string, grams: number | null) {
  useEffect(() => {
    put(grams == null ? null : { slug, grams })
    return () => put(null)
  }, [slug, grams])
}

export const usePickedBatch = () => useSyncExternalStore(listen, () => picked, () => null)
