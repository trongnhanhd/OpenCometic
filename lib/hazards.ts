/**
 * LƯU Ý: các quy tắc mức "fail" có bản SQL chặn xuất bản (migration 20261212050000_publish_hazard_block.sql,
 * sinh bằng `npx tsx scripts/gen-hazard-sql.ts`). Sửa danh sách hay giới hạn ở đây thì sinh lại migration mới.
 *
 * Chất cấm và phối hợp nguy hiểm: phát hiện các cặp thành phần có thể tạo ra chất bị cấm
 * (nitrosamin, benzen, hydroquinon, formaldehyd) và các giới hạn EU tính cộng dồn cho cả nhóm chất.
 * Hàm thuần, dùng được ở cả máy chủ (trang Pháp lý, trang công thức) và trình duyệt (trình soạn công thức).
 */

export type HazardInput = { name: string; pct: number | null; annexRefs?: string[] }
export type HazardLevel = 'fail' | 'warn'
export type HazardHit = {
  id: string
  level: HazardLevel
  title: string
  /** Giải thích và cách xử lý */
  text: string
  /** Tên các thành phần liên quan trong công thức */
  names: string[]
  /** Văn bản quy định làm căn cứ */
  basis: string
}

type ProductType = 'leave_on' | 'rinse_off'

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(and\)|&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '')

const set = (...names: string[]) => new Set(names.map(norm))
const fmt = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',') + '%'

// ---------------------------------------------------------------- nhóm chất

/** Amin bậc hai, bậc ba và muối alkanolamin (Phụ lục III/60, 61, 62): có thể bị nitroso hoá. */
export function isNitrosatableAmine(name: string, refs: string[] = []): boolean {
  if (refs.some((r) => /^III\/6[012]$/.test(r))) return true
  const up = name.toUpperCase().trim()
  // "TEA-LAURYL SULFATE", "DI-TEA-…", "COCAMIDE DEA", "MEA-BENZOATE"; tránh "GREEN TEA EXTRACT", "TEA TREE OIL"
  if (/(^|[\s/])(DI-)?(TEA|MEA|MIPA|TIPA|DEA|DIPA)-/.test(up) || /[\s/-](DEA|DIPA|MEA|MIPA|TEA|TIPA)$/.test(up)) return true
  if (/(TRI|DI)?ETHANOLAMINE|(TRI|DI)?ISOPROPANOLAMINE|AMINOMETHYL PROPAN|DIMETHYL MEA/.test(up)) return true
  // amin bậc ba, amin oxide: DIMETHYL STEARAMINE, STEARAMIDOPROPYL DIMETHYLAMINE, LAURAMINE OXIDE…
  return /(DIMETHYL|METHYL|DI|TRI)[A-Z ]*AMINE( OXIDE)?\b/.test(up) && !/BETAINE|AMINO ACID/.test(up)
}

export const NITROSATING_NAMES = [
  'SODIUM NITRITE', 'POTASSIUM NITRITE',
  '2-BROMO-2-NITROPROPANE-1,3-DIOL', 'BRONOPOL',
  '5-BROMO-5-NITRO-1,3-DIOXANE', 'NITROMETHANE', 'TRIS(HYDROXYMETHYL)NITROMETHANE',
]
const NITROSATING = set(...NITROSATING_NAMES)

export const FORMALDEHYDE_RELEASERS_NAMES = [
  'DMDM HYDANTOIN', 'IMIDAZOLIDINYL UREA', 'DIAZOLIDINYL UREA', 'QUATERNIUM-15',
  '2-BROMO-2-NITROPROPANE-1,3-DIOL', 'BRONOPOL', '5-BROMO-5-NITRO-1,3-DIOXANE',
  'SODIUM HYDROXYMETHYLGLYCINATE', 'METHENAMINE', 'BENZYLHEMIFORMAL', '7-ETHYLBICYCLOOXAZOLIDINE',
  'POLYOXYMETHYLENE UREA', 'TRIS(HYDROXYMETHYL)NITROMETHANE', 'GLYOXAL',
]
const FORMALDEHYDE_RELEASERS = set(...FORMALDEHYDE_RELEASERS_NAMES)
export const FORMALDEHYDE_NAMES = [
'FORMALDEHYDE', 'PARAFORMALDEHYDE', 'METHYLENE GLYCOL', 'FORMALIN',
]
const FORMALDEHYDE = set(...FORMALDEHYDE_NAMES)

