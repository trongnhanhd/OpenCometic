/**
 * Cây, hoa đứng sau hình lọ của công thức: chỉ vẽ cây có thật trong bảng thành phần.
 * Hình nằm trong public/hoa.svg (vẽ bằng scripts/build-hoa.mjs). Kiểm thử: scripts/check-vial.mts.
 */

/** Sửa hình thì tăng số phiên bản để trình duyệt tải lại tệp */
export const PLANT_SPRITE = '/hoa.svg?v=3'

/** Tên hình và các chi thực vật (chữ đầu của tên INCI) dùng hình đó. Chi đứng trước là cây đặc trưng hơn, được chọn trước. */
const PLANTS: { id: string; inci: RegExp }[] = [
  { id: 'hoa-hong', inci: /^rosa / },
  { id: 'oai-huong', inci: /^lavandula / },
  { id: 'cuc-kim-tien', inci: /^(calendula|tagetes) / },
  { id: 'cuc-la-ma', inci: /^(chamomilla|matricaria|anthemis|chrysanthemum|bellis|leontopodium) / },
  { id: 'hoa-sen', inci: /^(nelumbo|nymphaea) / },
  { id: 'hoa-nhai', inci: /^(jasminum|gardenia|cananga|plumeria|michelia|magnolia) / },
  { id: 'tra-hoa', inci: /^(camellia japonica|camellia oleifera|paeonia|hibiscus) / },
  { id: 'hoa-phi', inci: /^hamamelis / },
  { id: 'hoa-mo', inci: /^prunus / },
  { id: 'tra-xanh', inci: /^camellia sinensis / },
  { id: 'rau-ma', inci: /^(centella|hydrocotyle) / },
  { id: 'nha-dam', inci: /^(aloe|agave) / },
  { id: 'cam', inci: /^citrus / },
  { id: 'sa', inci: /^(cymbopogon|vetiveria|bambusa|zingiber) / },
  { id: 'ca-phe', inci: /^coffea / },
  { id: 'ca-cao', inci: /^theobroma / },
  { id: 'qua-bo', inci: /^persea / },
  { id: 'xoai', inci: /^mangifera / },
  { id: 'la-thom', inci: /^(mentha|melaleuca|rosmarinus|salvia|ocimum|eucalyptus|thymus|melissa|perilla|houttuynia|artemisia|pogostemon) / },
  { id: 'lua', inci: /^(oryza|avena|triticum|hordeum) / },
  { id: 'mat-ong', inci: /^(cera alba|mel|honey|propolis|royal jelly)( |$)/ },
  { id: 'o-liu', inci: /^olea / },
  { id: 'huong-duong', inci: /^(helianthus|arnica|carthamus|oenothera) / },
  { id: 'dua', inci: /^(cocos|elaeis|copernicia|euterpe) / },
  { id: 'canh-hat', inci: /^(butyrospermum|simmondsia|argania|ricinus|macadamia|vitis|sesamum|corylus|adansonia|moringa|persicaria|punica) / },
]

/** Tối đa ba cây của một công thức, cây đặc trưng trước, dầu nền sau. Không có cây nào thì vẽ bọt nước. */
export function recipePlants(inci: string[]): string[] {
  const names = inci.map((n) => `${n.trim().toLowerCase()} `)
  const found = PLANTS.filter((p) => names.some((n) => p.inci.test(n))).map((p) => p.id).slice(0, 3)
  return found.length ? found : ['bot-nuoc']
}

export const PLANT_IDS = [...PLANTS.map((p) => p.id), 'nu-sen', 'bot-nuoc', 'sen-nen']

/** Cây có hoa hoặc ngọn đẹp ở trên cùng: đứng giữa, phía trên nắp lọ. Cây khác có quả giữa cành thì đứng hai bên để không bị lọ che. */
const TOP = new Set(['hoa-hong', 'oai-huong', 'cuc-kim-tien', 'cuc-la-ma', 'hoa-sen', 'hoa-nhai', 'tra-hoa', 'hoa-phi', 'hoa-mo', 'rau-ma', 'nha-dam', 'sa', 'lua', 'huong-duong', 'dua', 'la-thom'])
export const topFirst = (plants: string[]): string[] => {
  const i = plants.findIndex((p) => TOP.has(p))
  return i > 0 ? [plants[i], ...plants.filter((_, k) => k !== i)] : plants
}
