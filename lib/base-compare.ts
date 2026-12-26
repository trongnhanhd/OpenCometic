/**
 * So sánh các dạng nền trên cùng một hoạt chất.
 *
 * Mỗi hoạt chất có một pha hoà tan, một khoảng pH và một cặp số (khối lượng phân tử, logP).
 * Từ đó, với từng dạng nền trong lib/bases.ts, file này trả lời bốn câu:
 *   1. Nền có mang được hoạt chất không (pha hoà tan và khoảng pH)?
 *   2. Dùng được tới bao nhiêu phần trăm trong nền đó?
 *   3. Vào da được bao nhiêu, so với các nền khác (phương trình Potts–Guy trong lib/optimize.ts,
 *      nhân tỷ lệ axit tự do ở pH nền đặt được và hệ số nền)?
 *   4. Giữ được hoạt tính bao lâu, và đổi lại cảm giác gì trên da?
 *
 * Phép tính chạy trên một "khung đại diện" của từng nền: phần giữ ẩm giống hệt nhau ở mọi nền
 * (nước + glycerin 4%), nên chênh lệch giữa các nền chỉ đến từ đúng những thứ làm nên dạng nền:
 * lượng dầu, lớp bơ sáp khoá ẩm, chất tạo bọt và khoảng pH nền làm được. Khung này không có
 * chất tăng thấm; công thức thật thêm propanediol thì thấm hơn con số ở đây.
 *
 * File không gọi mạng, không import dữ liệu động, chạy thẳng bằng Node (scripts/check-base-compare.mts).
 */
import { BASES, phaseFit, type BaseForm } from './bases.ts'
import { ACTIVES, type ActivePhase } from './skin-research.ts'
import { PERMEATION, absorption, type Absorption, type Level, type OptInput, type OptItem, type Perm } from './optimize.ts'
import { foldName } from './ingredient-names.ts'

// ---------------------------------------------------------------------------
// Danh mục hoạt chất so sánh được
// ---------------------------------------------------------------------------
export type ActiveGroup = 'axit' | 'vitamin-c' | 'retinoid' | 'sang-da' | 'diu-da' | 'duong-am' | 'chong-oxy-hoa' | 'peptide' | 'lipid'
export const GROUP_LABEL: Record<ActiveGroup, string> = {
  axit: 'Axit tẩy da chết',
  'vitamin-c': 'Vitamin C và dẫn xuất',
  retinoid: 'Retinoid và chất tương tự',
  'sang-da': 'Làm sáng, mờ thâm',
  'diu-da': 'Làm dịu, phục hồi',
  'duong-am': 'Cấp ẩm, giữ nước',
  'chong-oxy-hoa': 'Chống oxy hoá',
  peptide: 'Peptide',
  lipid: 'Lipid hàng rào',
}
export const GROUP_IDS: ActiveGroup[] = ['axit', 'vitamin-c', 'retinoid', 'sang-da', 'diu-da', 'duong-am', 'chong-oxy-hoa', 'peptide', 'lipid']

/**
 * Nhóm hiển thị của mọi hoạt chất so sánh được, và với hoạt chất chưa có trong bảng ACTIVES
 * (lib/skin-research.ts) thì thêm pha hoà tan cùng khoảng pH nên giữ.
 * Khoảng pH là khoảng hoạt chất còn bền và còn tác dụng, theo tài liệu nhà cung cấp và tổng quan dược mỹ phẩm.
 */