const BENZOATES = set('BENZOIC ACID', 'SODIUM BENZOATE', 'POTASSIUM BENZOATE', 'CALCIUM BENZOATE')
const ASCORBIC = set('ASCORBIC ACID', 'SODIUM ASCORBATE', 'CALCIUM ASCORBATE', 'ERYTHORBIC ACID', 'SODIUM ERYTHORBATE')

const ARBUTINS = set('ARBUTIN', 'ALPHA-ARBUTIN', 'BETA-ARBUTIN', 'DEOXYARBUTIN')
const STRONG_ACIDS = set('GLYCOLIC ACID', 'LACTIC ACID', 'SALICYLIC ACID', 'MANDELIC ACID', 'AZELAIC ACID', 'CITRIC ACID', 'MALIC ACID', 'TARTARIC ACID')

const PEROXIDES = set('HYDROGEN PEROXIDE', 'CARBAMIDE PEROXIDE', 'UREA PEROXIDE', 'BENZOYL PEROXIDE', 'SODIUM PERCARBONATE', 'ZINC PEROXIDE')
export const HYDROQUINONE_NAMES = [
'HYDROQUINONE',
]
const HYDROQUINONE = set(...HYDROQUINONE_NAMES)

/** Thuốc trị nấm bị cấm theo Phụ lục II của ASEAN (mục 1724 đến 1728), kèm cách viết hay gặp trên nhãn tiếng Việt */
export const ANTIFUNGAL_NAMES = [
  'MICONAZOLE', 'MICONAZOL', 'MICONAZOLE NITRATE', 'MICONAZOL NITRAT', 'CLOTRIMAZOLE', 'CLOTRIMAZOL',
  'BIFONAZOLE', 'BIFONAZOL', 'TIOCONAZOLE', 'TIOCONAZOL', 'THIABENDAZOLE', 'TIABENDAZOLE', 'THIABENDAZOL',
]
const ANTIFUNGAL = set(...ANTIFUNGAL_NAMES)

// ---------------------------------------------------------------- giới hạn cộng dồn

type SumRule = {
  id: string
  title: string
  /** tên INCI → hệ số quy đổi % nguyên liệu sang % đại lượng giới hạn */
  members: Record<string, number>
  unit: string
  limit: (pt: ProductType) => { fail: number; warn?: number }
  limitText: string
  basis: string
  advice: string
  /** chỉ cảnh báo (mức tối đa áp cho một mục đích dùng) */
  softOnly?: boolean
  /** báo cả khi chỉ có một chất (giới hạn chỉ có ở dạng cộng dồn) */
  singleCounts?: boolean
}

const m = (o: Record<string, number>) => o

