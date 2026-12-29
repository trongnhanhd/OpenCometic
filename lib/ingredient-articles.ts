import { BASE_ARTICLES, BASE_SOURCES } from './ingredient-articles-base.ts'
import { EXTRA_ACTIVE_ARTICLES, EXTRA_BASE_ARTICLES, EXTRA_SOURCES } from './ingredient-articles-extra.ts'
import { MORE_ACTIVE_ARTICLES, MORE_BASE_ARTICLES, MORE_SOURCES } from './ingredient-articles-more.ts'
import { PLANT_ACTIVE_ARTICLES, PLANT_BASE_ARTICLES, PLANT_SOURCES } from './ingredient-articles-plants.ts'
import { REF_SOURCES } from './ingredient-article-refs.ts'
import { RARE_ACTIVE_ARTICLES, RARE_BASE_ARTICLES, RARE_SOURCES } from './ingredient-articles-rare.ts'

/**
 * Bài viết ngắn cho các hoạt chất được tìm nhiều, hiện ở trang nguyên liệu cho mọi người đọc.
 * Khoảng pH, pha thêm vào và cách phối nằm trong hướng dẫn Pro (`ingredient_guides`), không nhắc lại ở đây.
 * Liều pháp lý nằm ở `regulatory_limits`; số phần trăm trong bài là nồng độ của nghiên cứu, không phải liều khuyên dùng.
 */