type Meta = { group: ActiveGroup; phase?: ActivePhase; ph?: [number, number]; note?: string; /** từ khoá người dùng hay gõ, ngoài tên và INCI */ find?: string }
const META: Record<string, Meta> = {
  // Axit tẩy da chết
  ing_glycolic_acid: { group: 'axit', find: 'AHA axit trai cay', phase: 'water', ph: [3, 4.5], note: 'Phân tử nhỏ nhất nhóm AHA nên thấm sâu nhất, cũng rát nhất.' },
  ing_lactic_acid: { group: 'axit', find: 'AHA axit sua' },
  ing_malic_acid: { group: 'axit', find: 'AHA axit tao', phase: 'water', ph: [3, 4.5] },
  ing_mandelic_acid: { group: 'axit', find: 'AHA axit hanh nhan', phase: 'water', ph: [3, 4.5], note: 'Phân tử to và ưa dầu hơn AHA khác: thấm chậm, dịu hơn, hợp da nhạy cảm và da mụn.' },
  ing_citric_acid: { group: 'axit', find: 'AHA axit chanh', phase: 'water', ph: [3, 4.5], note: 'Chủ yếu dùng để chỉnh pH; tẩy da chết chỉ là tác dụng phụ ở nồng độ cao.' },
  ing_salicylic_acid: { group: 'axit', find: 'BHA' },
  ing_gluconolactone: { group: 'axit', find: 'PHA' },
  ing_lactobionic_acid: { group: 'axit', find: 'PHA', phase: 'water', ph: [3.5, 5], note: 'PHA phân tử lớn: gần như chỉ làm việc ở bề mặt, dịu nhất nhóm axit.' },
  ing_azelaic_acid: { group: 'axit', find: 'AZA', phase: 'solvent', ph: [4, 5], note: 'Rất khó tan: phải hoà trong propanediol hoặc làm dạng huyền phù, không tự tan trong nước.' },
  // Vitamin C
  ing_ascorbic_acid: { group: 'vitamin-c', find: 'vitamin C LAA' },
  ing_ethyl_ascorbic_acid: { group: 'vitamin-c', find: 'vitamin C EAA 3-O-ethyl', phase: 'cool', ph: [4, 6.5], note: 'Tan trong nước, bền hơn hẳn axit ascorbic, không cần pH dưới 3,5.' },
  ing_magnesium_ascorbyl_phosphate: { group: 'vitamin-c', find: 'vitamin C MAP', phase: 'water', ph: [6, 8.5], note: 'Chỉ bền ở pH trung tính đến kiềm nhẹ, ngược với phần lớn nền dưỡng da.' },
  ing_sodium_ascorbyl_phosphate: { group: 'vitamin-c', find: 'vitamin C SAP', phase: 'water', ph: [6, 8.5], note: 'Như MAP, cần pH từ 6 trở lên; dưới mức đó tự thuỷ phân.' },
  ing_ascorbyl_glucoside: { group: 'vitamin-c', find: 'vitamin C AA2G', phase: 'cool', ph: [5, 7], note: 'Cần men trên da cắt đường mới thành vitamin C, nên tác dụng chậm và nhẹ.' },
  ing_thd_ascorbate: { group: 'vitamin-c', find: 'vitamin C THDA ascorbyl', phase: 'oil', note: 'Dạng tan trong dầu: chỉ vào được nền có pha dầu, bù lại bền nhất.' },
  // Retinoid
  ing_retinol: { group: 'retinoid', find: 'vitamin A retinoid' },
  ing_retinal: { group: 'retinoid', find: 'vitamin A retinoid retinaldehyde', phase: 'oil', note: 'Mạnh hơn retinol một bậc, dễ hỏng vì ánh sáng và oxy hơn.' },
  ing_retinyl_palmitate: { group: 'retinoid', find: 'vitamin A retinoid', phase: 'oil', note: 'Ester yếu nhất nhóm: phân tử lớn, phải chuyển hoá nhiều bước.' },
  ing_bakuchiol: { group: 'retinoid', find: 'retinoid thay the', phase: 'oil', note: 'Không phải retinoid, chỉ tác động lên cùng nhóm gen; không gây nhạy nắng.' },
  // Làm sáng
  ing_niacinamide: { group: 'sang-da', find: 'vitamin B3' },
  ing_alpha_arbutin: { group: 'sang-da', find: 'lam sang arbutin' },
  ing_arbutin: { group: 'sang-da', phase: 'cool', ph: [4, 6.5], note: 'Dạng beta rẻ hơn alpha-arbutin nhưng kém bền hơn ở pH thấp.' },
  ing_kojic_acid: { group: 'sang-da', find: 'lam sang', phase: 'water', ph: [4, 6], note: 'Dễ đổi màu nâu khi gặp ánh sáng và kim loại; cần chất chống oxy hoá đi kèm.' },
  ing_tranexamic_acid: { group: 'sang-da', find: 'TXA lam sang', phase: 'water', ph: [4, 7], note: 'Phân tử mang điện tích nên vào da ít; thường dùng nồng độ cao 2–5%.' },
  ing_acetyl_glucosamine: { group: 'sang-da', phase: 'water', ph: [4, 7], note: 'Hợp với niacinamide, hay dùng chung để mờ thâm.' },
  // Làm dịu, phục hồi
  ing_panthenol: { group: 'diu-da', find: 'vitamin B5 pro-vitamin' },
  ing_allantoin: { group: 'diu-da' },
  ing_centella: { group: 'diu-da', find: 'rau ma CICA' },
  ing_madecassoside: { group: 'diu-da', find: 'rau ma CICA', phase: 'cool', ph: [4, 7], note: 'Hoạt chất làm dịu chính của rau má, tan trong nước.' },
  ing_asiaticoside: { group: 'diu-da', find: 'rau ma CICA', phase: 'water', ph: [4, 7] },
  ing_asiatic_acid: { group: 'diu-da', find: 'rau ma CICA', phase: 'solvent', note: 'Dạng axit của rau má: tan kém, phải hoà trong propanediol hoặc cồn trước.' },
  ing_madecassic_acid: { group: 'diu-da', find: 'rau ma CICA', phase: 'solvent' },
  ing_glycyrrhetinic_acid: { group: 'diu-da', find: 'cam thao', phase: 'oil', note: 'Chiết xuất cam thảo tan trong dầu, làm dịu da đỏ.' },
  ing_dipotassium_glycyrrhizate: { group: 'diu-da', find: 'cam thao', phase: 'water', ph: [4, 7], note: 'Dạng muối tan trong nước của cam thảo, dịu và dễ dùng hơn.' },
  ing_zinc_pca: { group: 'diu-da', phase: 'water', ph: [4, 6], note: 'Giảm tiết bã nhờn; kết tủa khi gặp một số chất làm đặc anion.' },
  ing_adenosine: { group: 'diu-da' },
  // Cấp ẩm
  ing_glycerin: { group: 'duong-am' },
  ing_sodium_hyaluronate: { group: 'duong-am', find: 'HA axit hyaluronic cap nuoc' },
  ing_hydrolyzed_hyaluronic_acid: { group: 'duong-am', find: 'HA axit hyaluronic phan tu nho', phase: 'water', ph: [4, 7], note: 'Phân tử nhỏ nên ngấm được lớp sừng, khác với natri hyaluronat chỉ nằm trên bề mặt.' },
  ing_beta_glucan: { group: 'duong-am', phase: 'water', ph: [4, 7], note: 'Polyme từ men hoặc yến mạch: tạo màng giữ nước, làm dịu.' },
  ing_urea: { group: 'duong-am', find: 'ure cap am' },
  ing_ectoin: { group: 'duong-am', phase: 'water', ph: [4, 8], note: 'Phân tử nhỏ, hút nước rất mạnh, bền với nhiệt và pH.' },
  ing_hydroxyectoine: { group: 'duong-am', phase: 'water', ph: [4, 8] },
  ing_sodium_pca: { group: 'duong-am' },
  ing_betaine: { group: 'duong-am' },
  ing_aloe: { group: 'duong-am' },
  // Chống oxy hoá
  ing_ferulic_acid: { group: 'chong-oxy-hoa', phase: 'solvent', ph: [3, 5], note: 'Phải hoà trong cồn hoặc propanediol trước; giữ vitamin C lâu hỏng hơn.' },
  ing_resveratrol: { group: 'chong-oxy-hoa', phase: 'solvent', note: 'Rất khó tan, dễ ngả vàng; hay dùng dạng đã hoà sẵn.' },
  ing_green_tea: { group: 'chong-oxy-hoa', find: 'tra xanh EGCG' },
  ing_tocopherol: { group: 'chong-oxy-hoa', find: 'vitamin E', phase: 'oil', note: 'Vitamin E: vừa chống oxy hoá cho da vừa giữ dầu trong công thức khỏi ôi.' },
  ing_caffeine: { group: 'chong-oxy-hoa', find: 'cafein quang mat', phase: 'water', ph: [4, 7], note: 'Phải hoà trong nước nóng 60–70 °C mới tan hết.' },
  ing_witch_hazel: { group: 'chong-oxy-hoa' },
  ing_tea_tree_oil: { group: 'chong-oxy-hoa' },
  // Peptide
  ing_tripeptide_1: { group: 'peptide', find: 'peptide GHK', phase: 'cool', ph: [4, 7], note: 'GHK dạng tự do; tránh pha chung với vitamin C nồng độ cao.' },
  ing_copper_tripeptide_1: { group: 'peptide', find: 'peptide GHK-Cu dong', phase: 'cool', ph: [4, 7], note: 'GHK-Cu màu xanh, kỵ vitamin C và chất chống oxy hoá mạnh.' },
  ing_palmitoyl_tripeptide_1: { group: 'peptide', find: 'peptide', phase: 'cool', ph: [4, 7], note: 'Gắn đuôi béo nên vào lớp sừng tốt hơn GHK trần.' },
  ing_acetyl_hexapeptide_8: { group: 'peptide', find: 'peptide argireline botox', phase: 'cool', ph: [4, 7], note: 'Phân tử lớn, hầu như chỉ làm việc ở bề mặt; thường bán ở dạng dung dịch 5–10%.' },
  // Lipid hàng rào
  ing_ceramide_np: { group: 'lipid', find: 'ceramide hang rao', phase: 'oil', note: 'Phải đun 70 °C trong pha dầu mới tan, nguội lại thành gel; dùng 0,05–1%.' },
  ing_squalane: { group: 'lipid', find: 'squalan dau nhe' },
  ing_shea: { group: 'lipid' },
  ing_sunflower: { group: 'lipid' },
  ing_kaolin: { group: 'diu-da' },
  // --- Bổ sung đợt 12/2026 ---
  ing_capryloyl_salicylic_acid: { group: 'axit', find: 'BHA LHA lipo hydroxy' },
  ing_thiamidol: { group: 'sang-da', find: 'thiamidol nam tyrosinase' },
  ing_hexylresorcinol: { group: 'sang-da', find: 'resorcinol nam tham' },
  ing_phenylethyl_resorcinol: { group: 'sang-da', find: 'resorcinol symwhite 377 nam' },
  ing_potassium_azeloyl_diglycinate: { group: 'sang-da', find: 'azeloyl azelaic tan nuoc' },
  ing_glutathione: { group: 'sang-da', find: 'glutathione trang da GSH' },
  ing_hpr: { group: 'retinoid', find: 'granactive retinoid HPR' },
  ing_polyglutamic_acid: { group: 'duong-am', find: 'PGA polyglutamic cap am' },
  ing_trehalose: { group: 'duong-am', find: 'trehalose duong cap am' },
  ing_colloidal_oatmeal: { group: 'diu-da', find: 'yen mach oat lam diu ngua' },
  ing_bisabolol: { group: 'diu-da', find: 'hoa cuc chamomile lam diu' },
  ing_houttuynia_cordata_extract: { group: 'diu-da', find: 'diep ca houttuynia mun' },
  ing_galactomyces: { group: 'duong-am', find: 'len men ferment galactomyces toner' },
  ing_snail_secretion: { group: 'diu-da', find: 'oc sen snail mucin' },
  ing_sodium_dna: { group: 'diu-da', find: 'PDRN DNA ca hoi phuc hoi' },
  ing_coenzyme_q10: { group: 'chong-oxy-hoa', find: 'Q10 ubiquinone' },
  ing_alpha_lipoic_acid: { group: 'chong-oxy-hoa', find: 'ALA lipoic' },
  ing_astaxanthin: { group: 'chong-oxy-hoa', find: 'astaxanthin tao carotenoid' },
  ing_palmitoyl_pentapeptide4: { group: 'peptide', find: 'matrixyl peptide nep nhan' },
  ing_acetyl_octapeptide3: { group: 'peptide', find: 'snap-8 peptide nep nhan dong' },
  ing_cholesterol: { group: 'lipid', find: 'cholesterol hang rao' },
  ing_phytosphingosine: { group: 'lipid', find: 'phytosphingosine tien chat ceramide' },
  ing_ceramide_ap: { group: 'lipid', phase: 'oil', find: 'ceramide hang rao', note: 'Đi cùng ceramide NP trong hỗn hợp ceramide thương mại; một mình ít khi đủ.' },
  ing_ceramide_eop: { group: 'lipid', phase: 'oil', find: 'ceramide hang rao', note: 'Ceramide có đuôi béo dài nhất, giữ các lớp lipid dính vào nhau.' },
  ing_glabridin: { group: 'sang-da', find: 'glabridin cam thao sang da' },
  ing_retinyl_retinoate: { group: 'retinoid', find: 'retinyl retinoate retinoid han quoc' },
  ing_artemisia_princeps_leaf_extract: { group: 'diu-da', find: 'ngai cuu artemisia ssuk' },
  ing_panax_ginseng_root_extract: { group: 'chong-oxy-hoa', find: 'nhan sam ginseng' },
  ing_bifida_ferment: { group: 'diu-da', find: 'bifida len men loi khuan' },
  ing_saccharomyces_ferment: { group: 'duong-am', find: 'men bia len men saccharomyces' },
  ing_lactobacillus_ferment_lysate: { group: 'diu-da', find: 'lactobacillus len men vi sinh' },
  ing_hydrolyzed_collagen: { group: 'duong-am', find: 'collagen thuy phan' },
  ing_butylresorcinol: { group: 'sang-da', find: 'butylresorcinol rucinol nam' },
  ing_undecylenoyl_phenylalanine: { group: 'sang-da', find: 'sepiwhite MSH nam' },
  ing_tetrapeptide_30: { group: 'peptide', find: 'peptide lam sang' },
  ing_phytic_acid: { group: 'sang-da', find: 'axit phytic giu kim loai chelate' },
  ing_ergothioneine: { group: 'chong-oxy-hoa', find: 'ergothioneine nam luu huynh' },
  ing_idebenone: { group: 'chong-oxy-hoa', find: 'idebenone Q10 tong hop' },
  ing_tocotrienols: { group: 'chong-oxy-hoa', find: 'tocotrienol vitamin E T3 cam gao' },
  ing_melatonin: { group: 'chong-oxy-hoa', find: 'melatonin ban dem' },
  ing_palmitoyl_tripeptide38: { group: 'peptide', find: 'matrixyl synthe 6 nep nhan sau' },
  ing_palmitoyl_tetrapeptide7: { group: 'peptide', find: 'matrixyl 3000' },
  ing_dipeptide_diaminobutyroyl: { group: 'peptide', find: 'syn-ake noc ran nep nhan dong' },
  ing_sh_oligopeptide_1: { group: 'peptide', find: 'EGF yeu to tang truong han quoc' },
  ing_salicyloyl_phytosphingosine: { group: 'lipid', find: 'BHA lipid hang rao nhe' },
  ing_linoleic_acid: { group: 'lipid', find: 'vitamin F axit beo mun' },
  ing_sodium_lactate: { group: 'duong-am', find: 'NMF giu am natri lactat' },
  ing_sodium_hyaluronate_crosspolymer: { group: 'duong-am', find: 'HA lien ket cheo crosspolymer' },
  ing_alpha_glucan_oligosaccharide: { group: 'duong-am', find: 'prebiotic duong vi sinh' },
  ing_lactococcus_ferment: { group: 'diu-da', find: 'lactococcus len men hau sinh hoc' },
  ing_rice_ferment: { group: 'duong-am', find: 'nuoc gao len men sake' },
  ing_succinic_acid: { group: 'axit', find: 'axit succinic mun' },
  ing_propolis_extract: { group: 'diu-da', find: 'keo ong propolis' },
  ing_salix_alba_bark_extract: { group: 'diu-da', find: 'vo lieu trang salicin BHA tu nhien' },
  ing_scutellaria_baicalensis_root_extract: { group: 'diu-da', find: 'hoang cam baicalin' },
  ing_lactoferrin: { group: 'diu-da', find: 'lactoferrin dam sua' },
  // Đợt 4 (12/2026)
  ing_sulfur: { group: 'diu-da', find: 'luu huynh sulfur mun', phase: 'none', note: 'Không tan: phải làm dạng huyền phù, hợp mặt nạ hoặc kem chấm hơn kem dưỡng.' },
  ing_tetrahydrocurcumin: { group: 'chong-oxy-hoa', find: 'nghe khu mau curcumin' },
  ing_pinus_pinaster_bark_extract: { group: 'chong-oxy-hoa', find: 'pycnogenol vo thong bien' },
  ing_silybum_marianum_fruit_extract: { group: 'chong-oxy-hoa', find: 'silymarin ke sua cuc gai' },
  ing_hydroxytyrosol: { group: 'chong-oxy-hoa', find: 'polyphenol o liu' },
  ing_quercetin: { group: 'chong-oxy-hoa', find: 'quercetin flavonoid' },
  ing_spermidine: { group: 'chong-oxy-hoa', find: 'spermidin polyamine toc' },
  ing_carnosine: { group: 'chong-oxy-hoa', find: 'carnosin chong glycat' },
  ing_creatine: { group: 'chong-oxy-hoa', find: 'creatin nang luong te bao' },
  ing_saccharide_isomerate: { group: 'duong-am', find: 'pentavitin duong giu am lau' },
  ing_xylitylglucoside: { group: 'duong-am', find: 'aquaxyl xylitol giu am' },
  ing_taurine: { group: 'duong-am', find: 'taurin giu nuoc te bao' },
  ing_acetyl_tetrapeptide5: { group: 'peptide', find: 'eyeseryl bong mat' },
  ing_oligopeptide_68: { group: 'peptide', find: 'b-white peptide lam sang' },
  ing_nonapeptide_1: { group: 'peptide', find: 'melanostatin nonapeptide' },
  ing_hexapeptide_11: { group: 'peptide', find: 'peptamide 6 hexapeptide' },
  ing_decapeptide_12: { group: 'peptide', find: 'lumixyl decapeptide nam' },
  ing_retinyl_propionate: { group: 'retinoid', find: 'retinyl propionat este retinoid diu' },
  ing_ceramide_ng: { group: 'lipid', find: 'ceramide NG hang rao' },
  ing_boswellia_serrata_extract: { group: 'diu-da', find: 'nhu huong boswellia khang viem' },
}

