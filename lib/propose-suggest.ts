/**
 * Gợi ý tên cho biểu mẫu đề xuất nguyên liệu (/ingredients/propose): tên tiếng Anh, tên INCI theo chức năng.
 * Không gọi mạng nên kiểm thử chạy thẳng bằng Node (scripts/check-propose-suggest.mts).
 */
import { foldName } from './ingredient-names.ts'
import { ING_FUNCTION } from './ingredients.ts'

/** Tên INCI bỏ dấu cách, gạch nối, để so trùng: cùng cách tạo khoá với bảng inci_catalog */
export const inciKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Chức năng thêm sau → chức năng theo CosIng trong bảng inci_catalog, để biết thư viện đã có chất nào */
export const COSING_FN: Record<string, string[]> = {
  film_former: ['film-forming'],
  absorbent: ['absorbent'],
  opacifier: ['opacifying', 'pearlescent'],
  bulking: ['bulking'],
  plasticiser: ['plasticiser'],
  emulsion_stabiliser: ['emulsion-stabilising'],
  solubiliser: ['hydrotrope'],
  foam_booster: ['foam-boosting', 'foaming'],
  antifoam: ['antifoaming'],
  uv_filter: ['uv-filter', 'uv-absorber'],
  skin_protecting: ['skin-protecting'],
  soothing: ['soothing'],
  brightening: ['bleaching'],
  astringent: ['astringent'],
  cooling: ['refreshing'],
  antidandruff: ['antidandruff'],
  deodorant: ['deodorant', 'antiperspirant'],
  hair_fixing: ['hair-fixing'],
  antimicrobial: ['antimicrobial'],
  chelator: ['chelating'],
}

export type NewName = { inci: string; en: string; vi: string; fns: string[]; phase?: 'water' | 'oil' | 'solid'; url: string }

const page = (path: string) => `https://cosmileeurope.eu/${path}/`
/**
 * Tên INCI có thật mà thư viện chưa có. Tên và chức năng đối chiếu ngày 29/12/2026 với COSMILE Europe,
 * cơ sở dữ liệu INCI của Cosmetics Europe; `url` là trang của chính chất đó. Thêm chất mới thì phải mở trang của chất đó để đối chiếu.
 * Chất nào về sau đã vào thư viện thì biểu mẫu tự bỏ khỏi gợi ý.
 */