export const SUM_RULES: SumRule[] = [
  {
    id: 'fluoride',
    singleCounts: true,
    title: 'Tổng flo (sản phẩm răng miệng)',
    members: m({
      'SODIUM FLUORIDE': 0.452, 'SODIUM MONOFLUOROPHOSPHATE': 0.132, 'STANNOUS FLUORIDE': 0.242, 'POTASSIUM FLUORIDE': 0.327,
      'CALCIUM FLUORIDE': 0.487, 'AMMONIUM FLUORIDE': 0.513, 'ALUMINUM FLUORIDE': 0.679, 'MAGNESIUM FLUORIDE': 0.61,
      'SODIUM FLUOROSILICATE': 0.606, 'POTASSIUM FLUOROSILICATE': 0.517, 'AMMONIUM FLUOROSILICATE': 0.64,
      'POTASSIUM MONOFLUOROPHOSPHATE': 0.108, 'CALCIUM MONOFLUOROPHOSPHATE': 0.132, 'AMMONIUM MONOFLUOROPHOSPHATE': 0.144,
    }),
    unit: 'F',
    limit: () => ({ fail: 0.15, warn: 0.1 }),
    limitText: 'tối đa 0,15% tính theo F cho mọi hợp chất flo cộng lại; từ 0,1% phải ghi cảnh báo dùng cho trẻ em',
    basis: 'EU 1223/2009 Phụ lục III (mục 26–43, 56)',
    advice: 'Giảm lượng hợp chất flo hoặc bỏ bớt một nguồn flo.',
  },
  {
    id: 'parabens',
    title: 'Tổng paraben',
    members: m({
      METHYLPARABEN: 0.908, ETHYLPARABEN: 0.831, PROPYLPARABEN: 0.767, BUTYLPARABEN: 0.711,
      'SODIUM METHYLPARABEN': 0.816, 'SODIUM ETHYLPARABEN': 0.751, 'SODIUM PROPYLPARABEN': 0.694, 'SODIUM BUTYLPARABEN': 0.651,
      'POTASSIUM METHYLPARABEN': 0.751, 'POTASSIUM ETHYLPARABEN': 0.69, 'POTASSIUM PROPYLPARABEN': 0.646, 'POTASSIUM BUTYLPARABEN': 0.605,
    }),
    unit: 'axit 4-hydroxybenzoic',
    limit: () => ({ fail: 0.8 }),
    limitText: 'tổng paraben tối đa 0,8% tính theo axit; riêng propyl và butylparaben cộng lại tối đa 0,14%; không dùng propyl, butylparaben trong sản phẩm lưu lại vùng quấn tã cho trẻ dưới 3 tuổi',
    basis: 'EU 1223/2009 Phụ lục V/12 và V/12a',
    advice: 'Giảm tổng paraben hoặc phối hợp chất bảo quản khác.',
  },
  {
    id: 'propyl_butyl_paraben',
    title: 'Propylparaben và butylparaben cộng lại',
    members: m({
      PROPYLPARABEN: 0.767, BUTYLPARABEN: 0.711, 'SODIUM PROPYLPARABEN': 0.694, 'SODIUM BUTYLPARABEN': 0.651,
      'POTASSIUM PROPYLPARABEN': 0.646, 'POTASSIUM BUTYLPARABEN': 0.605,
    }),
    unit: 'axit 4-hydroxybenzoic',
    limit: () => ({ fail: 0.14 }),
    limitText: 'tối đa 0,14% tính theo axit cho tổng propyl và butylparaben',
    basis: 'EU 1223/2009 Phụ lục V/12a',
    advice: 'Thay bớt bằng methylparaben hoặc ethylparaben.',
  },
  {
    id: 'benzoic',
    title: 'Axit benzoic và muối benzoat',
    members: m({ 'BENZOIC ACID': 1, 'SODIUM BENZOATE': 0.847, 'POTASSIUM BENZOATE': 0.762, 'CALCIUM BENZOATE': 0.865 }),
    unit: 'axit benzoic',
    limit: (pt) => ({ fail: pt === 'rinse_off' ? 2.5 : 0.5 }),
    limitText: 'sản phẩm rửa trôi tối đa 2,5%, sản phẩm răng miệng 1,7%, sản phẩm lưu trên da 0,5%, tính theo axit benzoic',
    basis: 'EU 1223/2009 Phụ lục V/1 và V/1a',
    advice: 'Giảm lượng benzoat; với sản phẩm lưu trên da cần giữ tổng dưới 0,5% tính theo axit.',
  },
  {
    id: 'sorbic',
    title: 'Axit sorbic và muối sorbat',
    members: m({ 'SORBIC ACID': 1, 'POTASSIUM SORBATE': 0.747, 'SODIUM SORBATE': 0.836, 'CALCIUM SORBATE': 0.854, 'TEA-SORBATE': 0.43 }),
    unit: 'axit sorbic',
    limit: () => ({ fail: 0.6 }),
    limitText: 'tối đa 0,6% tính theo axit sorbic',
    basis: 'EU 1223/2009 Phụ lục V/4',
    advice: 'Giảm lượng sorbat.',
  },
  {
    id: 'retinoids',
    singleCounts: true,
    title: 'Retinol và este retinyl (tính theo retinol tương đương)',
    members: m({ RETINOL: 1, 'RETINYL ACETATE': 0.872, 'RETINYL PALMITATE': 0.546 }),
    unit: 'retinol tương đương',
    limit: () => ({ fail: 0.3, warn: 0.05 }),
    limitText: 'tối đa 0,3% retinol tương đương; sữa dưỡng thể tối đa 0,05%; ghi nhãn cảnh báo đã có vitamin A từ nguồn khác',
    basis: 'EU 1223/2009 Phụ lục III/376 (Quy định (EU) 2024/996)',
    advice: 'Giảm retinoid; nếu là sữa dưỡng thể, giữ dưới 0,05% retinol tương đương.',
  },
  {
    id: 'strontium',
    singleCounts: true,
    title: 'Tổng stronti',
    members: m({
      'STRONTIUM CHLORIDE HEXAHYDRATE': 0.329, 'STRONTIUM CHLORIDE': 0.553, 'STRONTIUM ACETATE': 0.406,
      'STRONTIUM HYDROXIDE': 0.72, 'STRONTIUM PEROXIDE': 0.733, 'STRONTIUM THIOGLYCOLATE': 0.48,
    }),
    unit: 'Sr',
    limit: () => ({ fail: 3.5, warn: 2.1 }),
    limitText: 'sản phẩm răng miệng tối đa 3,5% tính theo stronti cho mọi muối cộng lại; dầu gội và sản phẩm mặt tối đa 2,1%',
    basis: 'EU 1223/2009 Phụ lục III/57, 58, 63, 64',
    advice: 'Giảm tổng muối stronti.',
  },
  {
    id: 'opp',
    title: 'o-Phenylphenol và muối',
    members: m({ 'O-PHENYLPHENOL': 1, 'SODIUM O-PHENYLPHENATE': 0.885, 'POTASSIUM O-PHENYLPHENATE': 0.817, 'MEA O-PHENYLPHENATE': 0.736 }),
    unit: 'phenol',
    limit: (pt) => ({ fail: pt === 'rinse_off' ? 0.2 : 0.15 }),
    limitText: 'rửa trôi tối đa 0,2%, lưu trên da tối đa 0,15%, tính theo phenol cho tổng các dạng',
    basis: 'EU 1223/2009 Phụ lục V/7',
    advice: 'Giảm tổng o-phenylphenol và muối.',
  },
  {
    id: 'trimonium',
    singleCounts: true,
    title: 'Cetrimonium chloride và steartrimonium chloride cộng lại',
    members: m({ 'CETRIMONIUM CHLORIDE': 1, 'STEARTRIMONIUM CHLORIDE': 1 }),
    unit: 'chất',
    limit: (pt) => (pt === 'rinse_off' ? { fail: 2.5 } : { fail: 1, warn: 0.5 }),
    limitText: 'dầu xả rửa trôi tối đa 2,5%, sản phẩm tóc lưu lại 1%, sản phẩm mặt lưu lại 0,5% cho tổng hai chất',
    basis: 'EU 1223/2009 Phụ lục III/286',
    advice: 'Giảm tổng hai chất; nếu là sản phẩm mặt lưu lại, giữ dưới 0,5%.',
  },
  {
    id: 'thioglycolate',
    title: 'Axit thioglycolic, muối và este',
    members: m({
      'THIOGLYCOLIC ACID': 1, 'AMMONIUM THIOGLYCOLATE': 0.844, 'SODIUM THIOGLYCOLATE': 0.807, 'POTASSIUM THIOGLYCOLATE': 0.708,
      'CALCIUM THIOGLYCOLATE': 0.708, 'MAGNESIUM THIOGLYCOLATE': 0.78, 'STRONTIUM THIOGLYCOLATE': 0.52, 'ETHANOLAMINE THIOGLYCOLATE': 0.6,
      'GLYCERYL THIOGLYCOLATE': 0.554, 'ETHYL THIOGLYCOLATE': 0.766, 'METHYL THIOGLYCOLATE': 0.867, 'BUTYL THIOGLYCOLATE': 0.621,
      'ISOPROPYL THIOGLYCOLATE': 0.686, 'ISOOCTYL THIOGLYCOLATE': 0.45,
    }),
    unit: 'axit thioglycolic',
    limit: (pt) => (pt === 'rinse_off' ? { fail: 11, warn: 8 } : { fail: 11, warn: 8 }),
    limitText: 'uốn, duỗi tóc tối đa 8% (dùng chung) hoặc 11% (chuyên nghiệp); kem tẩy lông 5%; sản phẩm tóc rửa trôi khác 2%, tính theo axit thioglycolic',
    basis: 'EU 1223/2009 Phụ lục III/2a, 2b',
    advice: 'Giảm tổng thioglycolat; sản phẩm dùng chung không quá 8%.',
  },
  {
    id: 'sulfites',
    title: 'Sulfit và bisulfit vô cơ',
    members: m({
      'SODIUM SULFITE': 0.508, 'SODIUM BISULFITE': 0.616, 'SODIUM METABISULFITE': 0.674, 'POTASSIUM METABISULFITE': 0.576,
      'POTASSIUM SULFITE': 0.405, 'POTASSIUM BISULFITE': 0.533, 'AMMONIUM SULFITE': 0.552, 'AMMONIUM BISULFITE': 0.646,
    }),
    unit: 'SO2 tự do',
    limit: () => ({ fail: Infinity, warn: 0.2 }),
    limitText: 'khi dùng làm chất bảo quản tối đa 0,2% tính theo SO2 tự do; dùng cho mục đích khác theo Phụ lục III/99 (thuốc nhuộm oxy hoá 0,67%, duỗi tóc 6,7%, tự rám 0,4–0,45%)',
    basis: 'EU 1223/2009 Phụ lục V/9 và III/99',
    advice: 'Nếu sulfit đóng vai trò bảo quản, giảm dưới 0,2% SO2.',
    softOnly: true,
  },
]

