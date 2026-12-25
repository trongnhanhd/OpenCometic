/**
 * Cây, hoa đứng sau hình lọ của công thức: chỉ vẽ cây có thật trong bảng thành phần.
 * Hình nằm trong public/hoa.svg (vẽ bằng scripts/build-hoa.mjs). Kiểm thử: scripts/check-vial.mts.
 */

/** Sửa hình thì tăng số phiên bản để trình duyệt tải lại tệp */
export const PLANT_SPRITE = '/hoa.svg?v=3'

/** Thân và bộ phận tách rời của từng cây cho hình động, cùng do scripts/build-hoa.mjs vẽ (lib/plant-parts.ts) */
export const PARTS_SPRITE = '/hoa-dong.svg?v=1'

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

/** Thứ rơi hoặc bay ra từ cây trong hình động: cánh hoa rơi, giọt dầu nhỏ xuống, phấn hoa bay lên. Cây không có ở đây thì chỉ đung đưa. */
export const PLANT_DUST: Record<string, { kind: 'canh' | 'giot' | 'phan'; color: string }> = {
  'hoa-hong': { kind: 'canh', color: '#F48DB4' }, 'hoa-sen': { kind: 'canh', color: '#F9B4CD' }, 'nu-sen': { kind: 'canh', color: '#F9B4CD' }, 'hoa-mo': { kind: 'canh', color: '#F9B9CF' },
  'tra-hoa': { kind: 'canh', color: '#F77A99' }, 'hoa-nhai': { kind: 'canh', color: '#FFFFFF' }, 'hoa-phi': { kind: 'canh', color: '#F4A71B' }, 'cuc-la-ma': { kind: 'canh', color: '#FFFFFF' },
  'tra-xanh': { kind: 'canh', color: '#86B98A' }, 'la-thom': { kind: 'canh', color: '#6FAF77' },
  'canh-hat': { kind: 'giot', color: '#EBA51E' }, 'o-liu': { kind: 'giot', color: '#B9B04A' }, 'qua-bo': { kind: 'giot', color: '#C9D36A' }, xoai: { kind: 'giot', color: '#FFB62E' }, dua: { kind: 'giot', color: '#CFE6F5' },
  cam: { kind: 'giot', color: '#FF9A2B' }, 'mat-ong': { kind: 'giot', color: '#F7A823' }, 'nha-dam': { kind: 'giot', color: '#BFE3B4' },
  'huong-duong': { kind: 'phan', color: '#F2B134' }, 'cuc-kim-tien': { kind: 'phan', color: '#FF9D2E' }, 'oai-huong': { kind: 'phan', color: '#A98BE3' }, lua: { kind: 'phan', color: '#E3A928' },
  'ca-phe': { kind: 'phan', color: '#A8603A' }, 'ca-cao': { kind: 'phan', color: '#B9562B' },
}