/** Hàng nguyên liệu lấy từ thư viện, chỉ những cột phép so sánh cần tới */
export type LibRow = { id: string; name_vi: string; inci?: string | null; typical_min?: number | null; typical_max?: number | null }

export type ActiveInfo = {
  id: string
  name: string
  inci: string | null
  group: ActiveGroup
  phase: ActivePhase
  phMin: number | null
  phMax: number | null
  /** khoảng nồng độ thường dùng (%) */
  min: number | null
  max: number | null
  /** khối lượng phân tử và logP, null khi chưa có số liệu */
  perm: Perm | null
  note: string | null
  /** từ khoá phụ cho ô tìm kiếm */
  find: string | null
}

/** Hoạt chất có đủ số liệu để so sánh giữa các nền */
export const COMPARABLE_IDS = Object.keys(META)

/**
 * Gộp số liệu của một hoạt chất: bảng ACTIVES trước (đã có pha, pH, liều, bằng chứng),
 * sau đó tới bảng META của file này, cuối cùng lấy tên và liều thường dùng từ thư viện nguyên liệu.
 */
export function activeInfo(id: string, lib?: LibRow | null): ActiveInfo | null {
  const meta = META[id]
  if (!meta) return null
  const a = ACTIVES[id]
  const phase = a?.phase ?? meta.phase
  const name = a?.name ?? lib?.name_vi
  // Thiếu tên hoặc thiếu pha hoà tan thì không so được: bỏ khỏi danh mục thay vì hiện mã nguyên liệu
  if (!phase || !name) return null
  const ph = meta.ph
  return {
    id,
    name,
    inci: a?.inci ?? lib?.inci ?? null,
    group: meta.group,
    phase,
    phMin: a?.phMin ?? ph?.[0] ?? null,
    phMax: a?.phMax ?? ph?.[1] ?? null,
    min: a?.min ?? lib?.typical_min ?? null,
    max: a?.max ?? lib?.typical_max ?? null,
    perm: PERMEATION[id] ?? null,
    note: meta.note ?? null,
    find: meta.find ?? null,
  }
}