// ---------------------------------------------------------------- quy tắc phối hợp (để hiển thị công khai)

export type ComboRuleDoc = { id: string; level: HazardLevel; title: string; when: string; why: string; basis: string }

export const COMBO_RULES: ComboRuleDoc[] = [
  {
    id: 'nitrosamine',
    level: 'fail',
    title: 'Amin hoặc alkanolamin cùng chất tạo nitrosamin',
    when: 'Muối hoặc amit DEA, TEA, MEA, MIPA, DIPA, TIPA, amin bậc ba (Phụ lục III/60–62) đi cùng natri nitrit, bronopol, 5-bromo-5-nitro-1,3-dioxane, nitromethane.',
    why: 'Tạo nitrosamin (như N-nitrosodiethanolamine), chất gây ung thư thuộc Phụ lục II (chất cấm). Phụ lục III/60–62 yêu cầu không dùng các amin này cùng hệ tạo nitrosamin.',
    basis: 'EU 1223/2009 Phụ lục II/410, III/60–62, V/21',
  },
  {
    id: 'benzene',
    level: 'warn',
    title: 'Benzoat cùng axit ascorbic',
    when: 'Axit benzoic hoặc natri, kali benzoat đi cùng axit ascorbic, natri ascorbat hoặc axit erythorbic.',
    why: 'Khi có vết ion đồng, sắt, nhiệt hoặc ánh sáng, hai chất có thể phản ứng tạo benzen, chất cấm (Phụ lục II). Thêm chất tạo phức (EDTA, phytate), đóng chai tối màu, tránh nhiệt, hoặc thay một trong hai chất.',
    basis: 'EU 1223/2009 Phụ lục II (benzen); nguyên tắc vết chất cấm Điều 17',
  },
  {
    id: 'hydroquinone',
    level: 'warn',
    title: 'Arbutin trong môi trường axit mạnh hoặc cùng chất oxy hoá',
    when: 'Arbutin, alpha-arbutin cùng AHA, BHA ở nồng độ từ 1% hoặc pH dưới 4, hoặc cùng peroxide.',
    why: 'Arbutin có thể thuỷ phân giải phóng hydroquinon, chất cấm trong mỹ phẩm (Phụ lục II/1339, chỉ cho phép trong hệ móng giả chuyên nghiệp). Phụ lục III: alpha-arbutin tối đa 2% kem mặt, 0,5% sữa dưỡng thể; arbutin tối đa 7% kem mặt; vết hydroquinon trong thành phẩm phải ở mức thấp nhất có thể.',
    basis: 'EU 1223/2009 Phụ lục II/1339, III/377–378 (Quy định (EU) 2024/996); SCCS/1642/22',
  },
  {
    id: 'hydroquinone_direct',
    level: 'fail',
    title: 'Hydroquinon trong sản phẩm da',
    when: 'Hydroquinone xuất hiện trong công thức không phải hệ móng giả chuyên nghiệp.',
    why: 'Hydroquinon bị cấm trong mỹ phẩm, chỉ cho phép tối đa 0,02% (sau khi trộn) trong hệ móng giả chuyên nghiệp.',
    basis: 'EU 1223/2009 Phụ lục II/1339, III/14',
  },
  {
    id: 'formaldehyde',
    level: 'warn',
    title: 'Chất giải phóng formaldehyd',
    when: 'DMDM hydantoin, imidazolidinyl urea, diazolidinyl urea, bronopol, methenamine, benzylhemiformal… (natri hydroxymethylglycinate đã chuyển sang Phụ lục II, bị cấm).',
    why: 'Từ 31/7/2024, sản phẩm có tổng formaldehyd giải phóng từ 0,001% phải ghi "releases formaldehyde". Không phối hợp với amin bậc hai (DEA) vì formaldehyd thúc đẩy nitroso hoá. Formaldehyd tự do là chất gây ung thư nhóm 1B, không dùng làm thành phần chủ ý.',
    basis: 'Quy định (EU) 2022/1181; EU 1223/2009 Điều 15',
  },
  {
    id: 'formaldehyde_free',
    level: 'fail',
    title: 'Formaldehyd tự do',
    when: 'Formaldehyde, paraformaldehyde, methylene glycol hoặc formalin được thêm trực tiếp.',
    why: 'Formaldehyd là chất gây ung thư nhóm 1B (CMR), không được dùng làm thành phần mỹ phẩm; thuốc làm cứng móng và chất bảo quản cũ đã bị rút khỏi danh mục cho phép.',
    basis: 'EU 1223/2009 Điều 15; Quy định (EU) 2019/831',
  },
  {
    id: 'antifungal_drug',
    level: 'fail',
    title: 'Thuốc trị nấm trong mỹ phẩm',
    when: 'Miconazole, miconazole nitrate, clotrimazole, bifonazole, tioconazole hoặc thiabendazole xuất hiện trong công thức.',
    why: 'Đây là hoạt chất thuốc, không được có trong mỹ phẩm ở Việt Nam và ASEAN từ 21/11/2025 (miconazole) và 29/4/2026 (các chất còn lại). Bỏ chất này; da hoặc da đầu bị nấm thì đi khám để dùng đúng thuốc.',
    basis: 'ASEAN Phụ lục II/1724 đến 1728; công văn 647/QLD-MP và 2502/QLD-MP năm 2026',
  },
]

