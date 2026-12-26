/**
 * Hệ bảo quản cho công thức tự làm: chọn theo pH, loại sản phẩm và phổ cần phủ.
 *
 * Vì sao cần bảng riêng: thư viện nguyên liệu chỉ biết một chất chống được vi khuẩn hay nấm,
 * không biết chất đó còn tác dụng ở pH nào. Phần lớn tai nạn bảo quản tại nhà đến từ việc
 * dùng natri benzoat hay kali sorbat trong công thức pH 6–6,5: ở đó chúng gần như không còn
 * tác dụng, trong khi nhãn vẫn ghi "có chất bảo quản".
 *
 * Nguồn: giới hạn lấy từ Phụ lục V Quy định (EC) 1223/2009 (data/catalog/eu_annex_entries.csv);
 * khoảng pH và liều dùng lấy từ tài liệu kỹ thuật của nhà cung cấp (Ashland, Inolex, Lonza).
 * Tệp này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-preservatives.mts).
 */

export type Germ = 'bacteria' | 'yeast' | 'mould'
/** 0 không đáng kể, 1 vừa, 2 mạnh */
export type Power = 0 | 1 | 2
export type Fit = 'good' | 'edge' | 'no'

export const GERM_VI: Record<Germ, string> = { bacteria: 'vi khuẩn', yeast: 'nấm men', mould: 'nấm mốc' }
export const POWER_VI: Record<Power, string> = { 0: 'không đáng kể', 1: 'vừa', 2: 'mạnh' }

export type PresvSystem = {
  id: string
  /** Tên để người dùng nhận ra, theo cách gọi trong nhóm tự làm */
  name: string
  /** Tên thương mại hay gặp khi mua */
  trade?: string
  /** Các chất trong hệ, theo mã nguyên liệu của thư viện */
  parts: { id: string; inci: string }[]
  /** % hệ thương phẩm trong thành phẩm */
  min: number
  max: number
  /** Khoảng pH còn tác dụng, theo tài liệu nhà cung cấp */
  phMin: number
  phMax: number
  power: Record<Germ, Power>
  /** Cho vào pha nước lúc đun hay lúc nguội dưới 40 °C */
  addAt: 'water' | 'cool'
  /** Mức tin cậy của dữ liệu hiệu lực */
  evidence: 'strong' | 'moderate' | 'emerging'
  /** Đạt chuẩn hữu cơ COSMOS hoặc Ecocert */
  natural?: boolean
  how: string
  caution?: string
  /** Giới hạn pháp lý, trích Phụ lục V Quy định (EC) 1223/2009 */
  limit?: string
  /**
   * Thứ tự gợi ý mặc định khi nhiều hệ cùng hợp pH: 1 là gợi ý đầu.
   * Xếp theo mức dễ mua ở Việt Nam, độ an toàn khi dùng sai liều và mức tin cậy của dữ liệu,
   * nên hệ giải phóng formaldehyde và hệ bằng chứng mỏng nằm cuối dù phổ rộng.
   */
  priority: number
}

