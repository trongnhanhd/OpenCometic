import { fail, ok } from './http'
import { getTopIngredients } from './ingredients.service'

export async function getTop(): Promise<Response> {
  try {
    return ok(await getTopIngredients())
  } catch (error) {
    return fail(error, 'GET /api/ingredients/top')
  }
}
