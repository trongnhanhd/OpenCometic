'use client'

import { useEffect, useTransition } from 'react'
import { toggleFavorite } from '@/app/recipes/[slug]/actions'
import { takeSave } from '@/lib/login-prompt'

/** Khách bấm Lưu rồi mới đăng nhập: lưu nốt khi họ quay lại trang công thức */
export default function SaveAfterLogin({ recipeId, slug, saved }: { recipeId: string; slug: string; saved: boolean }) {
  const [, start] = useTransition()
  useEffect(() => {
    if (!takeSave(recipeId) || saved) return
    const form = new FormData()
    form.set('slug', slug)
    form.set('recipe_id', recipeId)
    form.set('on', '1')
    start(() => toggleFavorite(form))
  }, [recipeId, slug, saved])
  return null
}