export const SYSTEMS: PresvSystem[] = [
  {
    id: 'phenoxy_ehg',
    priority: 1,
    name: 'Phenoxyethanol + ethylhexylglycerin',
    trade: 'Euxyl PE 9010, Optiphen PE',
    parts: [{ id: 'ing_phenoxyethanol', inci: 'Phenoxyethanol' }, { id: 'ing_ehg', inci: 'Ethylhexylglycerin' }],
    min: 0.8, max: 1, phMin: 3, phMax: 8, power: { bacteria: 2, yeast: 2, mould: 1 },
    addAt: 'cool', evidence: 'strong',
    how: 'Hệ dễ mua và dễ dùng nhất, giữ tác dụng trong khoảng pH rộng nên hợp hầu hết kem, gel và toner.',
    caution: 'Yếu nhất ở nấm mốc: với công thức nhiều chiết xuất thực vật nên thêm kali sorbat 0,2% hoặc caprylyl glycol.',
    limit: 'EU (Phụ lục V/29): phenoxyethanol tối đa 1%. Hỗn hợp 9:1 dùng 1% là vừa chạm mức.',
  },
  {
    id: 'germall_plus',
    priority: 9,
    name: 'Liquid Germall Plus',
    trade: 'Liquid Germall Plus',
    parts: [{ id: 'ing_diazolidinyl_urea', inci: 'Diazolidinyl Urea' }, { id: 'ing_ipbc', inci: 'Iodopropynyl Butylcarbamate' }],
    min: 0.3, max: 0.5, phMin: 3, phMax: 8, power: { bacteria: 2, yeast: 2, mould: 2 },
    addAt: 'cool', evidence: 'strong',
    how: 'Phổ rộng thật sự, mạnh cả ba nhóm, liều thấp; hay dùng cho kem nhiều nước và sản phẩm khó bảo quản.',
    caution: 'Diazolidinyl urea giải phóng formaldehyde chậm: nhiều người tránh, không dùng cho sản phẩm trẻ em. IPBC gây mẫn cảm tiếp xúc.',
    limit: 'EU (Phụ lục V/46 và V/56b): diazolidinyl urea tối đa 0,5%, IPBC tối đa 0,01% cho sản phẩm lưu trên da. Dùng 0,5% hỗn hợp là an toàn về mức.',
  },
  {
    id: 'geogard_221',
    priority: 2,
    name: 'Axit dehydroacetic + cồn benzyl',
    trade: 'Geogard 221, Cosgard, Plantaserv N',
    parts: [{ id: 'ing_dehydroacetic_acid', inci: 'Dehydroacetic Acid' }, { id: 'ing_benzyl_alcohol', inci: 'Benzyl Alcohol' }],
    min: 0.6, max: 1, phMin: 3, phMax: 6, power: { bacteria: 2, yeast: 2, mould: 2 },
    addAt: 'cool', evidence: 'strong', natural: true,
    how: 'Hệ "tự nhiên" được dùng nhiều nhất: phủ đủ ba nhóm trong khoảng pH axit nhẹ, đạt chuẩn COSMOS.',
    caution: 'Trên pH 6 mất tác dụng nhanh. Mùi hạnh nhân nhẹ của cồn benzyl thấy rõ ở 1%. Có thể làm đục một số gel.',
    limit: 'EU (Phụ lục V/13 và V/34): axit dehydroacetic tối đa 0,6% tính theo axit, cồn benzyl tối đa 1%.',
  },
  {
    id: 'spectrastat',
    priority: 4,
    name: 'Axit caprylhydroxamic + caprylyl glycol',
    trade: 'Spectrastat, Dermosoft OMP',
    parts: [{ id: 'ing_caprylhydroxamic_acid', inci: 'Caprylhydroxamic Acid' }, { id: 'ing_caprylyl_glycol', inci: 'Caprylyl Glycol' }],
    min: 0.8, max: 1.5, phMin: 4, phMax: 8, power: { bacteria: 2, yeast: 2, mould: 2 },
    addAt: 'cool', evidence: 'moderate', natural: true,
    how: 'Hệ không chứa chất bảo quản theo định nghĩa của EU, giữ tác dụng tới pH 8 nên hợp công thức pH cao như kem có MAP hoặc sản phẩm cho tóc.',
    caution: 'Dữ liệu hiệu lực là của nhà cung cấp (đạt EP-A, USP 51). Giá cao và dễ làm mềm cấu trúc nhũ tương nếu dùng 1,5%.',
    limit: 'Không nằm trong Phụ lục V: pháp lý xem là chất đa năng, không phải chất bảo quản.',
  },
  {
    id: 'benzoate_sorbate',
    priority: 7,
    name: 'Natri benzoat + kali sorbat',
    trade: 'Euxyl K 712, "bộ đôi muối"',
    parts: [{ id: 'ing_sodium_benzoate', inci: 'Sodium Benzoate' }, { id: 'ing_potassium_sorbate', inci: 'Potassium Sorbate' }],
    min: 0.5, max: 1, phMin: 3, phMax: 5.5, power: { bacteria: 1, yeast: 2, mould: 2 },
    addAt: 'water', evidence: 'moderate', natural: true,
    how: 'Rẻ và dễ mua ngoài chợ hoá chất; mạnh với nấm men, nấm mốc nên hợp toner và gel pH thấp.',
    caution: 'Chỉ còn tác dụng dưới pH 5,5 và yếu dần từ pH 5: trên mức đó gần như vô dụng dù nhãn vẫn ghi có chất bảo quản. Với vi khuẩn chỉ ở mức vừa, nên ghép thêm cồn benzyl hoặc phenoxyethanol cho kem.',
    limit: 'EU (Phụ lục V/1c và V/4): axit benzoic tối đa 0,5% tính theo axit cho sản phẩm lưu trên da, axit sorbic tối đa 0,6%.',
  },
  {
    id: 'geogard_ect',
    priority: 5,
    name: 'Cồn benzyl + axit salicylic + axit sorbic',
    trade: 'Geogard ECT, Plantaserv M',
    parts: [
      { id: 'ing_benzyl_alcohol', inci: 'Benzyl Alcohol' },
      { id: 'ing_salicylic_acid', inci: 'Salicylic Acid' },
      { id: 'ing_sorbic_acid', inci: 'Sorbic Acid' },
    ],
    min: 0.6, max: 1, phMin: 3, phMax: 5.5, power: { bacteria: 2, yeast: 2, mould: 2 },
    addAt: 'cool', evidence: 'moderate', natural: true,
    how: 'Hệ tự nhiên phủ đủ ba nhóm cho công thức pH thấp; hay dùng cho serum và kem có axit.',
    caution: 'Chứa axit salicylic nên không dùng cho sản phẩm trẻ em và người tránh BHA; mất tác dụng trên pH 5,5.',
    limit: 'EU (Phụ lục V/3, V/4, V/34): axit salicylic tối đa 0,5% tính theo axit, axit sorbic 0,6%, cồn benzyl 1%.',
  },
  {
    id: 'optiphen_plus',
    priority: 3,
    name: 'Phenoxyethanol + caprylyl glycol + axit sorbic',
    trade: 'Optiphen Plus',
    parts: [
      { id: 'ing_phenoxyethanol', inci: 'Phenoxyethanol' },
      { id: 'ing_caprylyl_glycol', inci: 'Caprylyl Glycol' },
      { id: 'ing_sorbic_acid', inci: 'Sorbic Acid' },
    ],
    min: 0.75, max: 1.5, phMin: 3, phMax: 6, power: { bacteria: 2, yeast: 2, mould: 2 },
    addAt: 'cool', evidence: 'moderate',
    how: 'Bản vá nấm mốc của phenoxyethanol: thêm axit sorbic và caprylyl glycol nên phủ đủ ba nhóm ở pH axit nhẹ.',
    caution: 'Axit sorbic kéo khoảng dùng xuống dưới pH 6; dùng 1,5% có thể làm loãng nhũ tương.',
    limit: 'EU (Phụ lục V/29 và V/4): phenoxyethanol tối đa 1%, axit sorbic 0,6%.',
  },
  {
    id: 'geogard_ultra',
    priority: 8,
    name: 'Gluconolacton + natri benzoat',
    trade: 'Geogard Ultra, Plantaserv Q',
    parts: [{ id: 'ing_gluconolactone', inci: 'Gluconolactone' }, { id: 'ing_sodium_benzoate', inci: 'Sodium Benzoate' }],
    min: 0.75, max: 1.2, phMin: 3, phMax: 5.5, power: { bacteria: 1, yeast: 2, mould: 2 },
    addAt: 'water', evidence: 'moderate', natural: true,
    how: 'Gluconolacton vừa giữ ion kim loại vừa cấp ẩm nhẹ, giúp natri benzoat làm việc tốt hơn; hợp công thức dịu cho da nhạy cảm.',
    caution: 'Hạ pH công thức sau khi cho vào: luôn đo lại. Vẫn phụ thuộc pH thấp như mọi hệ benzoat.',
    limit: 'EU (Phụ lục V/1c): axit benzoic tối đa 0,5% tính theo axit cho sản phẩm lưu trên da.',
  },
  {
    id: 'chlorphenesin_phenoxy',
    priority: 6,
    name: 'Phenoxyethanol + chlorphenesin',
    parts: [{ id: 'ing_phenoxyethanol', inci: 'Phenoxyethanol' }, { id: 'ing_chlorphenesin', inci: 'Chlorphenesin' }],
    min: 0.7, max: 1.1, phMin: 3, phMax: 8, power: { bacteria: 2, yeast: 2, mould: 2 },
    addAt: 'cool', evidence: 'moderate',
    how: 'Ghép thủ công khi cần phủ nấm mốc mà vẫn giữ khoảng pH rộng: phenoxyethanol 0,7–0,9% cộng chlorphenesin 0,2%.',
    caution: 'Chlorphenesin dạng bột khó tan: hoà trước trong glycol hoặc nước ấm. Có báo cáo mẫn cảm tiếp xúc.',
    limit: 'EU (Phụ lục V/29 và V/50): phenoxyethanol tối đa 1%, chlorphenesin tối đa 0,3%.',
  },
  {
    id: 'diol_only',
    priority: 10,
    name: 'Chỉ dùng diol: 1,2-hexanediol + caprylyl glycol',
    trade: 'kiểu "không chất bảo quản" của mỹ phẩm Hàn Quốc',
    parts: [{ id: 'ing_hexanediol', inci: '1,2-Hexanediol' }, { id: 'ing_caprylyl_glycol', inci: 'Caprylyl Glycol' }],
    min: 2, max: 5, phMin: 3, phMax: 9, power: { bacteria: 1, yeast: 1, mould: 1 },
    addAt: 'cool', evidence: 'emerging',
    how: 'Hai diol vừa cấp ẩm vừa hãm vi sinh; trên nhãn trông như không có chất bảo quản nên các hãng Hàn Quốc rất hay dùng.',
    caution: 'Một mình thường không đủ cho công thức nhiều nước làm tại nhà, vì không có cách thử thách vi sinh ở nhà để biết đủ hay chưa. Chỉ nên xem là chất tăng lực cho một hệ thật.',
    limit: 'Không nằm trong Phụ lục V: pháp lý xem là chất đa năng.',
  },
  {
    id: 'ferment',
    priority: 11,
    name: 'Dịch lên men củ cải (Leucidal)',
    trade: 'Leucidal Liquid, Leucidal SF',
    parts: [{ id: 'ing_leuconostoc_radish_root_ferment_filtrate', inci: 'Leuconostoc/Radish Root Ferment Filtrate' }],
    min: 2, max: 4, phMin: 3, phMax: 8, power: { bacteria: 1, yeast: 0, mould: 0 },
    addAt: 'cool', evidence: 'emerging',
    how: 'Được quảng cáo là chất bảo quản tự nhiên hoàn toàn, chứa peptide kháng khuẩn từ quá trình lên men.',
    caution: 'Nhiều báo cáo trượt thử thách vi sinh khi dùng một mình, nhất là với nấm mốc. Không nên dùng làm hệ bảo quản duy nhất cho công thức có nước.',
    limit: 'Không nằm trong Phụ lục V.',
  },
  {
    id: 'alcohol_20',
    priority: 12,
    name: 'Cồn từ 20% trở lên',
    parts: [{ id: 'ing_alcohol', inci: 'Alcohol' }],
    min: 20, max: 30, phMin: 3, phMax: 9, power: { bacteria: 2, yeast: 2, mould: 1 },
    addAt: 'cool', evidence: 'strong',
    how: 'Từ khoảng 20% khối lượng trở lên, cồn tự giữ được công thức: cách bảo quản của nước hoa, toner cồn và xịt khử khuẩn.',
    caution: 'Rất khô và rát với da khô, da nhạy cảm, da đang dùng retinoid. Dưới 20% thì không bảo quản được mà chỉ làm khô da.',
  },
]