/** Cả danh mục, xếp theo nhóm rồi theo tên, để đổ vào ô tìm hoạt chất */
export function comparableActives(libs: Map<string, LibRow> | Record<string, LibRow> = {}): ActiveInfo[] {
  const get = (id: string) => (libs instanceof Map ? libs.get(id) : libs[id])
  return COMPARABLE_IDS.map((id) => activeInfo(id, get(id)))
    .filter((x): x is ActiveInfo => !!x)
    .sort((x, y) => GROUP_IDS.indexOf(x.group) - GROUP_IDS.indexOf(y.group) || x.name.localeCompare(y.name, 'vi'))
}

/** Chuỗi để lọc trong ô tìm hoạt chất: tên, tên INCI, từ khoá hay gõ và tên nhóm */
export const searchText = (a: ActiveInfo) => foldName(`${a.name} ${a.inci ?? ''} ${a.find ?? ''} ${GROUP_LABEL[a.group]}`)
/** Lọc danh mục theo chữ người dùng gõ; chuỗi rỗng trả về cả danh mục */
export function findActives(items: ActiveInfo[], q: string): ActiveInfo[] {
  const k = foldName(q.trim())
  return k ? items.filter((a) => searchText(a).includes(k)) : items
}

// ---------------------------------------------------------------------------
// Khung đại diện của một nền, chỉ dùng cho phép tính
// ---------------------------------------------------------------------------
const HINT: Record<ActivePhase, string> = { water: 'water', cool: 'water', solvent: 'water', oil: 'oil', none: 'water' }
const item = (id: string, name: string, pct: number, functions: string[], phase: string | null): OptItem =>
  ({ id, name, pct: Math.round(pct * 1000) / 1000, functions, phase_hint: phase, typical_min: null, typical_max: null })