// ---------------------------------------------------------------- đánh giá

export function checkHazards(items: HazardInput[], productType: ProductType, ph: number | null = null): HazardHit[] {
  const out: HazardHit[] = []
  const rows = items
    .filter((i) => i.name.trim())
    .flatMap((i) => {
      // Hỗn hợp "A (and) B": xét thêm từng thành phần (không rõ %)
      const parts = i.name.split(/\s*\(and\)\s*|\s*&\s*/i).filter((p) => p.trim())
      const whole = { ...i, key: norm(i.name) }
      return parts.length > 1 ? [whole, ...parts.map((p) => ({ name: p.trim(), pct: null, annexRefs: i.annexRefs, key: norm(p) }))] : [whole]
    })
  const has = (s: Set<string>) => rows.filter((r) => s.has(r.key))
  const doc = (id: string) => COMBO_RULES.find((r) => r.id === id)!

  // 1. Nitrosamin
  const nitro = has(NITROSATING)
  const amines = rows.filter((r) => !NITROSATING.has(r.key) && isNitrosatableAmine(r.name, r.annexRefs))
  if (nitro.length && amines.length) {
    const d = doc('nitrosamine')
    out.push({ id: d.id, level: 'fail', title: d.title, names: [...amines, ...nitro].map((r) => r.name), basis: d.basis,
      text: `${d.why} Bỏ chất tạo nitrosamin (${nitro.map((r) => r.name).join(', ')}) hoặc thay amin bằng chất không chứa nhóm amin.` })
  }

  // 2. Benzen
  const bz = has(BENZOATES)
  const asc = has(ASCORBIC)
  if (bz.length && asc.length) {
    const d = doc('benzene')
    out.push({ id: d.id, level: 'warn', title: d.title, names: [...bz, ...asc].map((r) => r.name), basis: d.basis, text: d.why })
  }

  // 3. Hydroquinon
  const hq = has(HYDROQUINONE)
  if (hq.length) {
    const d = doc('hydroquinone_direct')
    out.push({ id: d.id, level: 'fail', title: d.title, names: hq.map((r) => r.name), basis: d.basis, text: d.why })
  }
  const arb = has(ARBUTINS)
  if (arb.length) {
    const acids = has(STRONG_ACIDS).filter((r) => r.pct === null || r.pct >= 1)
    const perox = has(PEROXIDES)
    const lowPh = ph !== null && ph < 4
    if (acids.length || perox.length || lowPh) {
      const d = doc('hydroquinone')
      out.push({ id: d.id, level: 'warn', title: d.title, names: [...arb, ...acids, ...perox].map((r) => r.name), basis: d.basis,
        text: `${d.why}${lowPh ? ` pH công thức ${String(ph).replace('.', ',')} dưới 4.` : ''} Giữ pH 4,5–6,5, tách arbutin khỏi AHA/BHA nồng độ cao.` })
    }
  }

  // 4. Formaldehyd
  const free = has(FORMALDEHYDE)
  if (free.length) {
    const d = doc('formaldehyde_free')
    out.push({ id: d.id, level: 'fail', title: d.title, names: free.map((r) => r.name), basis: d.basis, text: d.why })
  }
  const rel = has(FORMALDEHYDE_RELEASERS)
  if (rel.length) {
    const d = doc('formaldehyde')
    const sec = rows.filter((r) => /(^|[^A-Z])(DEA|DIPA)([^A-Z]|$)|DIETHANOLAMINE/.test(r.name.toUpperCase()))
    out.push({ id: d.id, level: sec.length ? 'fail' : 'warn', title: d.title, names: [...rel, ...sec].map((r) => r.name), basis: d.basis,
      text: sec.length ? `${d.why} Công thức có amin bậc hai (${sec.map((r) => r.name).join(', ')}): đổi hệ bảo quản.` : d.why })
  }

  // 5. Thuốc trị nấm
  const fungal = has(ANTIFUNGAL)
  if (fungal.length) {
    const d = doc('antifungal_drug')
    out.push({ id: d.id, level: 'fail', title: d.title, names: fungal.map((r) => r.name), basis: d.basis, text: d.why })
  }

  // 6. Giới hạn cộng dồn
  for (const rule of SUM_RULES) {
    const factors = new Map(Object.entries(rule.members).map(([k, v]) => [norm(k), v]))
    const mem = rows.filter((r) => factors.has(r.key))
    if (!mem.length) continue
    const known = mem.filter((r) => r.pct !== null)
    if (!known.length) continue
    const total = known.reduce((s, r) => s + r.pct! * factors.get(r.key)!, 0)
    const lim = rule.limit(productType)
    const level: HazardLevel | null = total > lim.fail + 1e-9 ? 'fail' : lim.warn !== undefined && total > lim.warn + 1e-9 ? 'warn' : null
    // Một chất duy nhất vượt mức đã được báo ở phần giới hạn từng chất; ở đây chỉ báo khi có từ 2 chất hoặc giới hạn chỉ có ở dạng cộng dồn
    if (!level) continue
    if (mem.length < 2 && !rule.singleCounts) continue
    out.push({
      id: rule.id,
      level: rule.softOnly ? 'warn' : level,
      title: rule.title,
      names: mem.map((r) => r.name),
      basis: rule.basis,
      text: `Tổng ${fmt(total)} tính theo ${rule.unit} (${known.map((r) => `${r.name} ${fmt(r.pct!)}`).join(', ')}). Quy định: ${rule.limitText}. ${rule.advice}`,
    })
  }

  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'fail' ? -1 : 1))
}

export const HAZARD_LEVEL_VI: Record<HazardLevel, string> = { fail: 'Cấm / vượt mức', warn: 'Cảnh báo' }