/** Chất tăng lực: không bảo quản được một mình, nhưng làm hệ chính mạnh hơn rõ rệt */
export const BOOSTERS: { id: string; name: string; inci: string; min: number; max: number; how: string }[] = [
  { id: 'ing_disodium_edta', name: 'Dinatri EDTA', inci: 'Disodium EDTA', min: 0.05, max: 0.2, how: 'Giữ ion kim loại, phá màng vi khuẩn gram âm nên hệ chính làm việc nhẹ hơn.' },
  { id: 'ing_sodium_phytate', name: 'Natri phytat', inci: 'Sodium Phytate', min: 0.05, max: 0.2, how: 'Bản tự nhiên của EDTA, cùng tác dụng giữ ion kim loại, đạt chuẩn COSMOS.' },
  { id: 'ing_caprylyl_glycol', name: 'Caprylyl glycol', inci: 'Caprylyl Glycol', min: 0.3, max: 1, how: 'Tăng lực cho phenoxyethanol và các hệ axit, đồng thời cấp ẩm.' },
  { id: 'ing_hexanediol', name: '1,2-Hexanediol', inci: '1,2-Hexanediol', min: 1, max: 3, how: 'Hãm vi sinh nhẹ và làm hoạt chất tan tốt hơn.' },
  { id: 'ing_ehg', name: 'Ethylhexylglycerin', inci: 'Ethylhexylglycerin', min: 0.1, max: 0.3, how: 'Làm yếu màng tế bào vi khuẩn, thường bán trộn sẵn với phenoxyethanol.' },
  { id: 'ing_glyceryl_caprylate', name: 'Glyceryl caprylat', inci: 'Glyceryl Caprylate', min: 0.3, max: 1, how: 'Vừa nhũ hoá nhẹ vừa hãm vi sinh, hợp hệ tự nhiên.' },
  { id: 'ing_sodium_levulinate', name: 'Natri levulinat', inci: 'Sodium Levulinate', min: 0.5, max: 2, how: 'Đi cùng natri anisat trong các hệ tự nhiên, chỉ hiệu quả ở pH thấp.' },
]

