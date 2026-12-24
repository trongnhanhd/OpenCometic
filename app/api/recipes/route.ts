import { getRecipes } from '@/lib/api/recipes.controller'

/** GET /api/recipes?category=&skinType=&region=&difficulty=&tags=&isPro=&search=&sort=name|rating&page=&limit= */
export const GET = getRecipes