export const NEW_NAMES: NewName[] = [
  { inci: 'Glycereth-7', en: 'Glycereth-7', vi: 'Glycereth-7', fns: ['humectant', 'thickener'], phase: 'water', url: page('inci/detail/5939/glycereth-7') },
  { inci: 'Menthyl PCA', en: 'Menthyl PCA', vi: 'Menthyl PCA', fns: ['humectant', 'conditioning'], url: page('inci/detail/8833/menthyl-pca') },
  { inci: 'Methylheptylglycerin', en: 'Methylheptylglycerin', vi: 'Methylheptylglycerin', fns: ['humectant', 'deodorant'], url: page('inci/detail/29184/methylheptylglycerin') },
  { inci: 'Heptylglycerin', en: 'Heptylglycerin', vi: 'Heptylglycerin', fns: ['humectant', 'antimicrobial', 'deodorant', 'emollient'], url: page('inci/detail/27874/heptylglycerin') },
  { inci: 'Hydroxyectoin', en: 'Hydroxyectoin', vi: 'Hydroxyectoin', fns: ['conditioning', 'emollient', 'ph_adjuster'], phase: 'water', url: page('inci/detail/7075/hydroxyectoin') },
  { inci: 'Phytosteryl Isostearate', en: 'Phytosteryl isostearate', vi: 'Phytosteryl isostearat', fns: ['conditioning'], phase: 'oil', url: page('inci/detail/11674/phytosteryl-isostearate') },
  { inci: 'Phytosteryl/Octyldodecyl Lauroyl Glutamate', en: 'Phytosteryl/octyldodecyl lauroyl glutamate', vi: 'Phytosteryl/octyldodecyl lauroyl glutamat', fns: ['conditioning'], phase: 'oil', url: page('inci/detail/11689/phytosteryl-octyldodecyl-lauroyl-glutamate') },
  { inci: 'Polyacrylate Crosspolymer-11', en: 'Polyacrylate crosspolymer-11', vi: 'Polyacrylate crosspolymer-11', fns: ['thickener', 'emulsion_stabiliser'], phase: 'water', url: page('inci/detail/19988/polyacrylate-crosspolymer-11') },
  { inci: 'Polyglyceryl-10 Caprylate/Caprate', en: 'Polyglyceryl-10 caprylate/caprate', vi: 'Polyglyceryl-10 caprylat/caprat', fns: ['emulsifier', 'surfactant', 'solvent'], phase: 'water', url: page('inci/detail/19445/polyglyceryl-10-caprylate-caprate') },
  { inci: 'Sodium Behenoyl Lactylate', en: 'Sodium behenoyl lactylate', vi: 'Natri behenoyl lactylat', fns: ['emulsifier', 'surfactant'], phase: 'oil', url: page('inci/detail/14560/sodium-behenoyl-lactylate') },
  { inci: 'Ammonium Coco-Sulfate', en: 'Ammonium coco-sulfate', vi: 'Amoni coco sulfat', fns: ['surfactant', 'foam_booster', 'emulsifier'], phase: 'water', url: page('inci/detail/892/ammonium-coco-sulfate') },
  { inci: 'Zein', en: 'Zein (corn protein)', vi: 'Zein (đạm ngô)', fns: ['film_former', 'conditioning'], url: page('inci/detail/17080/zein') },
  { inci: 'Acrylates/Dimethicone Copolymer', en: 'Acrylates/dimethicone copolymer', vi: 'Acrylates/dimethicone copolymer', fns: ['film_former', 'conditioning'], phase: 'oil', url: page('inci/detail/385/acrylates-dimethicone-copolymer') },
  { inci: 'Polyester-8', en: 'Polyester-8', vi: 'Polyester-8', fns: ['film_former', 'conditioning'], phase: 'oil', url: page('inci/detail/12053/polyester-8') },
  { inci: 'Sodium Magnesium Aluminum Silicate', en: 'Sodium magnesium aluminum silicate', vi: 'Natri magie nhôm silicat', fns: ['absorbent'], url: page('inci/detail/24392/sodium-magnesium-aluminum-silicate') },
  { inci: 'Propylene Glycol Distearate', en: 'Propylene glycol distearate', vi: 'Propylene glycol distearat', fns: ['opacifier', 'emollient', 'thickener'], phase: 'oil', url: page('inci/detail/13211/propylene-glycol-distearate') },
  { inci: 'PEG-4 Distearyl Ether', en: 'PEG-4 distearyl ether', vi: 'PEG-4 distearyl ether', fns: ['opacifier', 'plasticiser', 'conditioning'], phase: 'oil', url: page('inci/detail/10778/peg-4-distearyl-ether') },
  { inci: 'Bis-(Diethylaminohydroxybenzoyl Benzoyl) Piperazine', en: 'Bis-(diethylaminohydroxybenzoyl benzoyl) piperazine', vi: 'Màng lọc UV bis-(diethylaminohydroxybenzoyl benzoyl) piperazine', fns: ['uv_filter'], url: page('inci/detail/24272/bis-diethylaminohydroxybenzoyl-benzoyl-piperazine') },
  { inci: 'Hexapeptide-2', en: 'Hexapeptide-2', vi: 'Hexapeptide-2', fns: ['brightening', 'conditioning'], phase: 'water', url: page('inci/detail/6401/hexapeptide-2') },
  { inci: 'Acetyl Tetrapeptide-15', en: 'Acetyl tetrapeptide-15', vi: 'Acetyl tetrapeptide-15', fns: ['conditioning'], phase: 'water', url: page('inci/detail/258/acetyl-tetrapeptide-15') },
  { inci: 'Tripeptide-32', en: 'Tripeptide-32', vi: 'Tripeptide-32', fns: ['conditioning'], phase: 'water', url: page('inci/detail/16542/tripeptide-32') },
  { inci: 'Decarboxy Carnosine HCl', en: 'Decarboxy carnosine hydrochloride', vi: 'Decarboxy carnosine HCl', fns: ['conditioning'], phase: 'water', url: page('inci/detail/4152/decarboxy-carnosine-hcl') },
  { inci: 'Polylactic Acid', en: 'Polylactic acid (PLA)', vi: 'Axit polylactic (hạt PLA)', fns: ['exfoliant'], phase: 'solid', url: page('inci/detail/12323/polylactic-acid') },
  { inci: 'Aluminum Lactate', en: 'Aluminum lactate', vi: 'Nhôm lactat', fns: ['deodorant', 'astringent', 'ph_adjuster'], phase: 'water', url: page('inci/detail/779/aluminum-lactate') },
  { inci: 'Aluminum Citrate', en: 'Aluminum citrate', vi: 'Nhôm citrat', fns: ['deodorant', 'astringent'], phase: 'water', url: page('inci/detail/754/aluminum-citrate') },
  { inci: 'Sodium Aluminum Chlorohydroxy Lactate', en: 'Sodium aluminum chlorohydroxy lactate', vi: 'Natri nhôm chlorohydroxy lactat', fns: ['deodorant', 'astringent'], phase: 'water', url: page('inci/detail/14544/sodium-aluminum-chlorohydroxy-lactate') },
  { inci: 'Maltobionic Acid', en: 'Maltobionic acid', vi: 'Axit maltobionic', fns: ['ph_adjuster'], phase: 'water', url: page('inci/detail/8623/maltobionic-acid') },
  { inci: 'Disodium Tartrate', en: 'Disodium tartrate', vi: 'Dinatri tartrat', fns: ['ph_adjuster'], phase: 'water', url: page('inci/detail/5026/disodium-tartrate') },
  { inci: 'Calcium Disodium EDTA', en: 'Calcium disodium EDTA', vi: 'Canxi dinatri EDTA', fns: ['chelator'], phase: 'water', url: page('inci/detail/2382/calcium-disodium-edta') },
  { inci: 'HEDTA', en: 'HEDTA (hydroxyethyl ethylenediamine triacetic acid)', vi: 'HEDTA', fns: ['chelator'], phase: 'water', url: page('inci/detail/6295/hedta') },
  { inci: 'Galactaric Acid', en: 'Galactaric acid (mucic acid)', vi: 'Axit galactaric (axit mucic)', fns: ['chelator'], phase: 'water', url: page('inci/detail/5745/galactaric-acid') },
]

