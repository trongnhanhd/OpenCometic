// Nhãn tiếng Anh cho các trang /en (chỉ phần dữ liệu có cấu trúc: INCI, tỷ lệ, pha, thông số).
export const CATEGORY_EN: Record<string, string> = {
  lip_care: 'Lip care',
  body_care: 'Body care',
  skin_care: 'Skin care',
  face_care: 'Face care',
  hair_care: 'Hair care',
  other: 'Other',
}
export const PRODUCT_TYPE_EN: Record<string, string> = { leave_on: 'Leave-on', rinse_off: 'Rinse-off' }
export const DIFFICULTY_EN: Record<string, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }
export const SKIN_EN: Record<string, string> = {
  all: 'All skin types',
  dry: 'Dry',
  normal: 'Normal',
  oily: 'Oily',
  combination: 'Combination',
  sensitive: 'Sensitive',
  hair_all: 'All hair types',
}
export const FUNCTION_EN: Record<string, string> = {
  emollient: 'Emollient',
  active: 'Active',
  humectant: 'Humectant',
  thickener: 'Thickener',
  emulsifier: 'Emulsifier',
  co_emulsifier: 'Co-emulsifier',
  preservative: 'Preservative',
  preservative_booster: 'Preservative booster',
  surfactant: 'Surfactant',
  botanical_extract: 'Botanical extract',
  exfoliant: 'Exfoliant',
  ph_adjuster: 'pH adjuster',
  solvent: 'Solvent',
  antioxidant: 'Antioxidant',
  fragrance: 'Fragrance',
  conditioning: 'Conditioning',
  wax: 'Wax',
  butter: 'Butter',
  colorant: 'Colorant',
  film_former: 'Film former',
  absorbent: 'Absorbent',
  opacifier: 'Opacifier',
  bulking: 'Bulking agent',
  plasticiser: 'Plasticiser',
  emulsion_stabiliser: 'Emulsion stabiliser',
  solubiliser: 'Solubiliser',
  foam_booster: 'Foam booster',
  antifoam: 'Antifoaming agent',
  uv_filter: 'UV filter',
  skin_protecting: 'Skin protecting',
  soothing: 'Soothing',
  brightening: 'Brightening',
  astringent: 'Astringent',
  cooling: 'Cooling',
  antidandruff: 'Antidandruff',
  deodorant: 'Deodorant',
  hair_fixing: 'Hair fixing',
  antimicrobial: 'Antimicrobial',
  chelator: 'Chelating agent',
}
export const SEVERITY_EN: Record<string, string> = { info: 'Note', warning: 'Warning', danger: 'Danger' }
export const en = (map: Record<string, string>, key: string | null | undefined) => (key ? map[key] ?? key.replace(/_/g, ' ') : '')
export const LICENSE_URL_EN = 'https://creativecommons.org/licenses/by-sa/4.0/'
export const num = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })
