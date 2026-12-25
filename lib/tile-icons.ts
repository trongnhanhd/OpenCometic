import type { IconName } from '@/components/Icon'
import type { TemplateCategory } from './formula-templates'

// Biểu tượng minh hoạ của các ô, dùng chung để cùng một loại luôn có cùng một hình
const CATEGORY_ICON: Record<string, IconName> = {
  face_care: 'face', skin_care: 'water_drop', body_care: 'spa', lip_care: 'sentiment_satisfied', hair_care: 'content_cut', other: 'science',
}
export const categoryIcon = (c: string | null | undefined): IconName => CATEGORY_ICON[c ?? ''] ?? 'science'

const FUNCTION_ICON: Record<string, IconName> = {
  emollient: 'spa', active: 'bolt', humectant: 'water_drop', thickener: 'layers', emulsifier: 'blender', co_emulsifier: 'join_inner',
  preservative: 'shield', preservative_booster: 'add_moderator', surfactant: 'bubble_chart', botanical_extract: 'eco', exfoliant: 'grain',
  ph_adjuster: 'balance', solvent: 'opacity', antioxidant: 'health_and_safety', fragrance: 'air', conditioning: 'brush', wax: 'hexagon',
  butter: 'nutrition', colorant: 'palette',
}
export const functionIcon = (f: string | null | undefined): IconName => FUNCTION_ICON[f ?? ''] ?? 'science'

const FORUM_ICON: Record<string, IconName> = {
  discussion: 'forum', question: 'help', recipe: 'science', active: 'bolt', product: 'inventory_2', review: 'star', law: 'gavel', news: 'newspaper',
}
export const forumIcon = (c: string): IconName => FORUM_ICON[c] ?? 'forum'

export const TEMPLATE_ICON: Record<TemplateCategory, IconName> = {
  'duong-mat': 'face', 'lam-sach': 'soap', 'trang-diem-nen': 'palette', 'trang-diem-mat': 'visibility', moi: 'sentiment_satisfied',
  toc: 'content_cut', 'duong-the': 'spa', 'bao-ve': 'shield', massage: 'self_care', khac: 'local_florist', 'thu-thuat': 'warning',
}

/** Cây minh hoạ và nền màu của từng nhóm công thức mẫu; nền trùng với nhóm sản phẩm của công thức mở (app/globals.css, data-cat) */
export const TEMPLATE_PLANT: Record<TemplateCategory, { plant: string; cat: string }> = {
  'duong-mat': { plant: 'hoa-hong', cat: 'face_care' }, 'lam-sach': { plant: 'la-thom', cat: 'other' }, 'trang-diem-nen': { plant: 'hoa-mo', cat: 'lip_care' },
  'trang-diem-mat': { plant: 'oai-huong', cat: 'body_care' }, moi: { plant: 'tra-hoa', cat: 'lip_care' }, toc: { plant: 'canh-hat', cat: 'hair_care' },
  'duong-the': { plant: 'qua-bo', cat: 'body_care' }, 'bao-ve': { plant: 'nha-dam', cat: 'skin_care' }, massage: { plant: 'cuc-kim-tien', cat: 'hair_care' },
  khac: { plant: 'hoa-nhai', cat: 'other' }, 'thu-thuat': { plant: 'cam', cat: 'hair_care' },
}