export function frame(b: BaseForm, a: ActiveInfo, dose: number, ph: number | null): OptInput {
  const items: OptItem[] = []
  const left = () => Math.round((100 - items.reduce((s, x) => s + x.pct, 0)) * 1000) / 1000
  const want = (b.oil[0] + b.oil[1]) / 2
  const pushOil = (total: number) => {
    if (total <= 0) return
    if (b.feel.occl >= 5) {
      items.push(item(b.feel.body >= 9 ? 'ing_beeswax' : 'ing_shea', b.feel.body >= 9 ? 'sáp ong' : 'bơ hạt mỡ', total * 0.6, ['butter'], 'oil'))
      items.push(item('ing_cct', 'dầu trung tính', total * 0.4, ['emollient'], 'oil'))
    } else {
      items.push(item('ing_cct', 'dầu trung tính', total, ['emollient'], 'oil'))
    }
  }
  if (dose > 0) items.push(item(a.id, a.name, dose, ['active'], HINT[a.phase]))
  if (b.water) {
    if (a.id !== 'ing_glycerin') items.push(item('ing_glycerin', 'glycerin', 4, ['humectant'], 'water'))
    if (b.family === 'rua-troi') items.push(item('ing_coco_glucoside', 'chất tạo bọt dịu', 12, ['surfactant'], 'water'))
    pushOil(Math.min(want, left()))
    items.unshift(item('ing_aqua', 'nước', left(), ['solvent'], 'water'))
  } else if (want >= 50) {
    pushOil(left())
  } else {
    pushOil(Math.min(want, left()))
    items.push(item('ing_kaolin', 'bột khoáng', left(), ['absorbent'], 'solid'))
  }
  return {
    items,
    product_type: b.family === 'rua-troi' ? 'rinse_off' : 'leave_on',
    contains_water: b.water,
    ph: ph == null ? null : [ph, ph],
  }
}

