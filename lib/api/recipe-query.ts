import { CATEGORY, DIFFICULTY, SKIN_TYPE } from '../labels.ts'
import { REGION_CODES } from '../legal.ts'
import { ApiError, type FieldError } from './http.ts'

export const RECIPE_SORTS = ['name', 'rating', 'fit'] as const
export type RecipeQuery = {
  category?: string
  skinType?: string
  region?: string
  difficulty?: string
  /** Công thức phải có đủ mọi tag */
  tags: string[]
  /** Bỏ trống: cả công thức mở lẫn Pro */
  isPro?: boolean
  search?: string
  /** Bỏ trống: theo độ hợp da khi có skinType, còn lại theo tên */
  sort?: (typeof RECIPE_SORTS)[number]
  page: number
  limit: number
}

const MAX = { limit: 48, page: 1000, tags: 10, search: 100 }

/** Kiểm tham số của GET /api/recipes. Tham số để trống coi như không gửi; sai thì báo mọi chỗ sai trong một lần. */
export function parseRecipeQuery(params: URLSearchParams): RecipeQuery {
  const errors: FieldError[] = []
  const read = (field: string) => params.get(field)?.trim() || undefined
  const oneOf = (field: string, allowed: readonly string[]) => {
    const v = read(field)
    if (v === undefined || allowed.includes(v)) return v
    errors.push({ field, message: `Chỉ nhận: ${allowed.join(', ')}` })
  }
  const integer = (field: string, fallback: number, max: number) => {
    const v = read(field)
    if (v === undefined) return fallback
    const n = /^\d{1,6}$/.test(v) ? Number(v) : 0
    if (n >= 1 && n <= max) return n
    errors.push({ field, message: `Phải là số nguyên từ 1 đến ${max}` })
    return fallback
  }

  // Nhận cả ?tags=vegan,nut_free lẫn ?tags=vegan&tags=nut_free
  const tags = [...new Set(params.getAll('tags').flatMap((t) => t.split(',')).map((t) => t.trim()).filter(Boolean))]
  if (tags.length > MAX.tags) errors.push({ field: 'tags', message: `Tối đa ${MAX.tags} tag` })
  if (tags.some((t) => !/^[a-z0-9_-]{1,40}$/.test(t))) errors.push({ field: 'tags', message: 'Mã tag chỉ gồm chữ thường không dấu, số, gạch dưới, gạch nối' })

  const search = read('search')
  if (search && search.length > MAX.search) errors.push({ field: 'search', message: `Tối đa ${MAX.search} ký tự` })

  const isPro = oneOf('isPro', ['true', 'false'])
  const query: RecipeQuery = {
    category: oneOf('category', Object.keys(CATEGORY)),
    skinType: oneOf('skinType', Object.keys(SKIN_TYPE)),
    region: oneOf('region', REGION_CODES),
    difficulty: oneOf('difficulty', Object.keys(DIFFICULTY)),
    tags,
    isPro: isPro === undefined ? undefined : isPro === 'true',
    search,
    sort: oneOf('sort', RECIPE_SORTS) as RecipeQuery['sort'],
    page: integer('page', 1, MAX.page),
    limit: integer('limit', 12, MAX.limit),
  }
  if (errors.length) throw new ApiError(400, 'INVALID_QUERY', 'Tham số không hợp lệ', errors)
  return query
}
