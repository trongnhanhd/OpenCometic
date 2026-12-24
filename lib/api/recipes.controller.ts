import { createPublicClient } from '../supabase/server'
import { fail, ok } from './http'
import { parseRecipeQuery } from './recipe-query'
import { listRecipes } from './recipes.service'

/** Đọc bằng quyền khách: ai gọi cũng chỉ thấy công thức đang đăng */
export async function getRecipes(request: Request): Promise<Response> {
  try {
    const query = parseRecipeQuery(new URL(request.url).searchParams)
    return ok(await listRecipes(createPublicClient(), query))
  } catch (error) {
    return fail(error, 'GET /api/recipes')
  }
}