/** pH nền sẽ đặt cho hoạt chất này: giữa phần giao của khoảng nền và khoảng hoạt chất */
export function targetPh(b: BaseForm, a: ActiveInfo): number | null {
  if (!b.ph) return null
  if (a.phMin == null || a.phMax == null) return Math.round(((b.ph[0] + b.ph[1]) / 2) * 10) / 10
  const lo = Math.max(b.ph[0], a.phMin)
  const hi = Math.min(b.ph[1], a.phMax)
  if (lo > hi) return null
  return Math.round(((lo + hi) / 2) * 10) / 10
}

// ---------------------------------------------------------------------------
// So sánh
// ---------------------------------------------------------------------------
export type Keep = { level: 'good' | 'ok' | 'warn'; text: string }
export type BaseActiveRow = {
  base: BaseForm
  ok: boolean
  why: string | null
  /** nồng độ cao nhất dùng được trong nền này (%) */
  dose: number
  doseWhy: string | null
  ph: number | null
  /** tỷ lệ dạng axit tự do ở pH đó (0–1) */
  freeAcid: number | null
  /** thang 0–100 so các nền với nhau */
  index: number | null
  zone: Absorption['zone'] | null
  level: Level
  /** hệ số nền của phép tính thấm và lý do */
  vehicle: number
  vehicleWhy: string[]
  keep: Keep
  /** nhận xét ngắn về công sức và cảm giác */
  note: string
  tips: string[]
}
export type ActiveCompare = {
  active: ActiveInfo
  rows: BaseActiveRow[]
  ok: BaseActiveRow[]
  best: BaseActiveRow | null
  /** điểm hoạt chất trong không gian khối lượng phân tử × logP, để vẽ biểu đồ */
  point: Absorption | null
  verdict: string
}