export const SYSTEM_BY_ID: Record<string, PresvSystem> = Object.fromEntries(SYSTEMS.map((s) => [s.id, s]))

/** Hệ phủ đủ ba nhóm vi sinh ở mức dùng được */
export const isBroad = (s: PresvSystem) => s.power.bacteria >= 2 && s.power.yeast >= 2 && s.power.mould >= 2

/** Nhóm vi sinh mà hệ này chưa phủ chắc */
export const weakAgainst = (s: PresvSystem): Germ[] =>
  (Object.keys(GERM_VI) as Germ[]).filter((g) => s.power[g] < 2)

export type PresvPick = { sys: PresvSystem; fit: Fit; why: string }

/**
 * Xếp các hệ theo độ hợp với pH công thức.
 * ph null nghĩa là chưa đo: khi đó không loại hệ nào, chỉ xếp hệ có khoảng pH rộng lên trước.
 */
export function pickSystems(o: { ph?: number | null; natural?: boolean } = {}): PresvPick[] {
  const ph = o.ph ?? null
  const out: PresvPick[] = SYSTEMS.map((sys) => {
    if (ph == null) return { sys, fit: 'good' as Fit, why: `Làm việc trong khoảng pH ${vnPh(sys.phMin)}–${vnPh(sys.phMax)}.` }
    if (ph > sys.phMax) return { sys, fit: 'no' as Fit, why: `Chỉ còn tác dụng tới pH ${vnPh(sys.phMax)}, công thức đang ở pH ${vnPh(ph)}.` }
    if (ph < sys.phMin) return { sys, fit: 'no' as Fit, why: `Cần pH từ ${vnPh(sys.phMin)} trở lên.` }
    if (sys.phMax - ph < 0.3) return { sys, fit: 'edge' as Fit, why: `Sát mép trên: hệ này hết tác dụng từ pH ${vnPh(sys.phMax)}, pH công thức dễ trôi lên khi để lâu.` }
    return { sys, fit: 'good' as Fit, why: `Còn nguyên tác dụng ở pH ${vnPh(ph)}.` }
  })
  const rank = (p: PresvPick) =>
    (p.fit === 'good' ? 0 : p.fit === 'edge' ? 1 : 2) * 1000
    + (o.natural && !p.sys.natural ? 100 : 0)
    + p.sys.priority
  return out.sort((a, b) => rank(a) - rank(b))
}

