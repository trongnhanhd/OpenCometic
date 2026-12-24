import { getTop } from '@/lib/api/ingredients.controller'

// Đọc bộ đệm lúc có người gọi, không dựng sẵn khi build
export const dynamic = 'force-dynamic'

/** GET /api/ingredients/top: 10 nguyên liệu có nhiều công thức dùng nhất, lưu đệm 2 giờ */
export const GET = getTop