/** Hoạt chất dễ oxy hoá: nền có nước và ánh sáng làm hỏng nhanh */
const OXIDISES = (a: ActiveInfo) =>
  a.perm?.family === 'vitamin C' || a.perm?.family === 'retinoid' ||
  ['ing_ferulic_acid', 'ing_resveratrol', 'ing_green_tea', 'ing_kojic_acid'].includes(a.id)

const num = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',')

/** Nồng độ cao nhất dùng được trong một nền, và vì sao bị hạ xuống */
export function doseIn(b: BaseForm, a: ActiveInfo): { dose: number; why: string | null } {
  const want = a.max ?? a.min ?? 1
  const oil = (b.oil[0] + b.oil[1]) / 2
  if (a.phase === 'oil' && oil > 0) {
    // Hoạt chất tan trong dầu phải nằm gọn trong pha dầu: thực hành pha chế để khoảng 1/4 pha dầu
    const cap = Math.round(oil * 0.25 * 100) / 100
    if (cap < want) return { dose: cap, why: `pha dầu chỉ ${num(b.oil[0])}–${num(b.oil[1])}% nên hoà được tối đa khoảng ${num(cap)}%` }
  }
  if (b.family === 'rua-troi' && want > 2) return { dose: want, why: 'dùng được liều này nhưng chỉ ở trên da vài chục giây' }
  return { dose: want, why: null }
}

function keepIn(b: BaseForm, a: ActiveInfo): Keep {
  const oxid = OXIDISES(a)
  if (oxid && b.water) return { level: 'warn', text: 'Nền có nước nên hoạt chất oxy hoá nhanh: làm mẻ nhỏ, chai bơm tối màu, dùng trong 4–8 tuần, thêm vitamin E.' }
  if (oxid) return { level: 'good', text: 'Không có nước nên hoạt chất giữ hoạt tính lâu hơn nhiều; vẫn cần chai tối màu và tránh nắng.' }
  if (a.perm?.family === 'peptide' && b.water) return { level: 'ok', text: 'Peptide bền trong nước nếu giữ pH 4–7 và có chất bảo quản phổ rộng; tránh pha chung vitamin C nồng độ cao.' }
  if (b.water) return { level: 'ok', text: 'Bền trong nền nước khi giữ đúng khoảng pH và có chất bảo quản phổ rộng; dùng trong 3 tháng.' }
  return { level: 'good', text: 'Nền khan không cần chất bảo quản; giữ nơi mát để dầu không bị ôi.' }
}