export const ARTICLE_SOURCES = {
  ...BASE_SOURCES,
  ...MORE_SOURCES,
  ...EXTRA_SOURCES,
  ...PLANT_SOURCES,
  ...RARE_SOURCES,
  ...REF_SOURCES,
  niacinamide: ['Mechanistic Insights into the Multiple Functions of Niacinamide', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11047333/'],
  pigment: ['Cosmeceuticals for Hyperpigmentation: What is Available?', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3663177/'],
  vitC: ['Topical Vitamin C and the Skin: Mechanisms of Action and Clinical Applications', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5605218/'],
  vitCDeriv: ['Stability of vitamin C derivatives in solution and topical formulations', 'https://pubmed.ncbi.nlm.nih.gov/9172105/'],
  eye: ['A review of the efficacy of popular eye cream ingredients', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11175953/'],
  retinoid: ['Use of Retinoids in Topical Antiaging Treatments: A Focused Review of Clinical Evidence', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9618501/'],
  retinoidCosmetic: ['Cosmetic retinoid use in photoaged skin: A review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11788006/'],
  bakuchiol: ['Randomized, double-blind assessment of topical bakuchiol and retinol for facial photoageing', 'https://pubmed.ncbi.nlm.nih.gov/29947134/'],
  aha: ['Evaluating the Efficacy and Safety of Alpha-Hydroxy Acids in Dermatological Practice', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11268769/'],
  ahaFda: ['FDA: Alpha Hydroxy Acids in Cosmetics', 'https://www.fda.gov/cosmetics/cosmetic-ingredients/alpha-hydroxy-acids'],
  pha: ['A polyhydroxy acid skin care regimen provides antiaging effects comparable to an alpha-hydroxyacid regimen', 'https://pubmed.ncbi.nlm.nih.gov/15002657/'],
  acne: ['Topical azelaic acid, salicylic acid, nicotinamide, sulphur, zinc and fruit acid for acne (Cochrane)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7193765/'],
  melasma: ['Topical and Systemic Therapies in Melasma: A Systematic Review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10718129/'],
  azelaic: ['The multiple uses of azelaic acid in dermatology', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10809820/'],
  arbutin: ['Arbutin as a Skin Depigmenting Agent with Antimelanogenic and Antioxidant Properties', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8301119/'],
  glutathione: ['Systematic Review of the Efficacy and Safety of Topical Glutathione in Dermatology', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12710870/'],
  ha: ['Effects of hyaluronic acid on skin at the cellular level: a systematic review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12452154/'],
  moisturizer: ['The Role of Moisturizers in Addressing Various Kinds of Dermatitis: A Review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5849435/'],
  barrier: ['Clinical Perspective: Moisturizers vs. Barrier Repair in the Management of Atopic Dermatitis', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6289688/'],
  panthenol: ['Effect of topically applied dexpanthenol on epidermal barrier function and stratum corneum hydration', 'https://pubmed.ncbi.nlm.nih.gov/10965426/'],
  urea: ['Urea in Dermatology: A Review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8611129/'],
  overview: ['Overview of popular cosmeceuticals in dermatology', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10988741/'],
  squalene: ['Biological and Pharmacological Activities of Squalene and Related Compounds', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6253993/'],
  centella: ['Centella asiatica in cosmetology', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3834700/'],
  madecassoside: ['Therapeutic properties and pharmacological activities of asiaticoside and madecassoside: A review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9983323/'],
  glucan: ['Exploring the Properties and Application Potential of β-Glucan in Skin Care', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12023766/'],
  ectoin: ['Topical Ectoine Application in Children and Adults: A Systematic Review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8850511/'],
  bisabolol: ['Health Benefits, Pharmacological Effects and Therapeutic Potential of α-Bisabolol', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9002489/'],
  licorice: ['Investigating the efficacy of dipotassium glycyrrhizin emollients in adult atopic dermatitis', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12302091/'],
  tea: ['Green Tea and Other Tea Polyphenols: Effects on Sebum Production and Acne Vulgaris', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5384166/'],
  aloe: ['Aloe vera: a systematic review of its clinical effectiveness', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1313538/'],
  teaTree: ['The efficacy of 5% topical tea tree oil gel in mild to moderate acne vulgaris', 'https://pubmed.ncbi.nlm.nih.gov/17314442/'],
  teaTreeReview: ['Tea Tree Oil: Properties and the Therapeutic Approach to Acne', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10295805/'],
  zinc: ['Zinc Therapy in Dermatology: A Review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4120804/'],
  sulfur: ['Sulfur and Its Derivatives in Dermatology: A Narrative Review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12355337/'],
  sunscreen: ['Skin Cancer Foundation: Is Homemade Sunscreen Safe?', 'https://www.skincancer.org/blog/is-homemade-sunscreen-safe/'],
  peptide: ['Peptides: Emerging Candidates for the Prevention and Treatment of Skin Senescence', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11762834/'],
  ghk: ['Regenerative and Protective Actions of the GHK-Cu Peptide in the Light of the New Gene Data', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6073405/'],
  adenosine: ['Evaluation of anti-wrinkle efficacy of adenosine-containing products using the FOITS technique', 'https://pubmed.ncbi.nlm.nih.gov/18489289/'],
  q10: ['The Role of Coenzyme Q10 in Skin Aging and Opportunities for Topical Intervention', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11324190/'],
  vitE: ['Vitamin E in dermatology', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4976416/'],
  ferulic: ['Ferulic acid stabilizes a solution of vitamins C and E and doubles its photoprotection of skin', 'https://pubmed.ncbi.nlm.nih.gov/16185284/'],
  bioactive: ['Bioactive Compounds for Skin Health: A Review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7827176/'],
  galactomyces: ['Daily Application of Galactomyces Ferment Filtrate-Containing Skin Products for 12 Months', 'https://pubmed.ncbi.nlm.nih.gov/36769815/'],
  snail: ['The Effects of Filtrate of the Secretion of the Cryptomphalus Aspersa on Photoaged Skin', 'https://pubmed.ncbi.nlm.nih.gov/23652894/'],
  oils: ['Anti-Inflammatory and Skin Barrier Repair Effects of Topical Application of Some Plant Oils', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5796020/'],
  oils2: ['A Comprehensive Review of Plant-Based Cosmetic Oils (Virgin Coconut, Olive, Argan, Jojoba)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11541506/'],
} as const satisfies Record<string, readonly [title: string, url: string]>

export type IngredientArticle = {
  /** Câu mở đầu, cũng là mô tả trên kết quả tìm kiếm */
  lead: string
  /** Tác dụng và mức bằng chứng */
  does: string
  /** Hợp với ai, ai nên cẩn thận */
  suits: string
  /** Lưu ý khi tự pha */
  making: string
  src: (keyof typeof ARTICLE_SOURCES)[]
}

const PREGNANT = 'Người đang mang thai, chuẩn bị mang thai hoặc cho con bú nên tránh retinoid, hỏi bác sĩ trước khi dùng.'
const SUN = 'Dùng kem chống nắng hằng ngày trong thời gian dùng và thêm một tuần sau khi ngừng.'

const ARTICLES: Record<string, IngredientArticle> = {
  ...BASE_ARTICLES,
  ...MORE_BASE_ARTICLES,
  ...MORE_ACTIVE_ARTICLES,
  ...EXTRA_BASE_ARTICLES,
  ...EXTRA_ACTIVE_ARTICLES,
  ...PLANT_BASE_ARTICLES,
  ...PLANT_ACTIVE_ARTICLES,
  ...RARE_BASE_ARTICLES,
  ...RARE_ACTIVE_ARTICLES,
  // Vitamin B3, vitamin C
  ing_niacinamide: {
    lead: 'Niacinamide là một dạng vitamin B3 tan trong nước, dùng để giảm dầu, làm đều màu da và củng cố hàng rào da. Đây là hoạt chất dễ bắt đầu nhất cho người mới tự pha.',
    does: 'Các nghiên cứu bôi ngoài da ở 2 đến 5% ghi nhận da tiết ít dầu hơn, vùng sạm nhỏ lại sau khoảng 4 tuần và nếp nhăn nông mờ bớt. Hiệu quả với nám đến chậm hơn hydroquinone nhưng ít tác dụng phụ hơn.',
    suits: 'Hợp với hầu hết loại da, nhất là da dầu, da mụn và da không đều màu. Phần lớn người dùng chịu tốt ở 5%, còn nồng độ cao hơn có thể gây đỏ hoặc châm chích ở da nhạy cảm.',
    making: 'Tan dễ trong nước ở nhiệt độ phòng. Tăng liều không làm tác dụng tăng tương ứng, nên bắt đầu ở mức thấp của khoảng thường dùng. Mua loại ít axit nicotinic vì tạp chất này gây đỏ bừng da.',
    src: ['niacinamide', 'pigment'],
  },
  ing_ascorbic_acid: {
    lead: 'Axit L-ascorbic là dạng vitamin C nguyên bản, chống oxy hoá mạnh và được nghiên cứu nhiều nhất, nhưng cũng khó giữ ổn định nhất.',
    does: 'Vitamin C giúp bảo vệ da trước gốc tự do do nắng, hỗ trợ tạo collagen và làm sáng vùng sạm. Tổng quan y văn cho rằng cần trên 8% mới có tác dụng rõ, và trên 20% không thêm lợi ích mà dễ kích ứng.',
    suits: 'Hợp với da xỉn màu, da có dấu hiệu lão hoá do nắng. Da nhạy cảm hoặc đang bong tróc nên chọn dẫn xuất như SAP hoặc ascorbyl glucoside.',
    making: 'Hoạt chất này cần môi trường khá axit nên phải đo pH từng mẻ. Dung dịch chuyển vàng đậm hoặc nâu là đã oxy hoá, nên bỏ. Để tủ lạnh và ghi ngày pha.',
    src: ['vitC', 'eye'],
  },
  ing_ethyl_ascorbic_acid: {
    lead: '3-O-Ethyl ascorbic acid là dẫn xuất vitamin C tan trong nước, bền hơn axit ascorbic nguyên bản và dễ pha hơn cho người mới.',
    does: 'Được dùng để làm sáng và chống oxy hoá. Bằng chứng trên người còn ít hơn nhiều so với axit L-ascorbic, nên không kỳ vọng hiệu quả ngang nhau ở cùng nồng độ.',
    suits: 'Hợp với người muốn dùng vitamin C nhưng da không chịu được dung dịch quá axit. Vẫn nên thử ở vùng da nhỏ trước vì có người dị ứng với chất này.',
    making: 'Tan trong nước, cho vào khi nền đã nguội. Dù bền hơn, vẫn nên dùng chai kín, tối màu và theo dõi đổi màu.',
    src: ['vitC'],
  },
  ing_sodium_ascorbyl_phosphate: {
    lead: 'Natri ascorbyl phosphat (SAP) là muối vitamin C tan trong nước, bền ở pH gần trung tính và dịu hơn axit ascorbic.',
    does: 'SAP cần được enzym trong da chuyển thành vitamin C mới có tác dụng, nên hiệu quả nhẹ hơn dạng nguyên bản. Chất này hay có trong sản phẩm cho da mụn nhờ tính chống oxy hoá.',
    suits: 'Hợp với da dầu, da mụn và da nhạy cảm muốn thử vitamin C.',
    making: 'Tan trong nước. Không cho chung với axit mạnh như AHA vì pH thấp làm SAP kém bền. SAP là muối nên có thể làm gel carbomer loãng ra.',
    src: ['vitC'],
  },
  ing_magnesium_ascorbyl_phosphate: {
    lead: 'Magie ascorbyl phosphat (MAP) là dẫn xuất vitamin C bền, dịu, thường dùng trong kem dưỡng sáng da.',
    does: 'Kem chứa 10% MAP, cao hơn nhiều so với liều thường dùng, từng cho thấy da sáng lên trong nghiên cứu nhỏ. Tuy vậy, có nghiên cứu khác không thấy MAP làm tăng lượng vitamin C trong da, nên bằng chứng chưa thống nhất.',
    suits: 'Hợp với da khô, da nhạy cảm không chịu được vitamin C dạng axit.',
    making: 'Tan chậm trong nước, nên rắc từ từ và khuấy đều. Tránh công thức quá axit. MAP là muối nên thử độ đặc trước nếu dùng chất tạo gel nhạy với muối.',
    src: ['vitC', 'vitCDeriv', 'pigment'],
  },
  ing_ascorbyl_glucoside: {
    lead: 'Ascorbyl glucoside là vitamin C gắn với đường glucose, rất bền trong nước và dịu da.',
    does: 'Enzym trên da tách dần phân tử này để giải phóng vitamin C, nên tác dụng làm sáng và chống oxy hoá diễn ra chậm và nhẹ. Nghiên cứu trên người khi dùng riêng chất này còn ít.',
    suits: 'Hợp với da nhạy cảm và người mới dùng vitamin C. Người cần hiệu quả nhanh có thể thấy chưa đủ.',
    making: 'Tan hoàn toàn trong nước, không cần đun nóng. Dung dịch có tính axit nên cần đo và chỉnh pH sau khi hoà tan.',
    src: ['vitC'],
  },
  ing_thd_ascorbate: {
    lead: 'Tetrahexyldecyl ascorbat là vitamin C tan trong dầu, dùng được trong serum dầu và kem mà không cần pha nước.',
    does: 'Nhờ tan trong dầu, chất này dễ hoà vào lớp lipid của da. Dữ liệu trên người chủ yếu đến từ sản phẩm phối nhiều hoạt chất, nên chưa rõ phần đóng góp riêng.',
    suits: 'Hợp với da khô, da nhạy cảm và người thích dầu dưỡng.',
    making: 'Cho vào pha dầu lúc nguội và kèm vitamin E để chậm oxy hoá. Bảo quản kín, tránh sáng và bỏ khi dầu đổi màu hoặc có mùi lạ.',
    src: ['vitC'],
  },
  // Retinoid
  ing_retinol: {
    lead: 'Retinol là vitamin A dùng trong mỹ phẩm chống lão hoá, có nhiều bằng chứng nhưng dễ gây khô và bong da khi mới dùng.',
    does: 'Da chuyển retinol thành axit retinoic, chất thúc đẩy tái tạo tế bào và tạo collagen. Trong một tổng quan, công thức 0,3% cho kết quả gần bằng 1% mà dễ chịu hơn, nên không cần vượt mức EU cho phép là 0,3%. Cần khoảng 12 tuần để thấy thay đổi.',
    suits: `Hợp với da có nếp nhăn, da sạm do nắng và da mụn. Bắt đầu 2 đến 3 tối mỗi tuần, dùng kem dưỡng đi kèm. ${PREGNANT}`,
    making: 'Tính liều theo lượng retinol thật có trong dung dịch pha sẵn, không theo khối lượng dung dịch. Thêm ở bước nguội, tránh sáng, dùng chai hút chân không.',
    src: ['retinoid', 'retinoidCosmetic'],
  },
  ing_retinal: {
    lead: 'Retinal (retinaldehyde) là vitamin A chỉ cách axit retinoic một bước chuyển hoá, nên tác dụng nhanh hơn retinol ở nồng độ thấp hơn.',
    does: 'Thử nghiệm 44 tuần với 125 người cho thấy retinal 0,05% cải thiện nếp nhăn gần như tretinoin 0,05% và ít kích ứng hơn. Tăng lên 0,1% không cho khác biệt rõ về nếp nhăn.',
    suits: `Hợp với người đã quen retinol và muốn hiệu quả rõ hơn. Da nhạy cảm nên bắt đầu thưa ngày. ${PREGNANT}`,
    making: 'Chất này có màu vàng nên sản phẩm cũng ngả vàng. Dùng nguyên liệu đã ổn định sẵn, pha mẻ nhỏ trong ánh sáng yếu và đựng chai kín.',
    src: ['retinoid', 'retinoidCosmetic'],
  },
  ing_hpr: {
    lead: 'HPR (hydroxypinacolone retinoate) là retinoid thế hệ mới, được chọn vì ít gây khô rát hơn retinol.',
    does: 'Nghiên cứu ban đầu cho thấy công thức có HPR cải thiện dấu hiệu lão hoá và ít tác dụng phụ. Phần lớn sản phẩm thử có thêm retinoid hoặc peptid khác, nên chưa thể nói HPR dùng riêng mạnh bằng retinol.',
    suits: `Hợp với người mới dùng retinoid hoặc da dễ bong tróc. ${PREGNANT}`,
    making: 'Kiểm tra nhãn là HPR nguyên chất hay dung dịch pha sẵn trước khi tính liều. Tan trong dầu, thêm ở bước nguội và tránh sáng.',
    src: ['retinoidCosmetic'],
  },
  ing_bakuchiol: {
    lead: 'Bakuchiol là chất chiết từ cây Psoralea corylifolia, thường được gọi là lựa chọn thay thế retinol cho da nhạy cảm.',
    does: 'Thử nghiệm 12 tuần trên 44 người so bakuchiol 0,5% dùng hai lần mỗi ngày với retinol 0,5% dùng một lần. Cả hai làm giảm nếp nhăn và vết sạm như nhau, nhóm retinol bong da và châm chích nhiều hơn. Mức retinol 0,5% này cao hơn giới hạn 0,3% của EU hiện nay.',
    suits: 'Hợp với người không chịu được retinol. Bakuchiol không phải vitamin A, nhưng dữ liệu cho phụ nữ mang thai còn thiếu, nên vẫn cần hỏi bác sĩ.',
    making: 'Tan trong dầu, là chất lỏng sánh màu vàng nhạt. Chọn loại có độ tinh khiết cao vì bột hạt thô có thể chứa psoralen gây bỏng nắng.',
    src: ['bakuchiol'],
  },
  // Axit tẩy da chết
  ing_salicylic_acid: {
    lead: 'Axit salicylic (BHA) tan trong dầu, len được vào lỗ chân lông nên hay dùng cho da dầu, mụn đầu đen và mụn ẩn.',
    does: 'Chất này làm bong lớp sừng và thông lỗ chân lông. Tổng quan Cochrane cho thấy hiệu quả với mụn có thể tương đương tretinoin, nhưng chất lượng bằng chứng còn thấp.',
    suits: 'Hợp với da dầu, da mụn. Da khô, da nhạy cảm nên dùng cách ngày. Người dị ứng aspirin và phụ nữ mang thai nên hỏi bác sĩ trước.',
    making: 'Gần như không tan trong nước, cần hoà trong propanediol, butylene glycol hoặc cồn trước. Dung dịch bị kết tinh khi để lạnh là chưa đủ dung môi.',
    src: ['acne', 'overview'],
  },
  ing_glycolic_acid: {
    lead: 'Axit glycolic là AHA có phân tử nhỏ nhất, thấm nhanh, tẩy da chết mạnh và cũng dễ kích ứng nhất trong nhóm.',
    does: 'Giúp da mịn, sáng và đều màu hơn nhờ làm bong lớp sừng. FDA ghi nhận sau 4 tuần dùng AHA, da nhạy với nắng hơn rõ rệt và trở lại bình thường khoảng một tuần sau khi ngừng.',
    suits: `Hợp với da thường, da dầu, da sần. Da nhạy cảm nên chọn axit lactic, mandelic hoặc PHA. ${SUN}`,
    making: 'Nguyên liệu thường là dung dịch 70%, nên tính lại theo axit nguyên chất. Đeo găng và kính khi cân. Bắt buộc đo pH thành phẩm, vì pH quá thấp gây bỏng da.',
    src: ['aha', 'ahaFda'],
  },
  ing_lactic_acid: {
    lead: 'Axit lactic là AHA dịu hơn axit glycolic, vừa tẩy da chết nhẹ vừa giúp da giữ nước.',
    does: 'Phân tử lớn hơn axit glycolic nên thấm chậm và ít châm chích hơn. Muối của axit này cũng có sẵn trong lớp giữ ẩm tự nhiên của da.',
    suits: `Hợp với da khô, da xỉn và người mới dùng AHA. ${SUN}`,
    making: 'Nguyên liệu hay bán ở dạng 80 đến 90%, cần tính lại theo axit nguyên chất. Lượng rất nhỏ thường dùng để chỉnh pH. Khi dùng để tẩy da chết phải đo pH thành phẩm.',
    src: ['aha', 'ahaFda'],
  },
  ing_mandelic_acid: {
    lead: 'Axit mandelic là AHA có phân tử lớn, thấm chậm nên dịu, thường được chọn cho da nhạy cảm và da dễ thâm.',
    does: 'Làm mịn bề mặt da, hỗ trợ da mụn và vết thâm. Thấm chậm giúp giảm kích ứng, đổi lại hiệu quả cũng đến chậm hơn axit glycolic.',
    suits: `Hợp với da nhạy cảm, da mụn, da ngăm dễ để lại thâm. ${SUN}`,
    making: 'Tan kém trong nước lạnh, nên hoà trong propanediol hoặc nước ấm. Nếu thấy tinh thể khi nguội, giảm nồng độ hoặc tăng dung môi.',
    src: ['aha', 'ahaFda'],
  },
  ing_gluconolactone: {
    lead: 'Gluconolactone là PHA, nhóm axit tẩy da chết dịu nhất, còn hút ẩm và dùng được cho nhiều da nhạy cảm.',
    does: 'Nghiên cứu so sánh cho thấy bộ sản phẩm PHA cải thiện da lão hoá gần bằng bộ AHA mà ít châm chích hơn. Chất này còn giữ ion kim loại, giúp công thức bền hơn.',
    suits: 'Hợp với da nhạy cảm, da khô và người không chịu được AHA. Vẫn nên dùng kem chống nắng ban ngày.',
    making: 'Trong nước, chất này chuyển dần thành axit gluconic nên pH tiếp tục giảm sau khi pha. Đo lại pH sau một ngày rồi mới chỉnh lần cuối.',
    src: ['pha'],
  },
  ing_lactobionic_acid: {
    lead: 'Axit lactobionic là PHA phân tử lớn, giữ ẩm tốt và tẩy da chết rất nhẹ.',
    does: 'Chất này tạo lớp màng giữ nước, chống oxy hoá và làm mịn da từ từ. Bằng chứng cho nhóm PHA là tốt về độ dịu, còn nghiên cứu riêng từng chất vẫn ít.',
    suits: 'Hợp với da khô, da nhạy cảm và da lão hoá.',
    making: 'Bột hút ẩm nhanh, đậy kín ngay sau khi cân. Dung dịch khá axit nên cần đo và chỉnh pH.',
    src: ['pha'],
  },
  // Sáng da, đều màu
  ing_azelaic_acid: {
    lead: 'Axit azelaic vừa hỗ trợ da mụn vừa làm mờ vết thâm, và là hoạt chất dịu hiếm hoi được nghiên cứu cho cả da đỏ.',
    does: 'Thuốc bôi 15 đến 20% có bằng chứng tốt với mụn, trứng cá đỏ và nám, với nám thì tương đương hydroquinone 4%. Mỹ phẩm tự pha dùng nồng độ thấp hơn nên hiệu quả nhẹ hơn.',
    suits: 'Hợp với da mụn, da dễ thâm. Có thể ngứa hoặc châm chích trong những tuần đầu. Trứng cá đỏ và nám cần bác sĩ khám.',
    making: 'Bột mịn, tan rất ít trong nước, dễ để lại cảm giác sạn. Dùng loại nghiền siêu mịn, làm ướt bằng propanediol trước khi trộn vào nền.',
    src: ['acne', 'melasma', 'azelaic'],
  },
  ing_potassium_azeloyl_diglycinate: {
    lead: 'Kali azeloyl diglycinat là dẫn xuất tan trong nước của axit azelaic, dễ pha hơn nhiều và không để lại cảm giác sạn.',
    does: 'Dùng để giảm dầu và làm đều màu da. Không thể lấy kết quả của thuốc axit azelaic 15 đến 20% để suy ra cho chất này, vì nghiên cứu riêng còn ít.',
    suits: 'Hợp với da dầu, da mụn nhẹ, da nhạy cảm không chịu được axit azelaic.',
    making: 'Thường bán dạng dung dịch khoảng 30%, nên đọc nhãn để tính đúng liều. Cho vào pha nước, tránh công thức quá axit vì dễ kết tủa.',
    src: ['azelaic'],
  },
  ing_tranexamic_acid: {
    lead: 'Axit tranexamic là hoạt chất hỗ trợ làm mờ nám và vết thâm, tan tốt trong nước và khá dịu.',
    does: 'Các thử nghiệm dạng bôi 5% cho kết quả với nám ngang hydroquinone, có thử nghiệm còn tốt hơn. Mỹ phẩm thường chỉ dùng 2 đến 3%, mức này có ít dữ liệu hơn. Nám dễ quay lại nếu không chống nắng.',
    suits: 'Hợp với da có nám, thâm sau mụn. Người từng bị huyết khối hoặc đang dùng thuốc đông máu nên hỏi bác sĩ trước.',
    making: 'Tan hoàn toàn trong nước, bền và hợp với nhiều nền. Mua loại dùng cho mỹ phẩm, không lấy thuốc uống hay thuốc tiêm để pha.',
    src: ['melasma'],
  },
  ing_alpha_arbutin: {
    lead: 'Alpha-arbutin làm chậm quá trình tạo sắc tố, dùng để làm mờ vết thâm và làm đều màu da.',
    does: 'Chất này ức chế tyrosinase, enzym tạo melanin. Kết quả phòng thí nghiệm so alpha với beta-arbutin chưa thống nhất, và chưa có thử nghiệm trên người so trực tiếp hai dạng.',
    suits: 'Hợp với da có thâm mụn, đốm nâu. Dùng quá liều có thể khiến da sạm ngược, nên không vượt giới hạn trên trang này. Luôn đi cùng chống nắng.',
    making: 'Tan trong nước, thêm khi nền dưới 40 °C. Tránh axit mạnh và nhiệt vì arbutin có thể tách ra hydroquinone. Bỏ sản phẩm khi chuyển nâu.',
    src: ['arbutin', 'pigment'],
  },
  ing_arbutin: {
    lead: 'Beta-arbutin là dạng arbutin có sẵn trong lá dâu gấu và quả lê, giá rẻ hơn alpha-arbutin và cũng dùng để làm sáng da.',
    does: 'Một số thử nghiệm nhỏ cho thấy vùng sạm nhạt bớt, nhưng tổng quan về nám chỉ xếp bằng chứng ở mức thấp. Một số nghiên cứu ghi nhận arbutin yếu hơn axit kojic.',
    suits: 'Hợp với da không đều màu. Bắt đầu ở liều thấp vì liều cao có thể gây sạm ngược.',
    making: 'Tan trong nước. Arbutin có thể sinh ra hydroquinone khi bảo quản lâu hoặc gặp tia UV, nên pha mẻ nhỏ, tránh nóng, tránh sáng và tránh pH thấp.',
    src: ['arbutin', 'melasma'],
  },
  ing_kojic_acid: {
    lead: 'Axit kojic là chất làm sáng thu được khi lên men nấm, hiệu quả khá rõ nhưng dễ kích ứng và dễ đổi màu.',
    does: 'Chất này ức chế enzym tạo sắc tố. Nghiên cứu về nám thường dùng 1 đến 2% và hay phối thêm hoạt chất khác, còn loại 0,75% yếu hơn hydroquinone 4%. EU chỉ cho phép tối đa 1%, nên không pha theo mức 2%.',
    suits: 'Hợp với đốm nâu và nám ở da khoẻ. Da nhạy cảm nên tránh hoặc thử trước 24 đến 48 giờ ở mặt trong cánh tay.',
    making: 'Tan trong nước ấm. Sản phẩm dễ ngả vàng nâu khi gặp sáng, không khí và ion sắt, nên thêm chất tạo phức và dùng chai tối màu.',
    src: ['melasma', 'pigment'],
  },
  ing_glutathione: {
    lead: 'Glutathione là chất chống oxy hoá tự nhiên của cơ thể, được dùng trong mỹ phẩm làm sáng da.',
    does: 'Một thử nghiệm 10 tuần với lotion chứa 2% dạng oxy hoá cho thấy da sáng hơn và ít mất nước hơn so với giả dược. Tổng quan gần đây kết luận hướng này có triển vọng nhưng chưa được chứng minh chắc chắn.',
    suits: 'Hợp với da xỉn màu. Bài này chỉ nói về sản phẩm bôi, không áp dụng cho tiêm hay truyền glutathione làm trắng da.',
    making: 'Tan trong nước, có mùi lưu huỳnh nhẹ và dễ oxy hoá. Thêm ở bước nguội, pha mẻ nhỏ và đựng kín.',
    src: ['glutathione'],
  },
  // Cấp ẩm, phục hồi
  ing_sodium_hyaluronate: {
    lead: 'Natri hyaluronat là muối của axit hyaluronic (HA), chất giữ nước giúp da căng và mềm ngay sau khi bôi.',
    does: 'HA phân tử lớn nằm trên bề mặt, tạo màng giữ ẩm. HA phân tử nhỏ vào sâu hơn một chút nhưng nghiên cứu tế bào cho thấy có thể gây viêm. HA bôi ngoài khó vượt qua lớp sừng, nên không thay được chất làm đầy.',
    suits: 'Hợp với mọi loại da. Khi trời khô, nên thoa thêm kem khoá ẩm vì HA dùng một mình có thể làm da căng rít.',
    making: 'Bột vón cục khi gặp nước. Rắc mỏng hoặc trộn ướt với glycerin rồi để nở vài giờ. Liều nhỏ đã đủ, cho nhiều sẽ dính và vón khi thoa.',
    src: ['ha', 'overview'],
  },
  ing_polyglutamic_acid: {
    lead: 'Axit polyglutamic (PGA) là chất giữ ẩm từ quá trình lên men đậu nành, tạo màng mềm và mượt trên da.',
    does: 'Phân tử lớn nên PGA chủ yếu nằm trên bề mặt, giữ nước và giảm bốc hơi. Trên tế bào và mô hình da, PGA làm tăng protein của hàng rào da, nhưng nghiên cứu so sánh với HA trên người còn ít.',
    suits: 'Hợp với da khô, da thiếu nước. Người dị ứng đậu nành nên hỏi nhà cung cấp về nguồn lên men.',
    making: 'Rắc từ từ vào nước hoặc làm ướt trước với glycerin. Dùng ít để tránh cảm giác dính, phối được với HA.',
    src: ['pgaBarrier'],
  },
  ing_glycerin: {
    lead: 'Glycerin là chất hút ẩm rẻ, bền và hiệu quả, có mặt trong phần lớn sản phẩm dưỡng da.',
    does: 'Glycerin kéo nước vào lớp sừng và giữ lại ở đó, giúp da bớt khô và hỗ trợ hàng rào da. Đây là một trong những chất giữ ẩm được dùng và nghiên cứu nhiều nhất.',
    suits: 'Hợp với mọi loại da, kể cả da nhạy cảm và da trẻ em.',
    making: 'Tan trong nước ở mọi tỷ lệ. Dùng nhiều sẽ dính, có thể thay một phần bằng propanediol. Rất tiện để làm ướt trước các loại gôm và bột HA.',
    src: ['moisturizer'],
  },
  ing_panthenol: {
    lead: 'Panthenol (tiền vitamin B5) vừa giữ ẩm vừa làm dịu, hay dùng cho da khô rát và tóc khô xơ.',
    does: 'Trong da, panthenol chuyển thành axit pantothenic. Nghiên cứu trên người cho thấy chất này giúp lớp sừng giữ nước tốt hơn và giảm mất nước qua da.',
    suits: 'Hợp với hầu hết loại da, nhất là da khô, da đang dùng retinoid hoặc axit. Dị ứng hiếm gặp.',
    making: 'Dạng D-panthenol lỏng rất đặc, làm ấm nhẹ hoặc pha loãng với nước để dễ cân. Thêm khi nguội. Liều cao có thể gây dính.',
    src: ['panthenol', 'overview'],
  },
  ing_urea: {
    lead: 'Urê là chất giữ ẩm có sẵn trong da, dùng cho da rất khô, gót chân nứt và vùng da sần.',
    does: 'Tác dụng thay đổi theo nồng độ: từ 2 đến 10% chủ yếu giữ ẩm và hỗ trợ hàng rào da, trên 10% bắt đầu làm mềm và bong lớp sừng dày.',
    suits: 'Hợp với da khô, da chân tay sần. Có thể xót ở vùng da nứt, trầy xước hoặc vừa cạo lông.',
    making: 'Tan trong nước và làm nước lạnh đi khi hoà. Mùi khai nhẹ là dấu hiệu urê đang phân huỷ. Dùng hệ đệm để giữ pH ổn định.',
    src: ['urea'],
  },
  ing_allantoin: {
    lead: 'Allantoin là chất làm dịu và làm mềm da, thường có trong kem cho da nhạy cảm và da khô.',
    does: 'Giúp lớp sừng mềm và da bớt rát. Tổng quan đánh giá allantoin an toàn cho da nhạy cảm. Bằng chứng về hiệu quả khi dùng riêng còn khiêm tốn.',
    suits: 'Hợp với mọi loại da, kể cả da nhạy cảm.',
    making: 'Chỉ tan khoảng 0,5% trong nước ở nhiệt độ phòng. Cho nhiều hơn sẽ nổi tinh thể như cát. Hoà trong nước ấm rồi để nguội và kiểm tra lại.',
    src: ['overview'],
  },
  ing_ceramide_np: {
    lead: 'Ceramide NP là chất béo giống loại có sẵn trong lớp sừng, giúp vá lại hàng rào da bị khô và yếu.',
    does: 'Ceramide, cholesterol và axit béo cùng tạo nên lớp “vữa” giữa các tế bào sừng. Kem bổ sung các lipid này được dùng để hỗ trợ da khô và da viêm cơ địa.',
    suits: 'Hợp với da khô, da nhạy cảm, da đang dùng retinoid hoặc axit. Viêm da cơ địa vẫn cần bác sĩ điều trị.',
    making: 'Bột nguyên chất rất khó tan và dễ kết tinh lại. Người mới nên dùng hỗn hợp ceramide pha sẵn, dễ cho vào công thức hơn.',
    src: ['barrier', 'moisturizer'],
  },
  ing_cholesterol: {
    lead: 'Cholesterol là một trong ba lipid chính của hàng rào da, dùng trong kem phục hồi cho da khô và da lớn tuổi.',
    does: 'Khi đi cùng ceramide và axit béo, cholesterol giúp hàng rào da phục hồi. Dùng riêng một loại lipid không cho kết quả tốt bằng phối cân đối cả ba.',
    suits: 'Hợp với da khô, da mỏng yếu. Cholesterol bôi ngoài da không liên quan đến mỡ máu.',
    making: 'Tan trong pha dầu nóng, giúp nhũ tương nước trong dầu bền hơn. Nguồn có thể từ mỡ lông cừu hoặc thực vật, nên hỏi rõ nếu làm sản phẩm thuần chay.',
    src: ['barrier'],
  },
  ing_squalane: {
    lead: 'Squalane là dầu dưỡng nhẹ, không mùi và rất bền, tạo cảm giác mượt mà không nhờn rít.',
    does: 'Squalane là dạng no của squalene, chất chiếm khoảng 13% bã nhờn của người. Dạng no khó bị ôi hơn nhiều. Tác dụng chính là làm mềm da và giảm mất nước.',
    suits: 'Hợp với hầu hết loại da, kể cả da dầu và da nhạy cảm.',
    making: 'Cho vào pha dầu hoặc thêm lúc nguội, chịu nhiệt tốt. Phân biệt với squalene, chất dễ oxy hoá. Nguồn phổ biến là ô liu hoặc mía.',
    src: ['squalene'],
  },
  ing_beta_glucan: {
    lead: 'Beta-glucan là chất đường đa phân tử từ yến mạch, nấm hoặc men, dùng để giữ ẩm và làm dịu da.',
    does: 'Tạo màng mềm giữ nước trên da. Nghiên cứu cho thấy khả năng làm dịu và hỗ trợ hàng rào da, nhưng kết quả thay đổi theo nguồn và kích thước phân tử.',
    suits: 'Hợp với da nhạy cảm, da khô, da vừa tẩy tế bào chết.',
    making: 'Hay bán dạng dung dịch khoảng 1%, nên tính lượng beta-glucan thật khi so với liều trên trang. Dung dịch dễ nhiễm khuẩn, phải có chất bảo quản.',
    src: ['glucan'],
  },
  ing_ectoin: {
    lead: 'Ectoin là phân tử do vi khuẩn sống ở nơi rất mặn tạo ra để tự bảo vệ, dùng làm dịu và giữ nước cho da.',
    does: 'Tổng quan các thử nghiệm với kem 5,5 đến 7% cho thấy triệu chứng viêm da cơ địa giảm nhẹ, tác dụng phụ ít. Tổng quan này do hãng sản xuất ectoin tài trợ, và mỹ phẩm thường dùng liều thấp hơn.',
    suits: 'Hợp với da nhạy cảm, da khô và da chịu nhiều nắng gió, khói bụi.',
    making: 'Tan rất dễ trong nước, bền với nhiệt và pH nên hợp cho người mới. Giá cao, vì vậy bắt đầu ở liều thấp.',
    src: ['ectoin'],
  },
  // Làm dịu, chiết xuất
  ing_centella: {
    lead: 'Chiết xuất rau má (Centella asiatica) là nguyên liệu làm dịu quen thuộc, hay dùng cho da mụn và da dễ đỏ.',
    does: 'Rau má chứa asiaticoside, madecassoside và các axit tương ứng, được nghiên cứu về lành vết thương và tạo collagen. Mỹ phẩm ít hoạt chất hơn chế phẩm y tế nên tác dụng nhẹ hơn.',
    suits: 'Hợp với da nhạy cảm, da mụn, da đang phục hồi. Một số ít người dị ứng với rau má, nên thử trước ở vùng da nhỏ.',
    making: 'Chất lượng chênh nhau nhiều giữa các nhà cung cấp, nên hỏi hàm lượng hoạt chất. Nước rau má tự xay mau hỏng, không dùng thay chiết xuất mỹ phẩm.',
    src: ['centella', 'madecassoside'],
  },
  ing_madecassoside: {
    lead: 'Madecassoside là hoạt chất tinh khiết tách từ rau má, dùng để làm dịu và hỗ trợ phục hồi da.',
    does: 'Nghiên cứu tế bào và động vật cho thấy tác dụng giảm viêm và hỗ trợ tạo collagen. Thử nghiệm trên người với riêng madecassoside còn ít.',
    suits: 'Hợp với da nhạy cảm, da dễ đỏ, da đang dùng hoạt chất mạnh.',
    making: 'Hoà trước trong glycol hoặc nước ấm rồi thêm vào nền. Liều hiệu quả nhỏ nên cần cân chính xác 0,01 g. Dễ kiểm soát hơn chiết xuất toàn phần vì biết rõ hàm lượng.',
    src: ['madecassoside', 'centella'],
  },
  ing_bisabolol: {
    lead: 'Bisabolol là chất làm dịu có trong hoa cúc Đức (chamomile), thường thêm lượng nhỏ vào kem cho da nhạy cảm.',
    does: 'Thí nghiệm trên tế bào và động vật cho thấy bisabolol giảm các tín hiệu gây viêm. Bằng chứng trên người khi dùng riêng còn hạn chế.',
    suits: 'Hợp với da nhạy cảm, da sau cạo râu. Người dị ứng họ Cúc nên thử trước.',
    making: 'Là dầu lỏng, cho vào pha dầu hoặc thêm lúc nguội. Với sản phẩm toàn nước cần chất hoà tan. Chất này có thể giúp hoạt chất khác thấm nhanh hơn.',
    src: ['bisabolol'],
  },
  ing_dipotassium_glycyrrhizate: {
    lead: 'Dikali glycyrrhizat là muối tan trong nước của hoạt chất cam thảo, dùng để làm dịu da đỏ và da dễ kích ứng.',
    does: 'Có tác dụng giảm viêm nhẹ và đã được thử trong kem dưỡng cho người viêm da cơ địa. Đây không phải glabridin, chất làm sáng khác trong cam thảo.',
    suits: 'Hợp với da nhạy cảm, da mụn viêm nhẹ, da đầu ngứa.',
    making: 'Tan trong nước, tạo bọt nhẹ khi lắc. Tránh công thức axit mạnh vì dễ kết tủa.',
    src: ['licorice'],
  },
  ing_green_tea: {
    lead: 'Chiết xuất trà xanh giàu polyphenol chống oxy hoá, hay dùng cho da dầu và da mụn.',
    does: 'Tổng quan y văn ghi nhận polyphenol trà xanh bôi ngoài da có thể giảm tiết dầu và số mụn. Nghiên cứu còn nhỏ và dùng nhiều loại chiết xuất khác nhau.',
    suits: 'Hợp với da dầu, da mụn, da thành thị nhiều khói bụi.',
    making: 'Màu ngả nâu theo thời gian do polyphenol oxy hoá. Dùng chất tạo phức, chai tối màu. Trà pha uống không thay được chiết xuất vì mau hỏng và không rõ hàm lượng.',
    src: ['tea'],
  },
  ing_aloe: {
    lead: 'Nha đam cấp nước, làm mát và làm dịu, thường dùng thay một phần nước trong gel và toner.',
    does: 'Nha đam làm lớp sừng ngậm nước tốt hơn trong thời gian ngắn. Tổng quan y văn cho thấy có triển vọng với một số bệnh da, nhưng bằng chứng về lành vết thương chưa thống nhất.',
    suits: 'Hợp với hầu hết loại da, nhất là da khô nóng sau khi đi nắng. Một số người dị ứng, thường do phần nhựa vàng aloin.',
    making: 'Không dùng lá tươi cho sản phẩm để lâu vì rất nhanh nhiễm khuẩn. Bột nha đam 200:1 pha 0,5% trong nước sẽ cho dịch tương đương nước ép.',
    src: ['aloe'],
  },
  ing_galactomyces: {
    lead: 'Dịch lên men galactomyces là nước men chứa axit amin, vitamin và khoáng, dùng làm nền cho nước thần và serum.',
    does: 'Một nghiên cứu theo dõi 12 tháng ghi nhận da bớt nhăn và bớt đốm nâu khi dùng bộ sản phẩm có dịch men này. Kết quả đến từ cả bộ sản phẩm nên chưa tách được tác dụng riêng của dịch men.',
    suits: 'Hợp với da xỉn, da dầu, da sần. Người bị viêm nang lông do nấm men hoặc dị ứng nấm men nên thận trọng.',
    making: 'Có thể thay phần lớn nước trong công thức. Dịch men giàu dinh dưỡng cho vi khuẩn, nên bắt buộc có chất bảo quản và kiểm tra pH.',
    src: ['galactomyces'],
  },
  ing_snail_secretion: {
    lead: 'Dịch nhầy ốc sên chứa glycoprotein, allantoin và axit glycolic tự nhiên, dùng để giữ ẩm và làm mịn da.',
    does: 'Vài thử nghiệm nhỏ trên da lão hoá do nắng cho thấy nếp nhăn quanh mắt và độ sần cải thiện. Số người tham gia ít nên chưa đủ để kết luận chắc chắn.',
    suits: 'Hợp với da khô, da có sẹo thâm mụn. Người dị ứng ốc, hải sản có vỏ hoặc mạt bụi nhà nên thận trọng.',
    making: 'Chỉ mua dịch lọc đã xử lý dùng cho mỹ phẩm, không tự lấy từ ốc sống vì nguy cơ nhiễm khuẩn. Thêm lúc nguội và luôn có chất bảo quản.',
    src: ['snail'],
  },
  // Da dầu, mụn
  ing_tea_tree_oil: {
    lead: 'Tinh dầu tràm trà có tính kháng khuẩn, hay dùng cho da mụn, nhưng cũng là tinh dầu dễ gây dị ứng nếu để cũ.',
    does: 'Gel 5% giảm mụn tốt hơn giả dược trong thử nghiệm trên người bị mụn nhẹ đến vừa. Mức 5% dễ kích ứng hơn liều tự pha thường dùng là 0,5 đến 1%. Tổng quan mới hơn cho rằng các nghiên cứu quá khác nhau để kết luận chắc chắn.',
    suits: 'Hợp với da dầu mụn khoẻ. Da nhạy cảm, trẻ nhỏ và phụ nữ mang thai nên tránh. Không bôi tinh dầu nguyên chất lên da.',
    making: 'Không tan trong nước, cần chất hoà tan hoặc pha dầu. Ghi ngày mở nắp, bỏ chai cũ vì tinh dầu oxy hoá là nguyên nhân gây dị ứng chính.',
    src: ['teaTree', 'teaTreeReview'],
  },
  ing_zinc_pca: {
    lead: 'Kẽm PCA kết hợp kẽm với PCA, chất giữ ẩm tự nhiên của da, dùng để kiểm soát dầu mà không làm khô căng.',
    does: 'Kẽm có tính kháng khuẩn, làm dịu và có thể giảm tiết bã nhờn. Bằng chứng cho kẽm bôi ngoài với mụn chưa thống nhất, và nghiên cứu riêng về kẽm PCA còn ít.',
    suits: 'Hợp với da dầu, da mụn, da đầu nhờn. Hay phối với niacinamide.',
    making: 'Tan trong nước. Kẽm có thể kết tủa với phosphat và làm loãng gel carbomer, nên nền xanthan hoặc HEC dễ pha hơn.',
    src: ['zinc'],
  },
  ing_sulfur: {
    lead: 'Lưu huỳnh là hoạt chất lâu đời cho da mụn, da dầu và gàu, dùng tốt nhất trong mặt nạ và xà phòng rửa trôi.',
    does: 'Làm khô nhân mụn, bong sừng nhẹ, kháng khuẩn và kháng nấm. Bằng chứng với mụn còn hạn chế dù chất này được dùng từ rất lâu.',
    suits: 'Hợp với da dầu mụn. Da khô, da nhạy cảm dễ bong tróc. Tác dụng phụ hay gặp là mùi khó chịu và khô da.',
    making: 'Không tan trong nước lẫn dầu, cần loại bột siêu mịn và nền đủ đặc để không lắng. Đeo khẩu trang khi cân. Lưu huỳnh làm xỉn trang sức bạc.',
    src: ['sulfur'],
  },
  // Lọc UV
  ing_zinc_oxide: {
    lead: 'Kẽm oxit là bột trắng làm dịu và che chắn da, dùng trong kem chống hăm và là một chất lọc tia UV.',
    does: 'Tạo lớp bảo vệ, hút ẩm nhẹ và làm dịu vùng da cọ xát. Kẽm oxit lọc cả UVA lẫn UVB, nhưng chỉ khi bột được phân tán đều bằng thiết bị công nghiệp.',
    suits: 'Hợp với da nhạy cảm, da hăm. Có thể làm khô da và để lại vệt trắng.',
    making: 'Không tự làm kem chống nắng. Sản phẩm pha tại nhà không đo được SPF và bột vón sẽ tạo khe hở cho tia UV. Khi làm kem dịu da, nghiền bột với dầu trước và đeo khẩu trang.',
    src: ['zinc', 'sunscreen'],
  },
  ing_titanium_dioxide: {
    lead: 'Titan dioxit là bột trắng dùng tạo màu, tăng độ che phủ trong phấn, kem nền và là một chất lọc tia UV.',
    does: 'Phản chiếu ánh sáng nên làm da sáng tức thì. Khả năng chống nắng phụ thuộc vào kích thước hạt, lớp phủ và độ phân tán, những điều không kiểm soát được tại nhà.',
    suits: 'Hợp với hầu hết loại da vì ít gây kích ứng.',
    making: 'Không tự làm kem chống nắng. Sản phẩm pha tại nhà không có chỉ số SPF đáng tin. Khi làm màu, nghiền mịn với dầu trước và đeo khẩu trang để không hít bụi.',
    src: ['sunscreen'],
  },
  // Peptid, chống lão hoá, chống oxy hoá
  ing_acetyl_hexapeptide_8: {
    lead: 'Acetyl hexapeptid-8 (Argireline) là peptid dùng cho nếp nhăn biểu cảm ở trán và khoé mắt.',
    does: 'Trong phòng thí nghiệm, peptid này cản bớt tín hiệu làm cơ co. Vì khó thấm qua da nên hiệu quả thực tế nhẹ hơn nhiều so với tiêm botulinum, và các thử nghiệm còn nhỏ.',
    suits: 'Hợp với người có nếp nhăn nông và muốn sản phẩm dịu.',
    making: 'Tan trong nước, thêm lúc nguội. Nhãn hay ghi phần trăm dung dịch, khác với phần trăm peptid thật, nên đọc kỹ trước khi tính liều.',
    src: ['peptide', 'overview'],
  },
  ing_copper_tripeptide_1: {
    lead: 'GHK-Cu là peptid gắn đồng có màu xanh lam, dùng trong sản phẩm phục hồi và chống lão hoá.',
    does: 'Nghiên cứu tế bào cho thấy GHK-Cu kích thích tạo collagen và hỗ trợ lành vết thương. Thử nghiệm trên người còn nhỏ, và khả năng thấm qua da vẫn là điểm yếu.',
    suits: 'Hợp với da lão hoá, da cần phục hồi.',
    making: 'Không cho chung công thức với vitamin C dạng axit, AHA hay EDTA vì chúng làm mất đồng khỏi peptid. Dung dịch đổi từ xanh lam sang xanh lục hoặc nâu là đã hỏng.',
    src: ['ghk', 'peptide'],
  },
  ing_adenosine: {
    lead: 'Adenosine là phân tử có sẵn trong tế bào, dùng ở liều rất nhỏ để làm mờ nếp nhăn và làm dịu da.',
    does: 'Thử nghiệm với kem và miếng dán chứa adenosine cho thấy nếp nhăn quanh mắt và trán giảm nhẹ. Quy mô nghiên cứu còn nhỏ.',
    suits: 'Hợp với da lão hoá nhạy cảm, không chịu được retinol.',
    making: 'Tan ít trong nước lạnh, hoà trong nước ấm rồi để nguội. Liều nhỏ nên cần cân 0,01 g, hoặc pha dung dịch mẹ loãng để chia.',
    src: ['adenosine'],
  },
  ing_coenzyme_q10: {
    lead: 'Coenzyme Q10 là chất chống oxy hoá tan trong dầu, có màu vàng cam và tự nhiên giảm dần theo tuổi.',
    does: 'Bôi ngoài da giúp tăng lượng Q10 trong lớp ngoài và giảm tác hại của gốc tự do. Bằng chứng làm mờ nếp nhăn trên người còn hạn chế.',
    suits: 'Hợp với da lão hoá, da khô, da nhiều nắng.',
    making: 'Hoà vào dầu ấm khoảng 50 °C, nguội quá có thể kết tinh lại. Sản phẩm có màu vàng và dễ dây ra vải. Tránh sáng.',
    src: ['q10', 'overview'],
  },
  ing_caffeine: {
    lead: 'Caffeine dùng trong kem mắt và gel cơ thể, giúp giảm sưng nhẹ và làm da trông săn hơn tạm thời.',
    does: 'Một nghiên cứu trên 11 người dùng miếng đắp 3% trong một tháng ghi nhận quầng mắt nhạt bớt. Với da sần vỏ cam, sản phẩm thử thường phối nhiều chất và hiệu quả không lâu dài.',
    suits: 'Hợp với vùng mắt sưng, quầng thâm do mạch máu. Bọng mỡ và quầng thâm do hõm mắt không đổi khi bôi caffeine.',
    making: 'Dung dịch trên khoảng 2% có thể nổi tinh thể hình kim khi để lạnh. Thử một mẫu nhỏ trong tủ lạnh qua đêm trước khi pha cả mẻ.',
    src: ['eye'],
  },
  ing_tocopherol: {
    lead: 'Vitamin E (tocopherol) vừa chống oxy hoá cho da vừa giúp dầu trong công thức chậm ôi.',
    does: 'Hiệu quả nhất khi đi cùng vitamin C và axit ferulic. Tổng quan cho thấy vitamin E bôi ngoài không làm mờ sẹo như nhiều người nghĩ.',
    suits: 'Hợp với da khô, da thường. Đôi khi gây viêm da tiếp xúc, nên thử trước nếu da nhạy cảm.',
    making: 'Rất đặc, cân trực tiếp vào pha dầu. Thêm quá nhiều sẽ dính và có thể khiến dầu oxy hoá nhanh hơn. Sản phẩm có nước vẫn cần chất bảo quản riêng.',
    src: ['vitE', 'ferulic'],
  },
  ing_ferulic_acid: {
    lead: 'Axit ferulic là chất chống oxy hoá thực vật, nổi tiếng vì giúp serum vitamin C và E bền hơn.',
    does: 'Thêm axit ferulic vào dung dịch 15% vitamin C và 1% vitamin E giúp công thức ổn định hơn và tăng khả năng bảo vệ trước tia UV từ khoảng 4 lên 8 lần. Kết quả này không thay cho kem chống nắng.',
    suits: 'Hợp với da xỉn, da lão hoá do nắng. Dung dịch khá axit nên da nhạy cảm có thể châm chích.',
    making: 'Tan kém trong nước, hoà trước trong cồn hoặc propanediol. Nếu thấy cặn khi thêm nước, giảm liều hoặc tăng dung môi.',
    src: ['ferulic', 'vitE'],
  },
  ing_resveratrol: {
    lead: 'Resveratrol là chất chống oxy hoá có trong vỏ nho và củ cốt khí, dùng trong sản phẩm chống lão hoá buổi tối.',
    does: 'Thí nghiệm tế bào cho thấy tác dụng chống oxy hoá, giảm viêm và ức chế tạo sắc tố. Thử nghiệm trên người với riêng resveratrol còn ít.',
    suits: 'Hợp với da xỉn màu, da lão hoá.',
    making: 'Tan rất kém trong nước, hoà trong propanediol hoặc cồn trước. Ánh sáng làm resveratrol mất tác dụng và đổi màu nâu, nên dùng chai tối màu.',
    src: ['bioactive'],
  },
  // Dầu và bơ
  ing_shea: {
    lead: 'Bơ hạt mỡ là chất béo đặc ở nhiệt độ phòng, làm mềm da khô và tạo độ dày cho kem dưỡng thể, son dưỡng.',
    does: 'Thành phần chính là axit oleic và stearic, thêm phần không xà phòng hoá có tính làm dịu. Tổng quan về dầu thực vật đánh giá khả năng hỗ trợ hàng rào da ở mức có thể.',
    suits: 'Hợp với da khô, khuỷu tay, gót chân. Da dầu mụn có thể thấy nặng mặt.',
    making: 'Đun vừa đủ chảy rồi làm nguội nhanh, để nguội chậm dễ bị lợn cợn. Loại thô có mùi hạt, loại tinh chế gần như không mùi.',
    src: ['oils'],
  },
  ing_jojoba: {
    lead: 'Jojoba thực chất là sáp lỏng, gần với bã nhờn của da nên thoa nhẹ và ít gây bít tắc.',
    does: 'Nhiều este sáp giúp làm mềm da và hỗ trợ hàng rào da bị yếu. Tổng quan xếp jojoba vào nhóm không gây mụn, nhưng dữ liệu cho xếp hạng này còn ít.',
    suits: 'Hợp với hầu hết loại da, kể cả da dầu, và dùng được cho tóc, râu.',
    making: 'Rất bền, lâu ôi nên hợp làm dầu nền cho serum. Đông lại khi để tủ lạnh và chảy ra bình thường ở nhiệt độ phòng.',
    src: ['oils', 'oils2'],
  },
  ing_argan: {
    lead: 'Dầu argan ép từ nhân cây argan ở Maroc, giàu vitamin E, dùng dưỡng da khô và làm mượt tóc.',
    does: 'Khoảng 80% là axit béo không no, chủ yếu oleic và linoleic. Nghiên cứu ghi nhận da giữ nước và đàn hồi tốt hơn khi dùng đều.',
    suits: 'Hợp với da khô, da lớn tuổi, tóc xơ. Người dị ứng các loại hạt nên thử trước.',
    making: 'Thêm lúc nguội để giữ mùi và chất chống oxy hoá. Giá cao nên hay bị pha, chọn nơi bán có phiếu phân tích.',
    src: ['oils', 'oils2'],
  },
  ing_coconut: {
    lead: 'Dầu dừa giàu axit lauric, khoá ẩm tốt cho cơ thể và tóc, nhưng dễ gây bít tắc trên da mặt.',
    does: 'Dầu dừa nguyên chất giúp giảm mất nước qua da ở trẻ bị viêm da cơ địa. Với tóc, dầu thấm vào sợi và giảm mất protein khi gội.',
    suits: 'Hợp với da khô ở cơ thể và tóc hư tổn. Da mặt dầu, da dễ nổi mụn nên tránh vì dầu này được xếp nhóm gây bít tắc cao.',
    making: 'Đông dưới khoảng 24 °C nên độ đặc của sản phẩm đổi theo mùa. Trong xà phòng, dầu dừa cho nhiều bọt nhưng tỷ lệ cao dễ làm khô da.',
    src: ['oils', 'oils2'],
  },
}

export const ARTICLE_IDS = Object.keys(ARTICLES)

export function ingredientArticle(id: string): IngredientArticle | null {
  return Object.hasOwn(ARTICLES, id) ? ARTICLES[id] : null
}

/**
 * Nguyên liệu được gửi trong sitemap: có bài viết riêng, hoặc có giới hạn pháp lý theo khu vực (`limited`).
 * Trang chỉ có tên và vài thông số thì Google đọc xong thường chưa đưa vào kết quả, lại chiếm lượt đọc của
 * trang khác. Viết thêm bài hay thêm giới hạn cho nguyên liệu nào thì trang đó tự vào sitemap.
 */
export const inSitemap = (id: string, limited: ReadonlySet<string>) => ingredientArticle(id) !== null || limited.has(id)

/** Nguyên liệu nền: đề mục nói về vai trò và công thức hợp dùng, thay vì tác dụng và loại da */
export const isBaseArticle = (id: string) =>
  [BASE_ARTICLES, MORE_BASE_ARTICLES, EXTRA_BASE_ARTICLES, PLANT_BASE_ARTICLES, RARE_BASE_ARTICLES].some((a) => Object.hasOwn(a, id))