/** Cách gọi chức năng thường gặp, để hiểu khi người dùng gõ chức năng vào ô tên */
const SPOKEN: Record<string, string> = {
  'duong am': 'humectant', 'cap am': 'humectant', 'hut am': 'humectant', 'chong nang': 'uv_filter', 'loc uv': 'uv_filter',
  'lam sach': 'surfactant', 'tao bot': 'foam_booster', 'lam dac': 'thickener', 'tao gel': 'thickener', 'trang da': 'brightening', 'sang da': 'brightening',
  'lam trang da': 'brightening', 'duong trang': 'brightening', 'tri gau': 'antidandruff', 'tri mun': 'active', 'chong lao hoa': 'active', 'khu mui': 'deodorant', 'hut dau': 'absorbent',
  'duong da': 'conditioning', 'duong toc': 'conditioning', 'chat bao quan': 'preservative', 'tao mui': 'fragrance', 'huong': 'fragrance', 'chat tao mau': 'colorant', 'tay te bao': 'exfoliant',
}
/** Mọi cách gọi (đã bỏ dấu) → mã chức năng */
export const SPOKEN_FN = new Map<string, string>([
  ...Object.entries(ING_FUNCTION).flatMap(([code, label]) => [label, label.split('(')[0], ...(label.includes('(') ? [] : label.split(','))].map((t) => [foldName(t), code] as const)),
  ...Object.entries(SPOKEN),
])
/** Ô tên đang ghi một chức năng ("Dưỡng ẩm") chứ không phải tên chất: trả về mã chức năng đó */
export const fnFromName = (text: string): string | null => SPOKEN_FN.get(foldName(text)) ?? null

/** Tên chưa có trong thư viện và có ít nhất một chức năng đang chọn; chất hợp nhiều chức năng hơn đứng trước. `have`: khoá INCI của thư viện */
export function newNames(fns: string[], have: Set<string> = new Set()): NewName[] {
  const hits = (n: NewName) => n.fns.filter((f) => fns.includes(f)).length
  return NEW_NAMES.filter((n) => !have.has(inciKey(n.inci)) && hits(n) > 0).sort((a, b) => hits(b) - hits(a))
}

export type HaveItem = { id: string; name_vi: string; name_en: string | null; inci: string }
export type HaveByFn = Record<string, HaveItem[]>
export const HAVE_SHOWN = 12

type Lib = { id: string; name_vi: string; name_en: string | null; inci_name: string; functions: string[]; typical_use_max: number | null }
type Cat = { inci_key: string; functions: string[]; popularity_rank: number }
/** Mỗi chức năng: những chất hay gặp nhất mà thư viện đã có, bỏ chất cấm. Chức năng thêm sau thì dựa vào chức năng CosIng của danh mục */
export function haveByFunction(lib: Lib[], catalog: Cat[]): HaveByFn {
  const cat = new Map(catalog.map((c) => [c.inci_key, c]))
  const rows = lib
    .filter((i) => i.typical_use_max === null || Number(i.typical_use_max) > 0)
    .map((i) => ({ i, c: cat.get(inciKey(i.inci_name)) }))
    .sort((a, b) => (a.c?.popularity_rank ?? 1e9) - (b.c?.popularity_rank ?? 1e9))
  return Object.fromEntries(Object.keys(ING_FUNCTION).map((f) => [f, rows
    .filter(({ i, c }) => i.functions.includes(f) || COSING_FN[f]?.some((x) => c?.functions.includes(x)))
    .slice(0, HAVE_SHOWN)
    .map(({ i }) => ({ id: i.id, name_vi: i.name_vi, name_en: i.name_en, inci: i.inci_name }))]))
}