const vnPh = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 1 })

/** Một câu gợi ý cho Phòng pha chế: hệ hợp nhất với pH đang có, kèm liều */
export function suggestLine(ph?: number | null): string {
  // Chỉ gợi ý hệ đủ mạnh làm hệ chính: diol, dịch lên men và cồn không đứng một mình được
  const strong = (s: PresvSystem) => s.id !== 'alcohol_20' && s.power.bacteria >= 2 && s.power.yeast >= 2
  const best = pickSystems({ ph }).filter((p) => p.fit !== 'no' && strong(p.sys)).slice(0, 2)
  if (!best.length) return 'Không hệ bảo quản nào còn chắc ở khoảng pH này: hạ pH xuống dưới 8 rồi chọn lại.'
  const one = (p: PresvPick) => `${p.sys.name} ${vnPh(p.sys.min)}–${vnPh(p.sys.max)}%`
  const tail = ph == null ? ' Đo pH thành phẩm rồi chọn lại cho chắc.' : ''
  return `Thêm ${one(best[0])}${best[1] ? `, hoặc ${one(best[1])}` : ''}.${tail}`
}

/**
 * pH cao nhất mà từng chất bảo quản còn tác dụng, để soi công thức đã pha.
 * Số lấy từ tài liệu kỹ thuật nhà cung cấp; trên mức này chất vẫn có mặt trên nhãn nhưng gần như không bảo vệ gì.
 */
export const PH_MAX_BY_ING: Record<string, number> = {
  ing_phenoxyethanol: 8,
  ing_chlorphenesin: 8,
  ing_caprylhydroxamic_acid: 8,
  ing_diazolidinyl_urea: 9,
  ing_ipbc: 9,
  ing_benzyl_alcohol: 6,
  ing_dehydroacetic_acid: 6,
  ing_sodium_benzoate: 5.5,
  ing_benzoic_acid: 5.5,
  ing_potassium_sorbate: 5.5,
  ing_sorbic_acid: 5.5,
  ing_sodium_levulinate: 5.5,
  ing_sodium_anisate: 5.5,
  ing_p_anisic_acid: 5.5,
}

/** Chất bảo quản trong công thức đã hết tác dụng ở pH này chưa */
export function outOfRange(id: string, ph: number | null): number | null {
  const max = PH_MAX_BY_ING[id]
  return max != null && ph != null && ph > max ? max : null
}