function noteIn(b: BaseForm, a: ActiveInfo): string {
  const bits: string[] = []
  if (a.phase === 'solvent') bits.push('phải hoà trong propanediol hoặc cồn trước khi cho vào pha nước')
  if (a.phase === 'cool') bits.push('cho vào lúc nguội dưới 40 °C')
  if (a.phase === 'oil' && b.water) bits.push('cho vào pha dầu trước khi đánh nhũ')
  if (b.emulsifier) bits.push('phải đun hai pha và đánh nhũ hoá')
  if (b.feel.greasy >= 6) bits.push('nhờn, hợp ban đêm hơn ban ngày')
  if (b.feel.occl <= 1 && b.water) bits.push('không có lớp khoá ẩm nên da khô vẫn thấy căng sau đó')
  return bits.join('; ')
}

/** So một hoạt chất trên cả 14 dạng nền */
export function compareActive(a: ActiveInfo): ActiveCompare {
  const rows = BASES.map((base): BaseActiveRow => {
    const fit = phaseFit(base, a)
    const { dose, why: doseWhy } = doseIn(base, a)
    const ph = targetPh(base, a)
    const blank = { base, dose, doseWhy, ph, freeAcid: null, index: null, zone: null, level: 'info' as Level, vehicle: 1, vehicleWhy: [], keep: keepIn(base, a), note: noteIn(base, a), tips: [] }
    if (!fit.ok) return { ...blank, ok: false, why: fit.why ?? 'Không mang được hoạt chất này' }
    const res = absorption(frame(base, a, dose, ph))
    const hit = res.actives.find((x) => x.id === a.id) ?? null
    return {
      ...blank,
      ok: true,
      why: null,
      freeAcid: hit?.freeAcid ?? null,
      index: hit?.index ?? null,
      zone: hit?.zone ?? null,
      level: hit?.level ?? 'info',
      vehicle: res.vehicle.factor,
      vehicleWhy: res.vehicle.reasons,
      tips: (hit?.tips ?? []).map((t) => t.text),
    }
  })
  const ok = rows.filter((r) => r.ok).sort((x, y) => (y.index ?? -1) - (x.index ?? -1))
  const best = ok[0] ?? null
  const sorted = [...ok, ...rows.filter((r) => !r.ok)]
  return { active: a, rows: sorted, ok, best, point: pointOf(a), verdict: verdictOf(a, ok, best) }
}

/** Điểm của hoạt chất trên biểu đồ phân tử: tính trong nền serum để không bị hệ số nền làm lệch */
function pointOf(a: ActiveInfo): Absorption | null {
  if (!a.perm) return null
  const b = BASES.find((x) => x.id === 'serum') ?? BASES[0]
  const res = absorption(frame(b, a, a.max ?? a.min ?? 1, targetPh(b, a)))
  return res.actives.find((x) => x.id === a.id) ?? null
}

function verdictOf(a: ActiveInfo, ok: BaseActiveRow[], best: BaseActiveRow | null): string {
  const bare = (n: string) => n.replace(/\s*\(.*\)$/, '')
  if (!best) return `Không nền chung nào trong bảng mang được ${a.name}: hoạt chất này cần sản phẩm riêng, pha ngay trước khi dùng.`
  const idx = ok.map((r) => r.index).filter((x): x is number => x != null)
  const bits = [`${a.name} vào được ${ok.length}/${BASES.length} dạng nền.`]
  if (!idx.length) {
    bits.push(a.perm
      ? 'Phân tử quá lớn để qua lớp sừng nên nền nào cũng giữ nó lại trên bề mặt: chọn nền theo loại da và cảm giác bạn thích, không theo độ thấm.'
      : 'Chưa có số liệu khối lượng phân tử và logP cho chất này nên chưa xếp được các nền theo độ thấm: hãy so theo pha hoà tan, khoảng pH và cảm giác.')
    return bits.join(' ')
  }
  const top = Math.max(...idx)
  const low = Math.min(...idx)
  if (top <= 15) {
    bits.push(`Nền nào cũng chỉ đưa vào được rất ít (cao nhất ${top}/100): hoạt chất này làm việc ở bề mặt và trong lớp sừng, nên khác biệt giữa các nền nằm ở độ bền và cảm giác chứ không ở độ thấm.`)
    return bits.join(' ')
  }
  bits.push(`Vào da nhiều nhất ở ${bare(best.base.name)} (${best.index}/100).`)
  if (top - low <= 10) bits.push(`Chênh lệch giữa các nền chỉ ${top - low} điểm, nên cứ chọn nền hợp da bạn nhất.`)
  else bits.push(`Thấp nhất là ${bare(ok[ok.length - 1].base.name)} (${low}/100), chênh ${top - low} điểm.`)
  return bits.join(' ')
}
