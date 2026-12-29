/**
 * Nghiên cứu theo công dụng của nguyên liệu. Quy tắc nhập:
 * - Chỉ ghi nghiên cứu có thật trên PubMed và đã đọc ít nhất phần tóm tắt; `found` viết theo tóm tắt đó, không suy thêm.
 * - Nghiên cứu không thấy tác dụng cũng phải ghi (effect 'no'), đừng chỉ chọn bài khen.
 * - Thử chung nhiều hoạt chất thì đánh dấu `combo`. Tóm tắt không nêu số người thì bỏ trống `n`. Không viết lời hứa chữa bệnh.
 */
import type { Claim, Study } from './evidence.ts'

export const STUDIES: Record<string, Study> = {
  '152694': { title: 'Special topical approach to the treatment of acne. Suppression of sweating with aluminum chloride in an anhydrous formulation', year: 1978, kind: 'open', n: 141, journal: 'Cutis' },
  '157264': { title: 'Treatment of acne with 5% benzoyl peroxide gel or 0.05% retinoic acid cream', year: 1979, kind: 'rct', journal: 'Cutis' },
  '1303072': { title: 'A comparative study of gluconolactone versus benzoyl peroxide in the treatment of acne', year: 1992, kind: 'rct', n: 150, journal: 'Australas J Dermatol', doi: '10.1111/j.1440-0960.1992.tb00100.x' },
  '2528260': { title: 'Double-blind comparison of azelaic acid and hydroquinone in the treatment of melasma', year: 1989, kind: 'rct', n: 155, journal: 'Acta Derm Venereol Suppl (Stockh)', doi: '10.2340/000155551435861' },
  '2956067': { title: 'Efficacy of 4 percent chlorhexidine gluconate skin cleanser in the treatment of acne vulgaris', year: 1987, kind: 'controlled', journal: 'Cutis' },
  '2970946': { title: 'Short-term treatment of dandruff with a combination of propylene glycol solution and shampoo', year: 1988, kind: 'open', journal: 'Cutis' },
  '3159552': { title: 'Topical anhydrous aluminum chloride formulation in the treatment of acne vulgaris: a double-blind study', year: 1985, kind: 'rct', n: 25, journal: 'Cutis' },
  '3301220': { title: 'Effects of sulfur and salicylic acid in a shampoo base in the treatment of dandruff: a double-blind study using corneocyte counts and clinical grading', year: 1987, kind: 'rct', n: 48, journal: 'Cutis' },
  '6336928': { title: '12% lactate lotion for the treatment of xerosis. A double-blind clinical evaluation', year: 1983, kind: 'rct', n: 60, journal: 'Arch Dermatol' },
  '6453695': { title: 'Local treatment of acne. A clinical study and evaluation of the effect of different concentrations of benzoyl peroxide gel', year: 1981, kind: 'open', n: 50, journal: 'Curr Med Res Opin' },
  '7622647': { title: 'Prevention of poison ivy and poison oak allergic contact dermatitis by quaternium-18 bentonite', year: 1995, kind: 'controlled', n: 211, journal: 'J Am Acad Dermatol', doi: '10.1016/0190-9622(95)90237-6' },
  '7657446': { title: 'Topical nicotinamide compared with clindamycin gel in the treatment of inflammatory acne vulgaris', year: 1995, kind: 'rct', n: 76, journal: 'Int J Dermatol' },
  '8582464': { title: 'Comparative efficacy of hamamelis distillate and hydrocortisone cream in atopic eczema', year: 1995, kind: 'rct', n: 72, journal: 'Eur J Clin Pharmacol', doi: '10.1007/BF00194335' },
  '8634809': { title: 'Clinical improvement of photoaged skin with 50% glycolic acid. A double-blind vehicle-controlled study', year: 1996, kind: 'controlled', n: 41, journal: 'Dermatol Surg', doi: '10.1111/j.1524-4725.1996.tb00347.x' },
  '9256916': { title: 'Citric acid increases viable epidermal thickness and glycosaminoglycan content of sun-damaged skin', year: 1997, kind: 'controlled', journal: 'Dermatol Surg', doi: '10.1111/j.1524-4725.1997.tb00391.x' },
  '9470910': { title: 'Alpha hydroxyacids modulate stratum corneum barrier function', year: 1997, kind: 'rct', n: 11, journal: 'Br J Dermatol' },
  '9680769': { title: 'Comparison of salicylic acid and urea versus ammonium lactate for the treatment of foot xerosis. A randomized, double-blind, clinical study', year: 1998, kind: 'rct', n: 70, journal: 'J Am Podiatr Med Assoc', doi: '10.7547/87507315-88-7-332' },
  '9692305': { title: 'Digital image analysis of the effect of topically applied linoleic acid on acne microcomedones', year: 1998, kind: 'rct', journal: 'Clin Exp Dermatol', doi: '10.1046/j.1365-2230.1998.00315.x' },
  '9894360': { title: 'A clinicopathological study of the effects of topical retinyl propionate cream in skin photoageing', year: 1998, kind: 'rct', n: 80, journal: 'Clin Exp Dermatol', doi: '10.1046/j.1365-2230.1998.00331.x' },
  '10671963': { title: 'Chloroxylenol and zinc oxide containing cream (Nels cream) vs. 5% benzoyl peroxide cream in the treatment of acne vulgaris. A double-blind, randomized, controlled trial', year: 2000, kind: 'rct', n: 41, journal: 'Clin Exp Dermatol', doi: '10.1046/j.1365-2230.2000.00562.x' },
  '10799352': { title: 'Proof of efficacy of Kamillosan(R) cream in atopic eczema', year: 2000, kind: 'rct', journal: 'Eur J Med Res' },
  '10965426': { title: 'Effect of topically applied dexpanthenol on epidermal barrier function and stratum corneum hydration. Results of a human in vivo study', year: 2000, kind: 'rct', journal: 'Arzneimittelforschung', doi: '10.1055/s-0031-1300268' },
  '10971324': { title: 'Nicotinamide increases biosynthesis of ceramides as well as other stratum corneum lipids to improve the epidermal permeability barrier', year: 2000, kind: 'open', journal: 'Br J Dermatol', doi: '10.1111/j.1365-2133.2000.03705.x' },
  '11092573': { title: 'In-vitro antioxidant and in-vivo photoprotective effect of three lyophilized extracts of Sedum telephium L. leaves', year: 2000, kind: 'controlled', journal: 'J Pharm Pharmacol', doi: '10.1211/0022357001777261' },
  '11194183': { title: 'Investigation of topical application of procyanidin B-2 from apple to identify its potential use as a hair growing agent', year: 2000, kind: 'rct', n: 29, journal: 'Phytomedicine', doi: '10.1016/S0944-7113(00)80040-9' },
  '11298528': { title: 'Exogenous topical lactoferrin inhibits allergen-induced Langerhans cell migration and cutaneous inflammation in humans', year: 2001, kind: 'controlled', journal: 'Br J Dermatol', doi: '10.1046/j.1365-2133.2001.04125.x' },
  '11406858': { title: 'The first clinical trial of topical application of procyanidin B-2 to investigate its potential as a hair growing agent', year: 2001, kind: 'rct', n: 29, journal: 'Phytother Res', doi: '10.1002/ptr.800' },
  '11534318': { title: 'Clinical effectiveness and tolerance of climbazole containing dandruff shampoo in patients with seborrheic scalp eczema', year: 2001, kind: 'open', n: 30, journal: 'Praxis (Bern 1994)' },
  '11720074': { title: 'Skin benefits from continuous topical administration of a zinc oxide/petrolatum formulation by a novel disposable diaper', year: 2001, kind: 'rct', n: 268, journal: 'J Eur Acad Dermatol Venereol', doi: '10.1046/j.0926-9959.2001.00002.x' },
  '11867970': { title: 'Anti-inflammatory efficacy of topical preparations with 10% hamamelis distillate in a UV erythema test', year: 2002, kind: 'controlled', n: 40, journal: 'Skin Pharmacol Appl Skin Physiol', doi: '10.1159/000049400' },
  '11917251': { title: 'Treatment of human skin with an extract of Fucus vesiculosus changes its thickness and mechanical properties', year: 2002, kind: 'controlled', journal: 'J Cosmet Sci' },
  '11978141': { title: 'Clinical evaluation of 40% urea and 12% ammonium lactate in the treatment of xerosis', year: 2002, kind: 'rct', n: 25, journal: 'Am J Clin Dermatol', doi: '10.2165/00128071-200203030-00007' },
  '12013198': { title: 'A double-blind study comparing the effect of glycerin and urea on dry, eczematous skin in atopic patients', year: 2002, kind: 'rct', n: 197, journal: 'Acta Derm Venereol', doi: '10.1080/000155502753600885' },
  '12060502': { title: 'A randomised, single-blind, single-centre clinical trial to evaluate comparative clinical efficacy of shampoos containing ciclopirox olamine (1.5%) and salicylic acid (3%), or ketoconazole (2%, Nizoral) for the treatment of dandruff/seborrhoeic dermatitis', year: 2002, kind: 'rct', n: 154, journal: 'J Dermatolog Treat', doi: '10.1080/095466302317584395' },
  '12100180': { title: 'The effect of niacinamide on reducing cutaneous pigmentation and suppression of melanosome transfer', year: 2002, kind: 'rct', n: 138, journal: 'Br J Dermatol', doi: '10.1046/j.1365-2133.2002.04834.x' },
  '12126069': { title: 'Onion juice (Allium cepa L.), a new topical treatment for alopecia areata', year: 2002, kind: 'controlled', n: 38, journal: 'J Dermatol', doi: '10.1111/j.1346-8138.2002.tb00277.x' },
  '12451368': { title: 'Treatment of dandruff with 5% tea tree oil shampoo', year: 2002, kind: 'rct', n: 126, journal: 'J Am Acad Dermatol', doi: '10.1067/mjd.2002.122734' },
  '12535285': { title: 'The ability of betaine to reduce the irritating effects of detergents assessed visually, histologically and by bioengineering methods', year: 2003, kind: 'controlled', n: 21, journal: 'Skin Res Technol', doi: '10.1034/j.1600-0846.2003.00367.x' },
  '12553635': { title: 'A double-blind clinical trial comparing the efficacy and safety of pure lanolin versus ammonium lactate 12% cream for the treatment of moderate to severe foot xerosis', year: 2003, kind: 'rct', n: 92, journal: 'Cutis' },
  '12634994': { title: 'Topical treatment of atopic dermatitis with Hypericum cream. A randomised, placebo-controlled, double-blind half-side comparison study', year: 2003, kind: 'rct', n: 21, journal: 'Hautarzt', doi: '10.1007/s00105-002-0440-y' },
  '12740158': { title: 'Efficacy and safety of stabilised hydrogen peroxide cream (Crystacide) in mild-to-moderate acne vulgaris: a randomised, controlled trial versus benzoyl peroxide gel', year: 2003, kind: 'rct', n: 60, journal: 'Curr Med Res Opin', doi: '10.1185/030079902125001523' },
  '12823436': { title: 'Topical ascorbic acid on photoaged skin. Clinical, topographical and ultrastructural evaluation: double-blind study vs. placebo', year: 2003, kind: 'rct', journal: 'Exp Dermatol', doi: '10.1034/j.1600-0625.2003.00008.x' },
  '14522625': { title: 'The treatment of atopic dermatitis with licorice gel', year: 2003, kind: 'rct', journal: 'J Dermatolog Treat', doi: '10.1080/09546630310014369' },
  '14616378': { title: 'Randomized, placebo-controlled, double blind study on the clinical efficacy of a cream containing 5% alpha-lipoic acid related to photoageing of facial skin', year: 2003, kind: 'rct', n: 33, journal: 'Br J Dermatol', doi: '10.1046/j.1365-2133.2003.05597.x' },
  '14660265': { title: 'Successful treatment of dandruff with 1.5% ciclopirox olamine shampoo in Korea', year: 2003, kind: 'rct', n: 64, journal: 'J Dermatolog Treat' },
  '14708455': { title: 'Comparison of chloroxylenol 0.5% plus salicylic acid 2% cream and benzoyl peroxide 5% gel in the treatment of acne vulgaris: a randomized double-blind study', year: 2003, kind: 'rct', n: 37, journal: 'Drugs Exp Clin Res' },
  '14749863': { title: 'Topically applied arginine hydrochloride. Effect on urea content of stratum corneum and skin hydration in atopic eczema and skin aging', year: 2004, kind: 'rct', journal: 'Hautarzt', doi: '10.1007/s00105-003-0647-6' },
  '15002657': { title: 'A polyhydroxy acid skin care regimen provides antiaging effects comparable to an alpha-hydroxyacid regimen', year: 2004, kind: 'controlled', journal: 'Cutis' },
  '15022655': { title: 'Topical application of natural honey, beeswax and olive oil mixture for atopic dermatitis or psoriasis: partially controlled, single-blinded study', year: 2003, kind: 'controlled', journal: 'Complement Ther Med', doi: '10.1016/s0965-2299(03)00120-1' },
  '15124080': { title: 'Prevention of experimentally induced irritant contact dermatitis by extracts of Isatis tinctoria compared to pure tryptanthrin and its impact on UVB-induced erythema', year: 2004, kind: 'controlled', n: 20, journal: 'Planta Med', doi: '10.1055/s-2004-818963' },
  '15149512': { title: 'Topical vitamin B12--a new therapeutic approach in atopic dermatitis-evaluation of efficacy and tolerability in a randomized placebo-controlled multicentre clinical trial', year: 2004, kind: 'rct', n: 49, journal: 'Br J Dermatol', doi: '10.1111/j.1365-2133.2004.05866.x' },
  '15304189': { title: 'A double-blind randomized trial of 5% ascorbic acid vs. 4% hydroquinone in melasma', year: 2004, kind: 'rct', n: 16, journal: 'Int J Dermatol', doi: '10.1111/j.1365-4632.2004.02134.x' },
  '15689218': { title: 'Bathing in a magnesium-rich Dead Sea salt solution improves skin barrier function, enhances skin hydration, and reduces inflammation in atopic dry skin', year: 2005, kind: 'controlled', journal: 'Int J Dermatol', doi: '10.1111/j.1365-4632.2005.02079.x' },
  '15724344': { title: 'A randomized double-blind controlled trial comparing extra virgin coconut oil with mineral oil as a moisturizer for mild to moderate xerosis', year: 2004, kind: 'rct', journal: 'Dermatitis', doi: '10.2310/6620.2004.04006' },
  '15908760': { title: 'Protective effects of different marigold (Calendula officinalis L.) and rosemary cream preparations against sodium-lauryl-sulfate-induced irritant contact dermatitis', year: 2005, kind: 'controlled', journal: 'Skin Pharmacol Physiol', doi: '10.1159/000085865' },
  '15927814': { title: 'A novel method to control the balance of skin microflora Part 2. A study to assess the effect of a cream containing farnesol and xylitol on atopic dry skin', year: 2005, kind: 'rct', n: 17, journal: 'J Dermatol Sci', doi: '10.1016/j.jdermsci.2005.01.003' },
  '16029678': { title: 'Double-blinded, placebo-controlled trial of green tea extracts in the clinical and histologic appearance of photoaging skin', year: 2005, kind: 'rct', n: 40, journal: 'Dermatol Surg', doi: '10.1111/j.1524-4725.2005.31731' },
  '16029679': { title: 'Niacinamide: A B vitamin that improves aging facial skin appearance', year: 2005, kind: 'rct', n: 50, journal: 'Dermatol Surg', doi: '10.1111/j.1524-4725.2005.31732' },
  '16164709': { title: 'Randomized placebo-controlled trial of a flavonoid-rich plant extract-based cream in the treatment of rosacea', year: 2005, kind: 'rct', n: 246, journal: 'J Eur Acad Dermatol Venereol', doi: '10.1111/j.1468-3083.2005.01248.x' },
  '16209160': { title: 'Niacinamide-containing facial moisturizer improves skin barrier and benefits subjects with rosacea', year: 2005, kind: 'rct', n: 50, journal: 'Cutis' },
  '16423507': { title: 'Anti-inflammatory activity in skin by biomimetic of Evodia rutaecarpa extract from traditional Chinese medicine', year: 2006, kind: 'controlled', journal: 'J Dermatol Sci', doi: '10.1016/j.jdermsci.2005.12.009' },
  '16552540': { title: 'Anti-inflammatory efficacy of Licochalcone A: correlation of clinical potency and in vitro effects', year: 2006, kind: 'rct', journal: 'Arch Dermatol Res', doi: '10.1007/s00403-006-0654-4' },
  '16766489': { title: 'The effect of 2% niacinamide on facial sebum production', year: 2006, kind: 'rct', n: 130, journal: 'J Cosmet Laser Ther', doi: '10.1080/14764170600717704' },
  '17026654': { title: 'Moisturizing effect of cosmetic formulations containing Aloe vera extract in different concentrations assessed by skin bioengineering techniques', year: 2006, kind: 'controlled', n: 20, journal: 'Skin Res Technol', doi: '10.1111/j.0909-752X.2006.00155.x' },
  '17111071': { title: 'A horse chestnut extract, which induces contraction forces in fibroblasts, is a potent anti-aging ingredient', year: 2006, kind: 'controlled', n: 40, journal: 'J Cosmet Sci' },
  '17128840': { title: 'Comparison of dexpanthenol and zinc oxide ointment with ointment base in the treatment of irritant diaper dermatitis from diarrhea: a multicenter study', year: 2006, kind: 'rct', n: 46, journal: 'J Med Assoc Thai' },
  '17129261': { title: 'Clinical efficacy assessment in photodamaged skin of 0.5% and 1.0% idebenone', year: 2005, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2005.00305.x' },
  '17168872': { title: 'Silk sericin as a moisturizer: an in vivo study', year: 2005, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2005.00200.x' },
  '17256076': { title: 'Comparing the moisturizing effects of ascorbic acid and calcium ascorbate against that of tocopherol in emulsions', year: 2006, kind: 'controlled', journal: 'J Cosmet Sci' },
  '17309451': { title: 'A randomized, single-blind comparison of topical clindamycin + benzoyl peroxide (Duac) and erythromycin + zinc acetate (Zineryt) in the treatment of mild to moderate facial acne vulgaris', year: 2007, kind: 'rct', n: 148, journal: 'J Eur Acad Dermatol Venereol', doi: '10.1111/j.1468-3083.2006.01884.x' },
  '17314442': { title: 'The efficacy of 5% topical tea tree oil gel in mild to moderate acne vulgaris: a randomized, double-blind placebo-controlled study', year: 2007, kind: 'rct', n: 60, journal: 'Indian J Dermatol Venereol Leprol', doi: '10.4103/0378-6323.30646' },
  '17348991': { title: 'Reduction in the appearance of facial hyperpigmentation by topical N-acetyl glucosamine', year: 2007, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2007.00295.x' },
  '17377389': { title: 'Combined 0.1% retinaldehyde/ 6% glycolic acid cream in prophylaxis and treatment of acne scarring', year: 2007, kind: 'rct', n: 145, journal: 'Dermatology', doi: '10.1159/000099593' },
  '17386986': { title: 'Effect of Camellia japonica oil on human type I procollagen production and skin barrier function', year: 2007, kind: 'open', journal: 'J Ethnopharmacol', doi: '10.1016/j.jep.2007.02.012' },
  '17388924': { title: 'Evaluation of efficacy and safety of rucinol serum in patients with melasma: a randomized controlled trial', year: 2007, kind: 'rct', n: 32, journal: 'Br J Dermatol', doi: '10.1111/j.1365-2133.2007.07814.x' },
  '17446716': { title: 'Beneficial long-term effects of combined oral/topical antioxidant treatment with the carotenoids lutein and zeaxanthin on human skin: a double-blind, placebo-controlled study', year: 2007, kind: 'rct', journal: 'Skin Pharmacol Physiol', doi: '10.1159/000101807' },
  '17520465': { title: 'Clinical efficacies of shampoos containing ciclopirox olamine (1.5%) and ketoconazole (2.0%) in the treatment of seborrhoeic dermatitis', year: 2007, kind: 'rct', n: 350, journal: 'J Dermatolog Treat', doi: '10.1080/16537150601092944' },
  '17635508': { title: 'Double-blind, randomized, placebo-controlled study of a lotion containing triethyl citrate and ethyl linoleate in the treatment of acne vulgaris', year: 2007, kind: 'rct', n: 40, journal: 'Br J Dermatol', doi: '10.1111/j.1365-2133.2007.08083.x' },
  '17655969': { title: 'Adapalene-benzoyl peroxide, a fixed-dose combination for the treatment of acne vulgaris: results of a multicenter, randomized double-blind, controlled study', year: 2007, kind: 'rct', n: 517, journal: 'J Am Acad Dermatol', doi: '10.1016/j.jaad.2007.06.006' },
  '18025807': { title: 'Placebo-controlled, double-blind, randomized, prospective study of a glycerol-based emollient on eczematous skin in atopic dermatitis: biophysical and clinical evaluation', year: 2008, kind: 'rct', journal: 'Skin Pharmacol Physiol', doi: '10.1159/000111134' },
  '18077922': { title: 'A randomized, double-blind, vehicle-controlled, half-side comparison with a herbal ointment containing Mahonia aquifolium, Viola tricolor and Centella asiatica for the treatment of mild-to-moderate atopic dermatitis', year: 2007, kind: 'rct', n: 88, journal: 'Int J Clin Pharmacol Ther', doi: '10.5414/cpp45583' },
  '18254806': { title: 'A novel treatment option for photoaged skin', year: 2008, kind: 'controlled', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2008.00356.x' },
  '18321745': { title: 'Effect of topical application of raspberry ketone on dermal production of insulin-like growth factor-I in mice and on hair growth and skin elasticity in humans', year: 2008, kind: 'open', n: 10, journal: 'Growth Horm IGF Res', doi: '10.1016/j.ghir.2008.01.005' },
  '18377620': { title: 'Efficacy of oleuropein against UVB irradiation: preliminary evaluation', year: 2008, kind: 'controlled', journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2008.00424.x' },
  '18412569': { title: 'Cosmetic effectiveness of topically applied hydrolysed keratin peptides and lipids derived from wool', year: 2008, kind: 'controlled', journal: 'Skin Res Technol', doi: '10.1111/j.1600-0846.2007.00280.x' },
  '18452433': { title: 'Evaluation of the effects of a preparation containing asiaticoside on periocular wrinkles of human volunteers', year: 2008, kind: 'open', n: 27, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2008.00440.x' },
  '18452434': { title: 'Combined retinol-lactose-glycolic acid effects on photoaged skin: a double-blind placebo-controlled study', year: 2008, kind: 'rct', n: 40, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2008.00441.x' },
  '18489289': { title: 'Evaluation of anti-wrinkle efficacy of adenosine-containing products using the FOITS technique', year: 2006, kind: 'rct', n: 126, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1467-2494.2006.00349.x' },
  '18489348': { title: 'Anti-microbial and -inflammatory activity and efficacy of phytosphingosine: an in vitro and in vivo study addressing acne vulgaris', year: 2007, kind: 'open', journal: 'Int J Cosmet Sci', doi: '10.1111/j.1467-2494.2007.00378.x' },
  '18492182': { title: 'Topical palmitoyl pentapeptide provides improvement in photoaged human facial skin', year: 2005, kind: 'rct', n: 93, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1467-2494.2005.00261.x' },
  '18498517': { title: 'Nudging hair shedding by antidandruff shampoos. A comparison of 1% ketoconazole, 1% piroctone olamine and 1% zinc pyrithione formulations', year: 2002, kind: 'rct', n: 150, journal: 'Int J Cosmet Sci', doi: '10.1046/j.1467-2494.2002.00145.x' },
  '18503415': { title: 'The antidandruff efficacy of a shampoo containing piroctone olamine and salicylic acid in comparison to that of a zinc pyrithione shampoo', year: 2000, kind: 'rct', n: 19, journal: 'Int J Cosmet Sci', doi: '10.1046/j.1467-2494.2000.00024.x' },
  '18503551': { title: 'Clinical, biometric and structural evaluation of the long-term effects of a topical treatment with ascorbic acid and madecassoside in photoaged human skin', year: 2008, kind: 'rct', n: 20, journal: 'Exp Dermatol', doi: '10.1111/j.1600-0625.2008.00732.x' },
  '18528589': { title: 'In vivo spectrophotometric evaluation of skin barrier recovery after topical application of soybean phytosterols', year: 2008, kind: 'controlled', journal: 'J Cosmet Sci' },
  '18804142': { title: 'Evaluation of dermatological effects of cosmetic formulations containing Saccharomyces cerevisiae extract and vitamins', year: 2008, kind: 'rct', journal: 'Food Chem Toxicol', doi: '10.1016/j.fct.2008.08.028' },
  '18837701': { title: 'Efficiency of ellagic acid and arbutin in melasma: a randomized, prospective, open-label study', year: 2008, kind: 'rct', journal: 'J Dermatol', doi: '10.1111/j.1346-8138.2008.00522.x' },
  '18853079': { title: 'Efficacy of octenidine dihydrochloride and 2-phenoxyethanol in the topical treatment of inflammatory acne', year: 2008, kind: 'open', n: 30, journal: 'Acta Dermatovenerol Alp Pannonica Adriat' },
  '19099547': { title: 'Chitin-glucan, a natural cell scaffold for skin moisturization and rejuvenation', year: 2008, kind: 'rct', n: 20, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2008.00470.x' },
  '19134126': { title: 'Comparison of clinical efficacies of sodium ascorbyl phosphate, retinol and their combination in acne treatment', year: 2009, kind: 'rct', journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2008.00479.x' },
  '19146603': { title: 'Evaluation of additive effects of hydrolyzed jojoba (Simmondsia chinensis) esters and glycerol: a preliminary study', year: 2008, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2008.00405.x' },
  '19146606': { title: 'Protective effects of a topical antioxidant mixture containing vitamin C, ferulic acid, and phloretin against ultraviolet-induced photodamage in human skin', year: 2008, kind: 'rct', n: 10, journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2008.00408.x' },
  '19239556': { title: 'Effect of rosmarinic acid on atopic dermatitis', year: 2008, kind: 'open', n: 21, journal: 'J Dermatol', doi: '10.1111/j.1346-8138.2008.00565.x' },
  '19245494': { title: 'Protective effect evaluation of free radical scavengers on UVB induced human cutaneous erythema by skin reflectance spectrophotometry', year: 1995, kind: 'controlled', journal: 'Int J Cosmet Sci', doi: '10.1111/j.1467-2494.1995.tb00113.x' },
  '19250161': { title: 'Randomized study comparing the efficacy and tolerance of a lipophillic hydroxy acid derivative of salicylic acid and 5% benzoyl peroxide in the treatment of facial acne vulgaris', year: 2009, kind: 'rct', n: 80, journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2009.00418.x' },
  '19291034': { title: 'Influence of hazelnut oil phospholipids on the skin moisturizing effect of a cosmetic emulsion', year: 1990, kind: 'controlled', n: 56, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1467-2494.1990.tb00539.x' },
  '19450919': { title: 'The effects of topical isoflavones on postmenopausal skin: double-blind and randomized clinical trial of efficacy', year: 2009, kind: 'rct', n: 36, journal: 'Eur J Obstet Gynecol Reprod Biol', doi: '10.1016/j.ejogrb.2009.04.007' },
  '19624730': { title: 'Bifidobacterium longum lysate, a new ingredient for reactive skin', year: 2010, kind: 'rct', n: 66, journal: 'Exp Dermatol', doi: '10.1111/j.1600-0625.2009.00932.x' },
  '19753737': { title: 'Dexpanthenol enhances skin barrier repair and reduces inflammation after sodium lauryl sulphate-induced irritation', year: 2002, kind: 'rct', journal: 'J Dermatolog Treat', doi: '10.1080/09546630212345674' },
  '19849696': { title: 'Improvement in skin wrinkles from the use of photostable retinyl retinoate: a randomized controlled trial', year: 2010, kind: 'rct', n: 46, journal: 'Br J Dermatol', doi: '10.1111/j.1365-2133.2009.09483.x' },
  '19874316': { title: 'A randomized, double-blind, vehicle-controlled study of a preparation containing undecylenoyl phenylalanine 2% in the treatment of solar lentigines', year: 2010, kind: 'rct', journal: 'Clin Exp Dermatol', doi: '10.1111/j.1365-2230.2009.03605.x' },
  '20078381': { title: 'Improvement of photoaged facial skin in middle-aged Japanese females by topical retinol (vitamin A alcohol): a vehicle-controlled, double-blind study', year: 2009, kind: 'rct', n: 57, journal: 'J Dermatolog Treat', doi: '10.1080/09546630902973987' },
  '20136919': { title: 'Topical Boswellic acids for treatment of photoaged skin', year: 2010, kind: 'rct', n: 15, journal: 'Dermatol Ther', doi: '10.1111/j.1529-8019.2009.01284.x' },
  '20367669': { title: 'Sodium L-ascorbyl-2-phosphate 5% lotion for the treatment of acne vulgaris: a randomized, double-blind, controlled trial', year: 2010, kind: 'rct', n: 50, journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2010.00480.x' },
  '20374604': { title: 'A randomized, controlled comparative study of the wrinkle reduction benefits of a cosmetic niacinamide/peptide/retinyl propionate product regimen vs. a prescription 0.02% tretinoin product regimen', year: 2010, kind: 'rct', n: 196, journal: 'Br J Dermatol', doi: '10.1111/j.1365-2133.2009.09436.x' },
  '20384903': { title: 'Skin improvement and stability of Echinacea purpurea dermatological formulations', year: 2010, kind: 'open', n: 10, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2009.00559.x' },
  '20548876': { title: 'The Efficacy and Safety of 4-n-butylresorcinol 0.1% Cream for the Treatment of Melasma: A Randomized Controlled Split-face Trial', year: 2010, kind: 'rct', n: 20, journal: 'Ann Dermatol', doi: '10.5021/ad.2010.22.1.21' },
  '20642768': { title: 'Whitening effect of alpha-bisabolol in Asian women subjects', year: 2010, kind: 'rct', n: 28, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2010.00560.x' },
  '20666879': { title: 'Comparison of tretinoin 0.05% cream and 3% alcohol-based salicylic acid preparation in the treatment of acne vulgaris', year: 2011, kind: 'rct', n: 46, journal: 'J Eur Acad Dermatol Venereol', doi: '10.1111/j.1468-3083.2010.03793.x' },
  '20846135': { title: 'Outcomes of 3% green tea emulsion on skin sebum production in male volunteers', year: 2010, kind: 'open', n: 10, journal: 'Bosn J Basic Med Sci', doi: '10.17305/bjbms.2010.2697' },
  '20877959': { title: 'Profile of wound healing process induced by allantoin', year: 2010, kind: 'lab', journal: 'Acta Cir Bras' },
  '20883290': { title: 'Three clinical studies showing the anti-aging benefits of sodium salicylate in human skin', year: 2010, kind: 'controlled', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2010.00506.x' },
  '21087067': { title: 'Botanical extracts as anti-aging preparations for the skin: a systematic review', year: 2010, kind: 'review', journal: 'Drugs Aging', doi: '10.2165/11584420-000000000-00000' },
  '21137794': { title: 'Clinical evaluation of fullerene-C60 dissolved in squalane for anti-wrinkle cosmetics', year: 2010, kind: 'rct', n: 23, journal: 'J Nanosci Nanotechnol', doi: '10.1166/jnn.2010.3053' },
  '21198798': { title: 'Effects of p-coumaric acid on erythema and pigmentation of human skin exposed to ultraviolet radiation', year: 2011, kind: 'rct', n: 21, journal: 'Clin Exp Dermatol', doi: '10.1111/j.1365-2230.2010.03983.x' },
  '21272039': { title: 'Efficacy of a piroctone olamine/climbazol shampoo in comparison with a zinc pyrithione shampoo in subjects with moderate to severe dandruff', year: 2011, kind: 'rct', journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2010.00623.x' },
  '21411411': { title: 'Clinical evaluation of the depigmenting effect of Glechoma Hederacea extract by topical treatment for 8 weeks on UV-induced pigmentation in Asian skin', year: 2011, kind: 'rct', journal: 'Eur J Dermatol', doi: '10.1684/ejd.2010.1232' },
  '21435021': { title: 'Retinyl retinoate, a novel hybrid vitamin derivative, improves photoaged skin: a double-blind, randomized-controlled trial', year: 2011, kind: 'rct', n: 11, journal: 'Skin Res Technol', doi: '10.1111/j.1600-0846.2011.00512.x' },
  '21443756': { title: 'Novel anti-wrinkle effect of cosmeceutical product with new retinyl retinoate microsphere using biodegradable polymer', year: 2012, kind: 'open', n: 20, journal: 'Skin Res Technol', doi: '10.1111/j.1600-0846.2011.00533.x' },
  '21668835': { title: 'Topical clindamycin 1% vs. linoleic acid-rich phosphatidylcholine and nicotinamide 4% in the treatment of acne: a multicentre-randomized trial', year: 2011, kind: 'rct', journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2011.00658.x' },
  '21814424': { title: 'Formulation and evaluation of antisebum secretion effects of sea buckthorn w/o emulsion', year: 2010, kind: 'controlled', n: 10, journal: 'J Pharm Bioallied Sci', doi: '10.4103/0975-7406.62698' },
  '21896132': { title: 'A 10% glycolic acid containing oil-in-water emulsion improves mild acne: a randomized double-blind placebo-controlled trial', year: 2011, kind: 'rct', n: 120, journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2011.00572.x' },
  '21917024': { title: 'Clinical evaluation of photoprotective effect by a topical antioxidants combination (tocopherols and tocotrienols)', year: 2012, kind: 'controlled', n: 30, journal: 'J Eur Acad Dermatol Venereol', doi: '10.1111/j.1468-3083.2011.04219.x' },
  '21928714': { title: 'Calendula extract: effects on mechanical parameters of human skin', year: 2011, kind: 'controlled', n: 21, journal: 'Acta Pol Pharm' },
  '21968659': { title: 'Clinical evidence for the activity of tetrahydroxypropyl ethylenediamine (THPE), a new anti-aging active cosmetic', year: 2011, kind: 'rct', n: 41, journal: 'J Drugs Dermatol' },
  '21982351': { title: 'Skin moisturizing effects of panthenol-based formulations', year: 2011, kind: 'controlled', journal: 'J Cosmet Sci' },
  '21982956': { title: 'A double-blind randomized controlled comparison of APDDR-0901, a novel cosmeceutical formulation, and 0.1% adapalene gel in the treatment of mild-to-moderate acne vulgaris', year: 2011, kind: 'rct', n: 97, journal: 'Eur J Dermatol', doi: '10.1684/ejd.2011.1546' },
  '22014267': { title: 'In vitro and in vivo skin anti-aging evaluation of gel containing niosomes loaded with a semi-purified fraction containing gallic acid from Terminalia chebula galls', year: 2011, kind: 'controlled', journal: 'Pharm Biol', doi: '10.3109/13880209.2011.576347' },
  '22052267': { title: 'Efficacy of cream-based novel formulations of hyaluronic acid of different molecular weights in anti-wrinkle treatment', year: 2011, kind: 'rct', n: 76, journal: 'J Drugs Dermatol' },
  '22151937': { title: 'Dynamics of skin barrier repair following preconditioning by a biotechnology-driven extract from samphire (Crithmum maritimum) stem cells', year: 2011, kind: 'rct', n: 12, journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2011.00584.x' },
  '22360332': { title: 'Topically applied L-carnitine effectively reduces sebum secretion in human skin', year: 2012, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2011.00597.x' },
  '22360333': { title: 'Clinical and instrumental assessment of the effects of a new product based on hydroxypropyl chitosan and potassium azeloyl diglycinate in the management of rosacea', year: 2012, kind: 'rct', n: 42, journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2011.00598.x' },
  '22369176': { title: 'Randomized controlled study of a cosmetic treatment for mild acne', year: 2012, kind: 'rct', n: 60, journal: 'Clin Exp Dermatol', doi: '10.1111/j.1365-2230.2011.04317.x' },
  '22398922': { title: 'Formulation and characterization of a cream containing terminalia chebula extract', year: 2012, kind: 'controlled', journal: 'Forsch Komplementmed', doi: '10.1159/000335823' },
  '22401652': { title: 'Open-label evaluation of the skin-brightening efficacy of a skin-brightening system using decapeptide-12', year: 2012, kind: 'open', n: 15, journal: 'J Cosmet Laser Ther', doi: '10.3109/14764172.2012.672745' },
  '22428137': { title: 'Cosmetic benefits of astaxanthin on humans subjects', year: 2012, kind: 'open', n: 30, journal: 'Acta Biochim Pol' },
  '22506692': { title: 'Topical 5% tranexamic acid for the treatment of melasma in Asians: a double-blind randomized controlled clinical trial', year: 2012, kind: 'rct', n: 23, journal: 'J Cosmet Laser Ther', doi: '10.3109/14764172.2012.685478' },
  '22515083': { title: 'Safety and efficacy of antioxidants-loaded nanoparticles for an anti-aging application', year: 2012, kind: 'controlled', journal: 'J Biomed Nanotechnol', doi: '10.1166/jbn.2012.1379' },
  '22527430': { title: 'Improved texture and appearance of human facial skin after daily topical application of barley produced, synthetic, human-like epidermal growth factor (EGF) serum', year: 2012, kind: 'open', n: 29, journal: 'J Drugs Dermatol' },
  '22584263': { title: 'Effects of glyceryl glucoside on AQP3 expression, barrier function and hydration of human skin', year: 2012, kind: 'rct', journal: 'Skin Pharmacol Physiol', doi: '10.1159/000338190' },
  '22585103': { title: 'Clay jojoba oil facial mask for lesioned skin and mild acne--results of a prospective, observational pilot study', year: 2012, kind: 'open', n: 194, journal: 'Forsch Komplementmed', doi: '10.1159/000338076' },
  '22606064': { title: 'A randomized comparative trial on the therapeutic efficacy of topical aloe vera and Calendula officinalis on diaper dermatitis in children', year: 2012, kind: 'rct', n: 66, journal: 'ScientificWorldJournal', doi: '10.1100/2012/810234' },
  '22916312': { title: 'Treatment of xerosis with a topical formulation containing glyceryl glucoside, natural moisturizing factors, and ceramide', year: 2012, kind: 'rct', n: 169, journal: 'J Clin Aesthet Dermatol' },
  '22956882': { title: 'Sebusuppressive efficacy of the antioxidant bis-ethylhexyl hydroxydimethoxy benzylmalonate in the treatment of oily and blemished skin', year: 2012, kind: 'rct', n: 44, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S32669' },
  '22995032': { title: 'Effect of olive and sunflower seed oil on the adult skin barrier: implications for neonatal skin care', year: 2013, kind: 'rct', n: 19, journal: 'Pediatr Dermatol', doi: '10.1111/j.1525-1470.2012.01865.x' },
  '23009311': { title: 'An urea, arginine and carnosine based cream (Ureadin Rx Db ISDIN) shows greater efficacy in the treatment of severe xerosis of the feet in Type 2 diabetic patients in comparison with glycerol-based emollient cream. A randomized, assessor-blinded, controlled trial', year: 2012, kind: 'rct', n: 40, journal: 'BMC Dermatol', doi: '10.1186/1471-5945-12-16' },
  '23031632': { title: 'The treatment of melasma by silymarin cream', year: 2012, kind: 'rct', n: 96, journal: 'BMC Dermatol', doi: '10.1186/1471-5945-12-18' },
  '23235794': { title: 'Effectiveness of antimicrobial formulations for acne based on orange (Citrus sinensis) and sweet basil (Ocimum basilicum L) essential oils', year: 2012, kind: 'open', n: 28, journal: 'Biomedica', doi: '10.1590/S0120-41572012000100014' },
  '23326770': { title: 'Comparison between the efficacy of 10% zinc sulfate solution with 4% hydroquinone cream on improvement of melasma', year: 2012, kind: 'rct', n: 72, journal: 'Adv Biomed Res', doi: '10.4103/2277-9175.100134' },
  '23377508': { title: 'Single-center, open-label study of a proprietary topical 0.5% salicylic acid-based treatment regimen containing sandalwood oil in adolescents and adults with mild to moderate acne', year: 2012, kind: 'open', n: 47, journal: 'J Drugs Dermatol' },
  '23417317': { title: 'The anti-wrinkle efficacy of argireline, a synthetic hexapeptide, in Chinese subjects: a randomized, placebo-controlled study', year: 2013, kind: 'rct', n: 60, journal: 'Am J Clin Dermatol', doi: '10.1007/s40257-013-0009-9' },
  '23627892': { title: 'Salicylic acid peel incorporating triethyl citrate and ethyl linoleate in the treatment of moderate acne: a new therapeutic approach', year: 2013, kind: 'open', n: 53, journal: 'Dermatol Surg', doi: '10.1111/dsu.12215' },
  '23652894': { title: 'The Effects of Filtrate of the Secretion of the Cryptomphalus Aspersa on Photoaged Skin', year: 2013, kind: 'rct', n: 25, journal: 'J Drugs Dermatol' },
  '23752034': { title: 'Effects of seaweed Laminaria japonica extracts on skin moisturizing activity in vivo', year: 2013, kind: 'controlled', journal: 'J Cosmet Sci' },
  '23766606': { title: 'Topical melatonin for treatment of androgenetic alopecia', year: 2012, kind: 'open', journal: 'Int J Trichology', doi: '10.4103/0974-7753.111199' },
  '23786619': { title: 'A regulator of ubiquitin-proteasome activity, 2-hexyldecanol, suppresses melanin synthesis and the appearance of facial hyperpigmented spots', year: 2013, kind: 'rct', journal: 'Br J Dermatol', doi: '10.1111/bjd.12364' },
  '23839183': { title: 'Efficacy and tolerability of low molecular weight hyaluronic acid sodium salt 0.2% cream in rosacea', year: 2013, kind: 'open', n: 15, journal: 'J Drugs Dermatol' },
  '23839199': { title: 'Open-label evaluation of a novel skin brightening system containing 0.01% decapeptide-12 in combination with 20% buffered glycolic acid for the treatment of mild to moderate facial melasma', year: 2013, kind: 'open', n: 33, journal: 'J Drugs Dermatol' },
  '23914212': { title: 'Comparison of topical 5% nicotinamid gel versus 2% clindamycin gel in the treatment of the mild-moderate acne vulgaris: A double-blinded randomized clinical trial', year: 2013, kind: 'rct', n: 60, journal: 'J Res Med Sci' },
  '23918998': { title: 'Kojic Acid vis-a-vis its Combinations with Hydroquinone and Betamethasone Valerate in Melasma: A Randomized, Single Blind, Comparative Study of Efficacy and Safety', year: 2013, kind: 'rct', n: 80, journal: 'Indian J Dermatol', doi: '10.4103/0019-5154.113940' },
  '23935347': { title: 'A comparison of the effects of topical green tea and lotus on facial sebum control in healthy humans', year: 2013, kind: 'controlled', n: 22, journal: 'Hippokratia' },
  '24008587': { title: 'Pentacyclic triterpenes from Terminalia arjuna show multiple benefits on aged and dry skin', year: 2014, kind: 'controlled', n: 30, journal: 'Skin Pharmacol Physiol', doi: '10.1159/000351387' },
  '24033822': { title: 'Reduction in facial hyperpigmentation after treatment with a combination of topical niacinamide and tranexamic acid: a randomized, double-blind, vehicle-controlled trial', year: 2014, kind: 'rct', n: 42, journal: 'Skin Res Technol', doi: '10.1111/srt.12107' },
  '24106757': { title: 'Whitening effect of Sophora flavescens extract', year: 2013, kind: 'controlled', journal: 'Pharm Biol', doi: '10.3109/13880209.2013.799708' },
  '24168559': { title: 'Treatment of refractory melasma with combination of topical 5% magnesium ascorbyl phosphate and fluorescent pulsed light in Asian patients', year: 2014, kind: 'open', n: 65, journal: 'Int J Dermatol', doi: '10.1111/ijd.12195' },
  '24188328': { title: 'Characterization of an antioxidant surfactant-free topical formulation containing Castanea sativa leaf extract', year: 2015, kind: 'controlled', journal: 'Drug Dev Ind Pharm', doi: '10.3109/03639045.2013.850712' },
  '24688154': { title: 'Effects of trans-4-(aminomethyl) cyclohexanecarboxylic acid/potassium azeloyl diglycinate/niacinamide topical emulsion in Thai adults with melasma: a single-center, randomized, double-blind, controlled study', year: 2010, kind: 'rct', n: 67, journal: 'Curr Ther Res Clin Exp', doi: '10.1016/S0011-393X(10)80001-3' },
  '24750568': { title: 'Local rhamnosoft, ceramides and L-isoleucine in atopic eczema: a randomized, placebo controlled trial', year: 2014, kind: 'rct', n: 107, journal: 'Pediatr Allergy Immunol', doi: '10.1111/pai.12227' },
  '24910270': { title: 'A double-blind vehicle-controlled study of a preparation containing undecylenoyl phenylalanine 2% in the treatment of melasma in females', year: 2014, kind: 'rct', n: 40, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12089' },
  '24991119': { title: 'In Vivo skin hydration and anti-erythema effects of Aloe vera, Aloe ferox and Aloe marlothii gel materials after single and multiple applications', year: 2014, kind: 'controlled', journal: 'Pharmacogn Mag', doi: '10.4103/0973-1296.133291' },
  '25097471': { title: 'Enhancement of human skin facial revitalization by moringa leaf extract cream', year: 2014, kind: 'controlled', journal: 'Postepy Dermatol Alergol', doi: '10.5114/pdia.2014.40945' },
  '25226010': { title: 'Synergistic effects of green tea and ginkgo biloba extracts on the improvement of skin barrier function and elasticity', year: 2014, kind: 'open', n: 48, journal: 'J Drugs Dermatol' },
  '25345257': { title: 'Comparative trial of moisturizer containing spent grain wax, Butyrospermum parkii extract, Argania spinosa kernel oil vs. 1% hydrocortisone cream in the treatment of childhood atopic dermatitis', year: 2014, kind: 'rct', journal: 'J Med Assoc Thai' },
  '25362595': { title: 'Hippophae rhamnoides oil-in-water (O/W) emulsion improves barrier function in healthy human subjects', year: 2014, kind: 'controlled', n: 13, journal: 'Pak J Pharm Sci' },
  '25362612': { title: 'Moisturizing effect of stable cream containing Crocus sativus extracts', year: 2014, kind: 'controlled', journal: 'Pak J Pharm Sci' },
  '25378941': { title: 'Skin-whitening and skin-condition-improving effects of topical oxidized glutathione: a double-blind and placebo-controlled clinical trial in healthy women', year: 2014, kind: 'rct', n: 30, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S68424' },
  '25473226': { title: 'Clinical Evaluation of a New-Formula Shampoo for Scalp Seborrheic Dermatitis Containing Extract of Rosa centifolia Petals and Epigallocatechin Gallate: A Randomized, Double-Blind, Controlled Study', year: 2014, kind: 'rct', n: 75, journal: 'Ann Dermatol', doi: '10.5021/ad.2014.26.6.733' },
  '25593393': { title: 'Effects of Cream Containing Ficus carica L. Fruit Extract on Skin Parameters: In vivo Evaluation', year: 2014, kind: 'controlled', journal: 'Indian J Pharm Sci' },
  '25607563': { title: 'A randomized controlled clinical study to evaluate the effectiveness of an active moisturizing lotion with colloidal oatmeal skin protectant versus its vehicle for the relief of xerosis', year: 2014, kind: 'rct', journal: 'J Drugs Dermatol' },
  '25607790': { title: 'Evaluation of efficacy and tolerance of a nighttime topical antioxidant containing resveratrol, baicalin, and vitamin e for treatment of mild to moderately photodamaged skin', year: 2014, kind: 'open', journal: 'J Drugs Dermatol' },
  '25607907': { title: 'Anti-inflammatory activities of colloidal oatmeal (Avena sativa) contribute to the effectiveness of oats in treatment of itch associated with dry, irritated skin', year: 2015, kind: 'open', n: 29, journal: 'J Drugs Dermatol' },
  '25610348': { title: 'Topical microemulsion containing Punica granatum extract: its control over skin erythema and melanin in healthy Asian subjects', year: 2014, kind: 'controlled', n: 11, journal: 'Postepy Dermatol Alergol', doi: '10.5114/pdia.2014.47117' },
  '25648593': { title: 'Production and characterization of cosmetic nanoemulsions containing Opuntia ficus-indica (L.) mill extract as moisturizing agent', year: 2015, kind: 'controlled', journal: 'Molecules', doi: '10.3390/molecules20022492' },
  '25673976': { title: 'The effect of dietary and/or cosmetic argan oil on postmenopausal skin elasticity', year: 2015, kind: 'open', n: 60, journal: 'Clin Interv Aging', doi: '10.2147/CIA.S71684' },
  '25802513': { title: 'Epidermal permeability barrier in the treatment of keratosis pilaris', year: 2015, kind: 'rct', journal: 'Dermatol Res Pract', doi: '10.1155/2015/205012' },
  '25842469': { title: 'Rosemary oil vs minoxidil 2% for the treatment of androgenetic alopecia: a randomized comparative trial', year: 2015, kind: 'rct', journal: 'Skinmed' },
  '25851453': { title: 'Use of a urea, arginine and carnosine cream versus a standard emollient glycerol cream for treatment of severe xerosis of the feet in patients with type 2 diabetes: a randomized, 8 month, assessor-blinded, controlled trial', year: 2015, kind: 'rct', n: 50, journal: 'Curr Med Res Opin', doi: '10.1185/03007995.2015.1037731' },
  '25867599': { title: 'Efficacy and Safety of Enzyme-Modified Panax ginseng for Anti-Wrinkle Therapy in Healthy Skin: A Single-Center, Randomized, Double-Blind, Placebo-Controlled Study', year: 2015, kind: 'rct', n: 23, journal: 'Rejuvenation Res', doi: '10.1089/rej.2015.1660' },
  '25914553': { title: 'A dermocosmetic containing bakuchiol, Ginkgo biloba extract and mannitol improves the efficacy of adapalene in patients with acne vulgaris: result from a controlled randomized trial', year: 2015, kind: 'rct', n: 111, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S81691' },
  '25925959': { title: 'Topical adenosine increases thick hair ratio in Japanese men with androgenetic alopecia', year: 2015, kind: 'rct', n: 102, journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12235' },
  '26080458': { title: 'Efficacy of Topical Application of Emu Oil on Areola Skin Barrier in Breastfeeding Women', year: 2016, kind: 'open', n: 70, journal: 'J Evid Based Complementary Altern Med', doi: '10.1177/2156587215588653' },
  '26137233': { title: 'Topical application of a cleanser containing extracts of Diospyros kaki folium, Polygonum cuspidatum and Castanea crenata var. dulcis reduces skin oil content and pore size in human skin', year: 2015, kind: 'controlled', n: 23, journal: 'Biomed Rep', doi: '10.3892/br.2015.435' },
  '26203268': { title: 'In vitro antioxidant, collagenase inhibition, and in vivo anti-wrinkle effects of combined formulation containing Punica granatum, Ginkgo biloba, Ficus carica, and Morus alba fruits extract', year: 2015, kind: 'controlled', n: 21, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S80906' },
  '26453439': { title: 'Improvement of androgenetic alopecia with topical Sophora flavescens Aiton extract, and identification of the two active compounds in the extract that stimulate proliferation of human hair keratinocytes', year: 2016, kind: 'rct', journal: 'Clin Exp Dermatol', doi: '10.1111/ced.12753' },
  '26528587': { title: 'Safety and efficacy of Sclerocarya birrea (A.Rich.) Hochst (Marula) oil: A clinical perspective', year: 2015, kind: 'open', n: 20, journal: 'J Ethnopharmacol', doi: '10.1016/j.jep.2015.10.037' },
  '26654776': { title: 'β-Glucan-based cream (containing pleuran isolated from pleurotus ostreatus) in supportive treatment of mild-to-moderate atopic dermatitis', year: 2016, kind: 'open', n: 105, journal: 'J Dermatolog Treat', doi: '10.3109/09546634.2015.1117565' },
  '26786567': { title: 'Dermatologic evaluation of cosmetic formulations containing Chrysanthemum indicum extract', year: 2016, kind: 'controlled', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12211' },
  '26805417': { title: 'Effective treatment for sensitive skin: 4-t-butylcyclohexanol and licochalcone A', year: 2016, kind: 'rct', journal: 'J Eur Acad Dermatol Venereol', doi: '10.1111/jdv.13529' },
  '26831423': { title: 'Comparing the effects of Bentonite & Calendula on the improvement of infantile diaper dermatitis: A randomized controlled trial', year: 2015, kind: 'rct', journal: 'Indian J Med Res', doi: '10.4103/0971-5916.174567' },
  '26832428': { title: 'Randomised controlled trial of topical kanuka honey for the treatment of acne', year: 2016, kind: 'rct', n: 136, journal: 'BMJ Open', doi: '10.1136/bmjopen-2015-009448' },
  '26833454': { title: 'Combined use of two formulations containing diacetyl boldine, TGF-β1 biomimetic oligopeptide-68 with other hypopigmenting/exfoliating agents and sunscreen provides effective and convenient treatment for facial melasma. Either is equal to or is better than 4% hydroquinone on normal skin', year: 2016, kind: 'open', n: 38, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12201' },
  '27013898': { title: 'Soothing and anti-itch effect of quercetin phytosome in human subjects: a single-blind study', year: 2016, kind: 'controlled', n: 30, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S98890' },
  '27161285': { title: 'Cichorium intybus root extract: A "vitamin D-like" active ingredient to improve skin barrier function', year: 2017, kind: 'rct', n: 50, journal: 'J Dermatolog Treat', doi: '10.1080/09546634.2016.1178695' },
  '27168678': { title: 'Moisturizing and Antiinflammatory Properties of Cosmetic Formulations Containing Centella asiatica Extract', year: 2016, kind: 'controlled', n: 25, journal: 'Indian J Pharm Sci', doi: '10.4103/0250-474x.180247' },
  '27213821': { title: 'Effects of Turmeric (Curcuma longa) on Skin Health: A Systematic Review of the Clinical Evidence', year: 2016, kind: 'review', journal: 'Phytother Res', doi: '10.1002/ptr.5640' },
  '27220601': { title: 'Biological effects of rutin on skin aging', year: 2016, kind: 'rct', n: 40, journal: 'Int J Mol Med', doi: '10.3892/ijmm.2016.2604' },
  '27272074': { title: 'Colloidal Oatmeal (Avena Sativa) Improves Skin Barrier Through Multi-Therapy Activity', year: 2016, kind: 'open', n: 50, journal: 'J Drugs Dermatol' },
  '27279007': { title: 'Apigenin inhibits UVA-induced cytotoxicity in vitro and prevents signs of skin aging in vivo', year: 2016, kind: 'rct', journal: 'Int J Mol Med', doi: '10.3892/ijmm.2016.2626' },
  '27312122': { title: 'Zeaxanthin-based dietary supplement and topical serum improve hydration and reduce wrinkle count in female subjects', year: 2016, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12226' },
  '27332694': { title: 'Tensile properties and contours of aging facial skin. A controlled double-blind comparative study of the effects of retinol, melibiose-lactose and their association', year: 1998, kind: 'rct', n: 120, journal: 'Skin Res Technol', doi: '10.1111/j.1600-0846.1998.tb00116.x' },
  '27349297': { title: 'Effects of Locally Applied Glycerol and Xylitol on the Hydration, Barrier Function and Morphological Parameters of the Skin', year: 2017, kind: 'controlled', n: 12, journal: 'Acta Derm Venereol', doi: '10.2340/00015555-2493' },
  '27446338': { title: 'Instrumental evaluation of anti-aging effects of cosmetic formulations containing palmitoyl peptides, Silybum marianum seed oil, vitamin E and other functional ingredients on aged human skin', year: 2016, kind: 'open', n: 20, journal: 'Exp Ther Med', doi: '10.3892/etm.2016.3447' },
  '27660477': { title: 'Effect of the multifunctional cosmetic ingredient sphinganine on hair loss in males and females with diffuse hair reduction', year: 2016, kind: 'controlled', journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S109775' },
  '27756097': { title: 'Assessment of Combined Ascorbyl Palmitate (AP) and Sodium Ascorbyl Phosphate (SAP) on Facial Skin Sebum Control in Female Healthy Volunteers', year: 2017, kind: 'controlled', n: 11, journal: 'Drug Res (Stuttg)', doi: '10.1055/s-0042-118171' },
  '27778274': { title: 'Moisturizing effect of serine-loaded solid lipid nanoparticles and polysaccharide-rich extract of root Phragmites communis incorporated in hydrogel bases', year: 2017, kind: 'controlled', journal: 'Arch Pharm Res', doi: '10.1007/s12272-016-0846-1' },
  '27892633': { title: 'Dihydroavenanthramide D inhibits mast cell degranulation and exhibits anti-inflammatory effects through the activation of neurokinin-1 receptor', year: 2017, kind: 'lab', journal: 'Exp Dermatol', doi: '10.1111/exd.13265' },
  '28163113': { title: 'The estimation of the traditionally used yarrow (Achillea millefolium L. Asteraceae) oil extracts with anti-inflamatory potential in topical application', year: 2017, kind: 'rct', journal: 'J Ethnopharmacol', doi: '10.1016/j.jep.2017.02.002' },
  '28250779': { title: 'A comparison of the effect of certain inorganic salts on suppression acute skin irritation by human biometric assay: A randomized, double-blind clinical trial', year: 2016, kind: 'rct', n: 32, journal: 'J Res Med Sci', doi: '10.4103/1735-1995.193174' },
  '28271540': { title: 'Prevention of Flares in Children with Atopic Dermatitis with Regular Use of an Emollient Containing Glycerol and Paraffin: A Randomized Controlled Study', year: 2017, kind: 'rct', n: 335, journal: 'Pediatr Dermatol', doi: '10.1111/pde.13113' },
  '28280300': { title: 'Improvement of skin condition in striae distensae: development, characterization and clinical efficacy of a cosmetic product containing Punica granatum seed oil and Croton lechleri resin extract', year: 2017, kind: 'open', journal: 'Drug Des Devel Ther', doi: '10.2147/DDDT.S128470' },
  '28371078': { title: 'Efficacy of an emollient containing diethylene glycol/dilinoleic acid copolymer for the treatment of dry skin and pruritus in patients with senile xerosis', year: 2017, kind: 'rct', n: 50, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12332' },
  '28400287': { title: 'Anti-inflammatory and vasoconstrictive properties of Potentilla erecta - A traditional medicinal plant from the northern hemisphere', year: 2017, kind: 'controlled', journal: 'J Ethnopharmacol', doi: '10.1016/j.jep.2017.03.058' },
  '28543784': { title: 'Improvement of hydration and epidermal barrier function in human skin by a novel compound isosorbide dicaprylate', year: 2017, kind: 'controlled', journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12405' },
  '28574180': { title: 'Topical equol preparation improves structural and molecular skin parameters', year: 2017, kind: 'rct', n: 64, journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12408' },
  '28610718': { title: 'Echinacea purpurea-derived alkylamides exhibit potent anti-inflammatory effects and alleviate clinical symptoms of atopic eczema', year: 2017, kind: 'rct', journal: 'J Dermatol Sci', doi: '10.1016/j.jdermsci.2017.05.015' },
  '28677237': { title: 'Superiority of a vitamin B12-barrier cream compared with standard glycerol-petrolatum-based emollient cream in the treatment of atopic dermatitis: A randomized, left-to-right comparative trial', year: 2017, kind: 'rct', n: 22, journal: 'Dermatol Ther', doi: '10.1111/dth.12523' },
  '28686779': { title: 'Efficacy and Tolerability of a Cosmetic Skin Care Product With Trans-4-t-butylcyclohexanol and Licochalcone A in Subjects With Sensitive Skin Prone to Redness and Rosacea', year: 2017, kind: 'open', n: 1221, journal: 'J Drugs Dermatol' },
  '29055953': { title: 'An Open-Label Randomized Multicenter Study Assessing the Noninferiority of a Caffeine-Based Topical Liquid 0.2% versus Minoxidil 5% Solution in Male Androgenetic Alopecia', year: 2017, kind: 'rct', n: 210, journal: 'Skin Pharmacol Physiol', doi: '10.1159/000481141' },
  '29154073': { title: 'A new topical treatment of atopic dermatitis in pediatric patients based on Ficus carica L. (Fig): A randomized, placebo-controlled clinical trial', year: 2017, kind: 'rct', n: 45, journal: 'Complement Ther Med', doi: '10.1016/j.ctim.2017.10.003' },
  '29181960': { title: 'A starch, glycyrretinic, zinc oxide and bisabolol based cream in the treatment of chronic mild-to-moderate atopic dermatitis in children: a three-center, assessor blinded trial', year: 2017, kind: 'open', n: 30, journal: 'Minerva Pediatr', doi: '10.23736/S0026-4946.17.05015-0' },
  '29282180': { title: 'Safety and Antipruritic Efficacy of a Menthol-Containing Moisturizing Cream', year: 2017, kind: 'open', n: 60, journal: 'Skinmed' },
  '29318715': { title: 'Comparative evaluation of skin moisture after topical application of 10% and 30% lactobionic acid', year: 2018, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12485' },
  '29363259': { title: 'Comparative efficacy of two anti-aging products containing retinyl palmitate in healthy human volunteers', year: 2018, kind: 'open', n: 11, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12500' },
  '29394016': { title: 'Development and clinical evaluation of green tea hair tonic for greasy scalp treatment', year: 2016, kind: 'open', n: 20, journal: 'J Cosmet Sci' },
  '29411520': { title: 'Randomized investigator-blinded comparative study of moisturizer containing 4-t-butylcyclohexanol and licochalcone A versus 0.02% triamcinolone acetonide cream in facial dermatitis', year: 2018, kind: 'rct', n: 80, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12499' },
  '29885168': { title: 'The myrtus communis L. solution versus ketoconazole shampoo in treatment of dandruff: A double blinded randomized clinical trial', year: 2018, kind: 'rct', n: 90, journal: 'J Pak Med Assoc' },
  '29947134': { title: 'Prospective, randomized, double-blind assessment of topical bakuchiol and retinol for facial photoageing', year: 2019, kind: 'rct', n: 44, journal: 'Br J Dermatol', doi: '10.1111/bjd.16918' },
  '30022595': { title: 'Effect of a botanical cleansing lotion on skin sebum and erythema of the face: A randomized controlled blinded half-side comparison', year: 2019, kind: 'rct', n: 21, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12680' },
  '30027612': { title: 'Antiaging efficacy of a retinaldehyde-based cream compared with glycolic acid peel sessions: A randomized controlled study', year: 2018, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12511' },
  '30173582': { title: 'Efficacy and safety of 2% supramolecular salicylic acid compared with 5% benzoyl peroxide/0.1% adapalene in the acne treatment: a randomized, split-face, open-label, single-center study', year: 2019, kind: 'rct', n: 31, journal: 'Cutan Ocul Toxicol', doi: '10.1080/15569527.2018.1518329' },
  '30199874': { title: 'Novel Facial Cream Containing Carnosine Inhibits Formation of Advanced Glycation End-Products in Human Skin', year: 2018, kind: 'lab', journal: 'Skin Pharmacol Physiol', doi: '10.1159/000492276' },
  '30203575': { title: 'Anti-inflammatory and antiradical effects of a 2% diosmin cream in a human skin organ culture as model', year: 2018, kind: 'lab', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12778' },
  '30233225': { title: 'Effects of dextran sulfate, 4-t-butylcyclohexanol, pongamia oil and hesperidin methyl chalcone on inflammatory and vascular responses implicated in rosacea', year: 2018, kind: 'lab', journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S168621' },
  '30485450': { title: 'Inhibitory effects of Sanguisorba officinalis root extract on HYBID (KIAA1199)-mediated hyaluronan degradation and skin wrinkling', year: 2019, kind: 'rct', n: 21, journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12505' },
  '30513536': { title: 'Effects of Topical Mandelic Acid Treatment on Facial Skin Viscoelasticity', year: 2018, kind: 'open', n: 24, journal: 'Facial Plast Surg', doi: '10.1055/s-0038-1676048' },
  '30538520': { title: 'Efficacy of hydrophilic or lipophilic emulsions containing Echinacea purpurea extract in treatment of different types of pruritus', year: 2018, kind: 'open', n: 55, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S172518' },
  '30551540': { title: 'HPLC profiling of Mimosa pudica polyphenols and their non-invasive biophysical investigations for anti-dermatoheliotic and skin reinstating potential', year: 2019, kind: 'rct', journal: 'Biomed Pharmacother', doi: '10.1016/j.biopha.2018.10.089' },
  '30587480': { title: 'Annona muricata extract containing pharmaceutical emulgels with and without penetration enhancer for depigmenting and antierythmic effects', year: 2018, kind: 'controlled', n: 26, journal: 'Pak J Pharm Sci' },
  '30588129': { title: 'Treatment of acne with a combination of propolis, tea tree oil, and Aloe vera compared to erythromycin cream: two double-blind investigations', year: 2018, kind: 'rct', n: 60, journal: 'Clin Pharmacol', doi: '10.2147/CPAA.S180474' },
  '30778667': { title: 'Whitening effect of L-ascorbate-2-phosphate trisodium salt on solar lentigos', year: 2019, kind: 'controlled', n: 27, journal: 'Arch Dermatol Res', doi: '10.1007/s00403-019-01892-2' },
  '30825454': { title: 'Effective Tyrosinase Inhibition by Thiamidol Results in Significant Improvement of Mild to Moderate Melasma', year: 2019, kind: 'rct', journal: 'J Invest Dermatol', doi: '10.1016/j.jid.2019.02.013' },
  '30829206': { title: 'Investigation of antiaging and skin rejuvenation potential of phyto-constituents from Pyrus communis loaded topical emulgel', year: 2019, kind: 'rct', n: 13, journal: 'Pak J Pharm Sci' },
  '30945430': { title: 'Efficacy and safety of moisturizer containing 5% panthenol, madecassoside, and copper-zinc-manganese versus 0.02% triamcinolone acetonide cream in decreasing adverse reaction and downtime after ablative fractional carbon dioxide laser resurfacing: A split-face, double-blinded, randomized, controlled trial', year: 2019, kind: 'rct', n: 20, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12951' },
  '30987568': { title: 'Testing an Ectoin Containing Emollient for Atopic Dermatitis', year: 2019, kind: 'open', n: 30, journal: 'Curr Pediatr Rev', doi: '10.2174/1573396315666190415144244' },
  '30998422': { title: 'Clinical assessment of topical erythromycin gel with and without zinc acetate for treating mild-to-moderate acne vulgaris', year: 2020, kind: 'controlled', n: 102, journal: 'J Dermatolog Treat', doi: '10.1080/09546634.2019.1606394' },
  '31120541': { title: 'Clinical Efficacy of Oligofructans from Ophiopogon japonicus in Reducing Atopic Dermatitis Flare-ups in Caucasian Patients', year: 2019, kind: 'rct', n: 234, journal: 'Acta Derm Venereol', doi: '10.2340/00015555-3224' },
  '31141275': { title: 'Influence of hyper-harmonized fullerene water complex on collagen quality and skin function', year: 2020, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12999' },
  '31141852': { title: 'Effect of a Tranexamic Acid, Kojic Acid, and Niacinamide Containing Serum on Facial Dyschromia: A Clinical Evaluation', year: 2019, kind: 'controlled', journal: 'J Drugs Dermatol' },
  '31328306': { title: 'Apple cider vinegar soaks [0.5%] as a treatment for atopic dermatitis do not improve skin barrier integrity', year: 2019, kind: 'controlled', n: 22, journal: 'Pediatr Dermatol', doi: '10.1111/pde.13888' },
  '31347768': { title: 'A cleanser formulated with Tris (hydroxymethyl) aminomethane and l-arginine significantly improves facial acne in male Thai subjects', year: 2020, kind: 'rct', n: 34, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13087' },
  '31347777': { title: 'Efficacy of liposome-encapsulated 4-n-butylresorcinol and resveratrol cream in the treatment of melasma', year: 2020, kind: 'open', n: 21, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13080' },
  '31441999': { title: 'Evaluation of moisturizing and irritation potential of sacha inchi oil', year: 2020, kind: 'rct', n: 13, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13099' },
  '31444866': { title: 'Development of topical drug delivery system with Sphaeranthus indicus flower extract and its investigation on skin as a cosmeceutical product', year: 2020, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13108' },
  '31482633': { title: 'The effect of Zanthoxylum bungeanum maxim extract on crow\'s feet: A double-blind, split-face trial', year: 2019, kind: 'rct', n: 20, journal: 'Dermatol Ther', doi: '10.1111/dth.13079' },
  '31518087': { title: 'In vivo studies of resveratrol contained in cosmetic emulsions', year: 2019, kind: 'controlled', journal: 'Acta Biochim Pol', doi: '10.18388/abp.2019_2838' },
  '31532576': { title: 'Combined effects of glycerol and petrolatum in an emollient cream: A randomized, double-blind, crossover study in healthy volunteers with dry skin', year: 2020, kind: 'rct', n: 51, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13163' },
  '31541594': { title: 'A new proprietary gel containing glabridin, andrographolide, and apolactoferrin improves the appearance of epidermal melasma in adult women: A 6-month pilot, uncontrolled open-label study', year: 2020, kind: 'open', n: 40, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13161' },
  '31587493': { title: 'Acne treatment efficacy of intense pulsed light photodynamic therapy with topical licochalcone A, l-carnitine, and decanediol: A spilt-face, double-blind, randomized controlled trial', year: 2020, kind: 'rct', n: 29, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13178' },
  '31680410': { title: 'Assessment of changes in biophysical parameters by dermocosmetic emulgel loaded with Cinnamomum tamala extract: A split-faced and placebo-controlled study', year: 2020, kind: 'controlled', n: 13, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13198' },
  '31760846': { title: 'Effect of Cedar (Ziziphus spina-christi) topical solution in mild to moderate acne vulgaris: a randomized clinical study', year: 2021, kind: 'rct', n: 68, journal: 'J Dermatolog Treat', doi: '10.1080/09546634.2019.1692125' },
  '31957954': { title: 'Preparation and evaluation of anti-wrinkle cream containing saffron extract and avocado oil', year: 2020, kind: 'open', n: 20, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13284' },
  '31975502': { title: 'Anti-aging and brightening effects of a topical treatment containing vitamin C, vitamin E, and raspberry leaf cell culture extract: A split-face, randomized controlled trial', year: 2020, kind: 'controlled', n: 50, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13305' },
  '32089252': { title: 'Formulation and clinical evaluation of the standardized Litchi chinensis extract for skin hyperpigmentation and aging treatments', year: 2020, kind: 'rct', n: 29, journal: 'Ann Pharm Fr', doi: '10.1016/j.pharma.2020.01.004' },
  '32098197': { title: 'Anti-Aging Effects of Leontopodium alpinum (Edelweiss) Callus Culture Extract Through Transcriptome Profiling', year: 2020, kind: 'controlled', journal: 'Genes (Basel)', doi: '10.3390/genes11020230' },
  '32099438': { title: 'An Open-Label Single-Arm, Monocentric Study Assessing the Efficacy and Safety of Natural Pterostilbene (Pterocarpus marsupium) for Skin Brightening and Antiaging Effects', year: 2020, kind: 'open', n: 38, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S238358' },
  '32310680': { title: 'The Effects of a Standardized Extract of Centella asiatica on Postlaser Resurfacing Wound Healing on the Face: A Split-Face, Double-Blind, Randomized, Placebo-Controlled Trial', year: 2020, kind: 'rct', n: 30, journal: 'J Altern Complement Med', doi: '10.1089/acm.2019.0325' },
  '32333467': { title: 'Efficacy of olive leaf extract-containing cream for facial rejuvenation: A pilot study', year: 2020, kind: 'open', n: 36, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13457' },
  '32369655': { title: 'Randomized double-blind vehicle controlled study of the effects of topical acetyl zingerone on photoaging', year: 2021, kind: 'rct', n: 31, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13464' },
  '32390309': { title: 'A retrospective assessment and comparison of the effectiveness of benzoyl peroxide; the combination of topical niacinamide, gallic acid, and lauric acid; and the combination of benzoyl peroxide and erythromycin in acne vulgaris', year: 2020, kind: 'rct', n: 90, journal: 'Dermatol Ther', doi: '10.1111/dth.13534' },
  '32484623': { title: 'Effects of Colloidal Oatmeal Topical Atopic Dermatitis Cream on Skin Microbiome and Skin Barrier Properties', year: 2020, kind: 'rct', n: 61, journal: 'J Drugs Dermatol' },
  '32535351': { title: 'Ammonium glycyrrhizate skin delivery from ultradeformable liposomes: A novel use as an anti-inflammatory agent in topical drug delivery', year: 2020, kind: 'controlled', journal: 'Colloids Surf B Biointerfaces', doi: '10.1016/j.colsurfb.2020.111152' },
  '32588531': { title: 'New topical tranexamic acid derivative for the improvement of hyperpigmentation and inflammation in the sun-damaged skin', year: 2021, kind: 'open', n: 35, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13545' },
  '32609563': { title: 'Rose Petal Extract (Rosa gallica) Exerts Skin Whitening and Anti-Skin Wrinkle Effects', year: 2020, kind: 'open', journal: 'J Med Food', doi: '10.1089/jmf.2020.4705' },
  '32697476': { title: 'The Effect of Sunflower Seed and Almond Oil on Preterm Infant Skin: A Randomized Controlled Trial', year: 2020, kind: 'rct', n: 90, journal: 'Adv Skin Wound Care', doi: '10.1097/01.ASW.0000672500.18525.2e' },
  '32812270': { title: 'The effects of green tea on acne vulgaris: A systematic review and meta-analysis of randomized clinical trials', year: 2021, kind: 'review', n: 247, journal: 'Phytother Res', doi: '10.1002/ptr.6809' },
  '32812663': { title: 'In vivo anti-ageing activity of cream containing niosomes loaded with purple glutinous rice (Oryza sativa Linn.) extract', year: 2020, kind: 'open', n: 20, journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12658' },
  '32965030': { title: 'Efficacy of topical Calendula officinalis on prevalence of radiation-induced dermatitis: A randomised controlled trial', year: 2021, kind: 'rct', n: 81, journal: 'Australas J Dermatol', doi: '10.1111/ajd.13434' },
  '32983333': { title: 'Efficacy and Tolerability of Topical Nicotinamide Plus Antibacterial Adhesive Agents and Zinc-Pyrrolidone Carboxylic Acid Versus Placebo as an Adjuvant Treatment for Moderate Acne Vulgaris in Indonesia: A Multicenter, Double-blind, Randomized, Controlled Trial', year: 2020, kind: 'rct', n: 140, journal: 'J Clin Aesthet Dermatol' },
  '32985076': { title: 'A novel skin brightening topical technology', year: 2020, kind: 'open', n: 42, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13741' },
  '33034099': { title: 'Effect of topical marshmallow (Althaea officinalis) on atopic dermatitis in children: A pilot double-blind active-controlled clinical trial of an in-silico-analyzed phytomedicine', year: 2021, kind: 'rct', journal: 'Phytother Res', doi: '10.1002/ptr.6899' },
  '33034949': { title: 'Evidence-based topical treatments (azelaic acid, salicylic acid, nicotinamide, sulfur, zinc, and fruit acid) for acne: an abridged version of a Cochrane systematic review', year: 2020, kind: 'review', n: 3880, journal: 'J Evid Based Med', doi: '10.1111/jebm.12411' },
  '33100212': { title: 'Efficacy of Short Term Topical Malva Sylvestris L. Cream in Pediatric Patients with Atopic Dermatitis: A Randomized Double-Blind Placebo-Controlled Clinical Trial', year: 2021, kind: 'rct', n: 51, journal: 'Endocr Metab Immune Disord Drug Targets', doi: '10.2174/1871530320666201023125411' },
  '33103342': { title: 'A serum containing vitamins C & E and a matrix-repair tripeptide reduces facial signs of aging as evidenced by Primos® analysis and frequently repeated auto-perception', year: 2020, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13770' },
  '33150170': { title: 'A Double-Blinded, Randomized, Vehicle-Controlled Study of the Efficacy of Moisturizer Containing Licochalcone A, Decanediol, L-Carnitine, and Salicylic Acid for Prevention of Acne Relapse in Asian Population', year: 2020, kind: 'rct', n: 50, journal: 'Biomed Res Int', doi: '10.1155/2020/2857812' },
  '33151615': { title: 'A double-blind, placebo-controlled randomized trial of skin-lightening cream containing lycopene and wheat bran extract on melasma', year: 2021, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13799' },
  '33169920': { title: 'A new phytocosmetic preparation from Thymus vulgaris stimulates adipogenesis and controls skin aging process: In vitro studies and topical effects in a double-blind placebo-controlled clinical trial', year: 2021, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13818' },
  '33408898': { title: 'The Effects of Myrtle (Myrtus communis) and Clindamycin Topical Solution in the Treatment of Mild to Moderate Acne Vulgaris: A Comparative Split-Face Study', year: 2020, kind: 'controlled', n: 48, journal: 'J Pharmacopuncture', doi: '10.3831/KPI.2020.23.4.220' },
  '33413787': { title: 'Efficacy and Safety of Centella Asiatica (L.) Urb. on Wrinkles: A Systematic Review of Published Data and Network Meta-Analysis', year: 2020, kind: 'review', n: 172, journal: 'J Cosmet Sci' },
  '33458927': { title: 'Effect of glycolic acid, phytic acid, soothing complex containing Emulsion on Hyperpigmentation and skin luminosity: A clinical evaluation', year: 2021, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13950' },
  '33544448': { title: 'Pumpkin seed oil vs. minoxidil 5% topical foam for the treatment of female pattern hair loss: A randomized comparative trial', year: 2021, kind: 'rct', n: 60, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13976' },
  '33559186': { title: 'Effective reduction of post-inflammatory hyperpigmentation with the tyrosinase inhibitor isobutylamido-thiazolyl-resorcinol (Thiamidol)', year: 2021, kind: 'controlled', journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12694' },
  '33569865': { title: 'The efficacy and safety of multilamellar vesicle containing retinaldehyde: A double-blinded, randomized, split-face controlled study', year: 2021, kind: 'rct', n: 23, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13993' },
  '33938432': { title: 'The Effectiveness of Galactomyces Ferment Filtrate, Dexpanthenol, and Centella Asiatica Combination Serum in the Treatment of Post-Acne Hyperpigmentation in Subjects with Skin of Color', year: 2021, kind: 'rct', n: 51, journal: 'Skinmed' },
  '33984185': { title: 'A daily regimen of a ceramide-dominant moisturizing cream and cleanser restores the skin permeability barrier in adults with moderate eczema: A randomized trial', year: 2021, kind: 'rct', journal: 'Dermatol Ther', doi: '10.1111/dth.14970' },
  '33988887': { title: 'Efficacy and safety of topical isobutylamido thiazolyl resorcinol (Thiamidol) vs. 4% hydroquinone cream for facial melasma: an evaluator-blinded, randomized controlled trial', year: 2021, kind: 'rct', n: 50, journal: 'J Eur Acad Dermatol Venereol', doi: '10.1111/jdv.17344' },
  '34121304': { title: 'Virgin coconut oil as prophylactic therapy against alcohol damage on skin in COVID times', year: 2021, kind: 'open', n: 60, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.14258' },
  '34132024': { title: 'The effectiveness of Cyperus rotundus essential oil in reducing the side effects of laser hair removal', year: 2022, kind: 'rct', n: 153, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.14301' },
  '34214362': { title: 'Role of Centella asiatica and ceramide in skin barrier improvement: a double blind clinical trial of Indonesian batik workers', year: 2021, kind: 'rct', journal: 'J Basic Clin Physiol Pharmacol', doi: '10.1515/jbcpp-2020-0510' },
  '34297422': { title: '\'All-natural\' anti-wrinkle emulsion serum with Acmella oleracea extract: A design of experiments (DoE) formulation approach, rheology and in vivo skin performance/efficacy evaluation', year: 2021, kind: 'open', journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12726' },
  '34618367': { title: 'Topical Cyperus rotundus essential oil for treatment of axillary hyperpigmentation: a randomized, double-blind, active- and placebo-controlled study', year: 2022, kind: 'rct', n: 153, journal: 'Clin Exp Dermatol', doi: '10.1111/ced.14959' },
  '34644769': { title: 'Effects of dipotassium glycyrrhizinate on wound healing', year: 2021, kind: 'lab', journal: 'Acta Cir Bras', doi: '10.1590/ACB360801' },
  '34683927': { title: 'Development, Characterization, and Clinical Investigation of a New Topical Emulsion System Containing a Castanea sativa Spiny Burs Active Extract', year: 2021, kind: 'controlled', journal: 'Pharmaceutics', doi: '10.3390/pharmaceutics13101634' },
  '34771112': { title: 'Propanediol (and) Caprylic Acid (and) Xylitol as a New Single Topical Active Ingredient against Acne: In Vitro and In Vivo Efficacy Assays', year: 2021, kind: 'open', journal: 'Molecules', doi: '10.3390/molecules26216704' },
  '34910367': { title: 'Evaluation of the anti-wrinkle effect of a lipophilic pro-vitamin C derivative, tetra-isopalmitoyl ascorbic acid', year: 2022, kind: 'rct', n: 69, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.14604' },
  '34965006': { title: 'Effect of green tea extract loaded chitosan microparticles on facial skin: A split-face, double-blind, randomized placebo-controlled study', year: 2022, kind: 'rct', n: 29, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.14707' },
  '34980969': { title: 'Evidence for the Efficacy of Over-the-counter Vitamin A Cosmetic Products in the Improvement of Facial Skin Aging: A Systematic Review', year: 2021, kind: 'review', journal: 'J Clin Aesthet Dermatol' },
  '35268636': { title: 'In Vitro and In Vivo Regulation of SRD5A mRNA Expression of Supercritical Carbon Dioxide Extract from Asparagus racemosus Willd. Root as Anti-Sebum and Pore-Minimizing Active Ingredients', year: 2022, kind: 'open', journal: 'Molecules', doi: '10.3390/molecules27051535' },
  '35279940': { title: 'Saccharide isomerate ameliorates cosmetic scalp conditions in a Chinese study population', year: 2023, kind: 'controlled', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.14913' },
  '35337147': { title: 'The Anti-Inflammatory Effect of Humulus lupulus Extract In Vivo Depends on the Galenic System of the Topical Formulation', year: 2022, kind: 'rct', n: 40, journal: 'Pharmaceuticals (Basel)', doi: '10.3390/ph15030350' },
  '35455861': { title: 'The Effects of Green Tea (Camellia sinensis), Bamboo Extract (Bambusa vulgaris) and Lactic Acid on Sebum Production in Young Women with Acne Vulgaris Using Sonophoresis Treatment', year: 2022, kind: 'controlled', n: 60, journal: 'Healthcare (Basel)', doi: '10.3390/healthcare10040684' },
  '35460310': { title: 'Anti-wrinkle properties of Angelica gigas Nakai root extracts using mineral-rich water', year: 2023, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15017' },
  '35478377': { title: 'Development, characterization, and clinical investigation of Spinacia oleracea-based ultra-high pressure homogenized emulsion system for facial physiological parameters', year: 2022, kind: 'open', n: 13, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15024' },
  '35486440': { title: 'Ferulic acid - A novel topical agent in reducing signs of photoaging', year: 2022, kind: 'open', n: 20, journal: 'Dermatol Ther', doi: '10.1111/dth.15543' },
  '35668682': { title: 'Cosmetic Formulations with Melaleuca alternifolia Essential Oil for the Improvement of Photoaged Skin: A Double-Blind, Randomized, Placebo-Controlled Clinical Study', year: 2023, kind: 'rct', n: 40, journal: 'Photochem Photobiol', doi: '10.1111/php.13660' },
  '35713012': { title: 'Effects of a grapeseed oil (Vitis vinifera L.) loaded dermocosmetic nanoemulgel on biophysical parameters of facial skin: A split-face, blinded, placebo-controlled study', year: 2022, kind: 'rct', n: 15, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15161' },
  '35778882': { title: 'Effect of facial application of essence containing royal jelly extract on stratum corneum moisture content: A placebo-controlled, double-blind, parallel-group study', year: 2022, kind: 'rct', n: 35, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15168' },
  '36136047': { title: 'Formulation and characterization of Anacyclus Pyrethrum Emulgels and its in vitro and in vivo evaluation as cosmeceutical product', year: 2022, kind: 'controlled', n: 13, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15404' },
  '36283632': { title: 'Topical lycopene emulgel significantly improves biophysical parameters of human skin', year: 2022, kind: 'controlled', journal: 'Eur J Pharm Biopharm', doi: '10.1016/j.ejpb.2022.10.016' },
  '36294402': { title: 'A Split Face Comparative Study to Evaluate the Efficacy of 40% Pyruvic Acid vs. Microdermabrasion with 40% Pyruvic Acid on Biomechanical Skin Parameters in the Treatment of Acne Vulgaris', year: 2022, kind: 'open', n: 14, journal: 'J Clin Med', doi: '10.3390/jcm11206079' },
  '36502500': { title: 'Prospective, randomized, double-blind clinical study of split-body comparison of topical hydroquinone and hexylresorcinol for skin pigment appearance', year: 2023, kind: 'rct', n: 32, journal: 'Arch Dermatol Res', doi: '10.1007/s00403-022-02514-0' },
  '36718832': { title: 'Profiling of phytochemicals using LC-ESI-MS2 , in vitro, in vivo characterization and cosmeceutical effects of Alpinia galanga (wild) extract loaded emulgel', year: 2023, kind: 'open', n: 13, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15623' },
  '36729399': { title: 'The usefulness of a dermocosmetic containing Myrtus communis extract and azelaic acid for maintenance phase of adult female acne: Results from a randomized exploratory investigator-blinded comparative study', year: 2023, kind: 'rct', n: 53, journal: 'J Eur Acad Dermatol Venereol', doi: '10.1111/jdv.18795' },
  '36762391': { title: 'The synergistic effect of retinyl propionate and hydroxypinacolone retinoate on skin aging', year: 2023, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15662' },
  '36769815': { title: 'Significant Reversal of Facial Wrinkle, Pigmented Spot and Roughness by Daily Application of Galactomyces Ferment Filtrate-Containing Skin Products for 12 Months-An 11-Year Longitudinal Skin Aging Rejuvenation Study', year: 2023, kind: 'open', n: 86, journal: 'J Clin Med', doi: '10.3390/jcm12031168' },
  '36902379': { title: 'Gardenia jasminoides Extract, with a Melatonin-like Activity, Protects against Digital Stress and Reverses Signs of Aging', year: 2023, kind: 'controlled', journal: 'Int J Mol Sci', doi: '10.3390/ijms24054948' },
  '36937128': { title: 'A Study of Efficacy and Safety of Ashwagandha (Withania somnifera) Lotion on Facial Skin in Photoaged Healthy Adults', year: 2023, kind: 'rct', n: 56, journal: 'Cureus', doi: '10.7759/cureus.36168' },
  '37033604': { title: 'Efficacy and safety of Melaleuca alternifolia (tea tree) oil for human health-A systematic review of randomized controlled trials', year: 2023, kind: 'review', journal: 'Front Pharmacol', doi: '10.3389/fphar.2023.1116077' },
  '37098775': { title: 'Selenium Disulfide-based shampoo applied for 4 weeks significantly improves dandruff and seborrheic dermatitis', year: 2023, kind: 'open', journal: 'Eur J Dermatol', doi: '10.1684/ejd.2023.4402' },
  '37128827': { title: 'Efficacy of topical vitamin C in melasma and photoaging: A systematic review', year: 2023, kind: 'review', n: 139, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15748' },
  '37194909': { title: 'Efficacy of anti-sebum moisturizing cream containing 2% l-carnitine and 5% epigallocatechin gallate in seborrhea: A randomized clinical trial', year: 2023, kind: 'rct', n: 90, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15816' },
  '37235713': { title: 'The effect of Salix alba L. bark extract on dark circles in vitro and in vivo', year: 2023, kind: 'open', n: 29, journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12873' },
  '37365865': { title: 'In vitro, ex vivo and clinical approaches to evaluate the potential effect of Gentiana lutea extract on skin', year: 2023, kind: 'controlled', n: 22, journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12878' },
  '37550898': { title: 'A systematic review to evaluate the efficacy of azelaic acid in the management of acne, rosacea, melasma and skin aging', year: 2023, kind: 'review', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15923' },
  '37608511': { title: 'A clinical evaluation of the efficacy and tolerability of a novel topical antioxidant formulation featuring vitamin C, astaxanthin, and fermented turmeric', year: 2023, kind: 'open', n: 32, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15967' },
  '37699769': { title: 'Effects of 1,3-propanediol associated, or not, with butylene glycol and/or glycerol on skin hydration and skin barrier function', year: 2024, kind: 'controlled', n: 30, journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12911' },
  '37767337': { title: 'Effects of a Postbiotic Saccharomyces and Lactobacillus Ferment Complex on the Scalp Microbiome of Chinese Women with Sensitive Scalp Syndrome', year: 2023, kind: 'open', journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S415787' },
  '37792331': { title: 'Topical Ectoin Versus Topical Dexpanthenol for Managing Acute Radiodermatitis Associated With Breast Cancer Radiotherapy: A Randomized Double-Blind Study', year: 2023, kind: 'rct', n: 50, journal: 'Dermatitis', doi: '10.1089/derm.2023.0055' },
  '37927123': { title: 'Efficacy of castor oil cream in treating infraorbital hyperpigmentation: An exploratory single-arm clinical trial', year: 2024, kind: 'open', n: 25, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.16056' },
  '38006746': { title: 'Effects of Withania somnifera root extract serum application on hair health in healthy adults: A prospective, double-blind, randomized, parallel, placebo-controlled study', year: 2023, kind: 'rct', n: 61, journal: 'J Ayurveda Integr Med', doi: '10.1016/j.jaim.2023.100817' },
  '38021422': { title: 'Oral and Topical Administration of a Standardized Saw Palmetto Oil Reduces Hair Fall and Improves the Hair Growth in Androgenetic Alopecia Subjects - A 16-Week Randomized, Placebo-Controlled Study', year: 2023, kind: 'rct', n: 80, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S435795' },
  '38051837': { title: 'Topical Stabilized Super-Oxidized Hypochlorous Acid for Wound Healing in Hair Restoration Surgery: A Real-Time Usage-Controlled Trial Evaluating Safety, Efficacy, and Tolerability', year: 2023, kind: 'open', n: 35, journal: 'J Drugs Dermatol', doi: '10.36849/JDD.7172' },
  '38131920': { title: 'Gauging Quince Phytonutrients and Its 4% Emulgel Effect on Amplifying Facial Skin Moisturizing Potential', year: 2023, kind: 'controlled', n: 13, journal: 'Gels', doi: '10.3390/gels9120934' },
  '38185856': { title: 'Enzymatically modified isoquercitrin and its protective effects against photoaging: In-vitro and clinical studies', year: 2024, kind: 'open', n: 30, journal: 'Photochem Photobiol', doi: '10.1111/php.13891' },
  '38206153': { title: 'Evaluation of a Moisturizing Cream with 20% Urea for Keratosis Pilaris', year: 2024, kind: 'open', n: 30, journal: 'J Drugs Dermatol', doi: '10.36849/JDD.7806' },
  '38264189': { title: 'Effect of Dill (Anethum graveolens) Oil on Pruritus and Quality of Life of Hemodialysis Patients: A Randomized Double-Blind Three-Arm Controlled Trial', year: 2024, kind: 'rct', n: 106, journal: 'Evid Based Complement Alternat Med', doi: '10.1155/2024/3077603' },
  '38283017': { title: 'Efficacy of Oral, Topical, and Intradermal Tranexamic Acid in Patients with Melasma - A Meta-Analysis', year: 2024, kind: 'review', journal: 'Indian Dermatol Online J', doi: '10.4103/idoj.idoj_495_22' },
  '38408443': { title: 'Efficacy of Topical Palmitoylethanolamide (Levagen+) for the Management of Eczema Symptoms: A Double-Blind, Comparator-Controlled, Randomized Clinical Trial', year: 2023, kind: 'rct', n: 72, journal: 'Skin Pharmacol Physiol', doi: '10.1159/000536670' },
  '38564380': { title: 'Efficacy and Tolerability of Topical 0.1% Stabilized Bioactive Retinol for Photoaging: A Vehicle-Controlled Integrated Analysis', year: 2024, kind: 'controlled', n: 471, journal: 'J Drugs Dermatol', doi: '10.36849/JDD.8124' },
  '38564402': { title: 'Human Clinical Trials Using Topical Bakuchiol Formulations for the Treatment of Skin Disorders: A Systematic Review', year: 2024, kind: 'review', journal: 'J Drugs Dermatol', doi: '10.36849/JDD.7763' },
  '38590107': { title: '2% supramolecular salicylic acid hydrogel vs. adapaline gel in mild to moderate acne vulgaris treatment: A multicenter, randomized, evaluator-blind, parallel-controlled trial', year: 2024, kind: 'rct', n: 500, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.16238' },
  '38668218': { title: 'Clinical Efficacy in Skin Hydration and Reducing Wrinkles of Nanoemulsions Containing Macadamia integrifolia Seed Oil', year: 2024, kind: 'open', journal: 'Nanomaterials (Basel)', doi: '10.3390/nano14080724' },
  '38685700': { title: 'Topical application of retinyl propionate, 4 hexyl resorcinol, and niacinamide reverses molecular and clinical features of ageing', year: 2024, kind: 'controlled', journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12958' },
  '38774851': { title: 'Evaluation of the Effect of Artemisia Absinthium L. Eye-Cream on Infra-Orbital Dark Circle: A Randomized, Double-Blind, Placebo-Controlled Clinical Trial', year: 2023, kind: 'rct', n: 60, journal: 'Galen Med J', doi: '10.31661/gmj.v12i.2413' },
  '38791203': { title: 'Clinical Studies Using Topical Melatonin', year: 2024, kind: 'review', journal: 'Int J Mol Sci', doi: '10.3390/ijms25105167' },
  '38829483': { title: 'Effectiveness of topical hyaluronic acid of different molecular weights in xerosis cutis treatment in elderly: a double-blind, randomized controlled trial', year: 2024, kind: 'rct', n: 36, journal: 'Arch Dermatol Res', doi: '10.1007/s00403-024-03003-2' },
  '38831914': { title: 'Challenging the safety and efficacy of topically applied chlorogenic acid, apigenin, kaempferol, and naringenin by HET-CAM, HPLC-TBARS-EVSC, and laser Doppler flowmetry', year: 2024, kind: 'controlled', journal: 'Front Chem', doi: '10.3389/fchem.2024.1400881' },
  '38918942': { title: 'The effectiveness and safety of 3% tranexamic acid cream vs. 4% hydroquinone cream for mixed-type melasma in skin of color: a double-blind, split-face, randomized controlled trial', year: 2024, kind: 'rct', n: 20, journal: 'Acta Dermatovenerol Alp Pannonica Adriat' },
  '39049707': { title: 'Mentha piperita leaf extract suppresses the release of ATP from epidermal keratinocytes and reduces dermal thinning as well as wrinkle formation', year: 2024, kind: 'controlled', journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12996' },
  '39107974': { title: 'Holistic investigation of the anti-wrinkle and repair efficacy of a facial cream enriched with C-xyloside', year: 2024, kind: 'open', n: 49, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.16489' },
  '39237662': { title: 'Cocos nucifera and glycerine afterwork moisturizers for secondary prevention of hand dermatitis among fabric worker: a randomized, double-blind, cross over trial', year: 2024, kind: 'rct', journal: 'Sci Rep', doi: '10.1038/s41598-024-72010-0' },
  '39376788': { title: 'Efficacy and Safety of Nicotinamide 10%, Associated with Magnesium Ascorbyl Phosphate 5% and Hyaluronic Acid 5%, Compared to Hydroquinone 4% in Women with Facial Melasma: A Randomized, Double-Blind, Controlled Clinical Trial', year: 2024, kind: 'rct', n: 50, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S473224' },
  '39444151': { title: 'Glutathione as a skin-lightening agent and in melasma: a systematic review', year: 2025, kind: 'review', journal: 'Int J Dermatol', doi: '10.1111/ijd.17535' },
  '39496126': { title: 'Isobutylamido Thiazolyl Resorcinol (Thiamidol) for Combatting Hyperpigmentation: A Systematic Review of Clinical Studies', year: 2024, kind: 'review', journal: 'J Drugs Dermatol', doi: '10.36849/JDD.7985' },
  '39555866': { title: 'The Efficacy of Topical Cosmetic Containing Alpha-Arbutin 5% and Kojic Acid 2% Compared With Triple Combination Cream for the Treatment of Melasma: A Split-Face, Evaluator-Blinded Randomized Pilot Study', year: 2025, kind: 'rct', n: 30, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.16562' },
  '39731284': { title: 'Preparation and Evaluation of the Effectiveness of an Anti-Wrinkle Cream Containing Equisetum arvense and Soybean Extracts', year: 2025, kind: 'open', n: 15, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.16734' },
  '39769217': { title: 'Treatment with Ascorbyl Glucoside-Arginine Complex Ameliorates Solar Lentigos', year: 2024, kind: 'controlled', n: 27, journal: 'Int J Mol Sci', doi: '10.3390/ijms252413453' },
  '39830829': { title: 'A Topical Formulation Containing Macrocystis Pyrifera Ferment for Managing Barrier Damage After Mild-Moderate Skin Disruption from Cosmetic Dermatologic Procedures', year: 2025, kind: 'open', journal: 'J Clin Aesthet Dermatol' },
  '39861784': { title: 'Biotechnological Phytocomplex of Zanthoxylum piperitum (L.) DC. Enhances Collagen Biosynthesis In Vitro and Improves Skin Elasticity In Vivo', year: 2025, kind: 'open', journal: 'Pharmaceutics', doi: '10.3390/pharmaceutics17010138' },
  '39888701': { title: 'Lemon Balm (Melissa officinalis L.) Leaf Extract Promotes Endo180 Production in Dermal Fibroblasts and has Antiwrinkle Effect on Human Skin', year: 2025, kind: 'rct', n: 20, journal: 'Photodermatol Photoimmunol Photomed', doi: '10.1111/phpp.70006' },
  '40095547': { title: 'Influence of Lactobionic Acid on Hydration and Elasticity Parameters in Women Aged 30-40 and 50-60 Years in Comparison to Mandelic Acid', year: 2025, kind: 'controlled', n: 180, journal: 'J Clin Med', doi: '10.3390/jcm14051619' },
  '40109645': { title: 'Effect of topical treatment with urea in ichthyosis, atopic dermatitis, psoriasis, and other skin conditions-a systematic review', year: 2025, kind: 'review', journal: 'Ann Med Surg (Lond)', doi: '10.1097/MS9.0000000000002797' },
  '40145664': { title: 'Topical Curcumin for Prevention of Radiation-Induced Dermatitis: A Pilot Double‑Blind, Placebo‑Controlled Trial', year: 2025, kind: 'rct', n: 52, journal: 'Cancer Invest', doi: '10.1080/07357907.2025.2479542' },
  '40255950': { title: 'Evaluating the efficacy of Terminalia chebula Retz. 5% cream compared to hydroquinone 2% cream in the treatment of melasma', year: 2024, kind: 'rct', journal: 'Avicenna J Phytomed', doi: '10.22038/AJP.2024.23932' },
  '40538529': { title: 'Ferulic Acid Use for Skin Applications: A Systematic Review', year: 2025, kind: 'review', journal: 'J Clin Aesthet Dermatol' },
  '40586182': { title: 'Novel Cyclized Hexapeptide-9 Outperforms Retinol Against Skin Aging: A Randomized, Double-Blinded, Active- and Vehicle-Controlled Clinical Trial', year: 2025, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70290' },
  '40590148': { title: 'Effect of a New Skin-Lightening Cosmetic Containing Cordyceps Extract in the Treatment of Melasma: A Clinical Trial', year: 2025, kind: 'rct', n: 62, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70329' },
  '40656290': { title: 'Rosmagain™ as a Natural Therapeutic for Hair Regrowth and Scalp Health: A Double-Blind, Randomized, Three-Armed, Placebo-Controlled Clinical Trial', year: 2025, kind: 'rct', n: 90, journal: 'Cureus', doi: '10.7759/cureus.85906' },
  '40682399': { title: 'The Effectiveness and Safety of a Skin Care Product With Centella asiatica Leaf Extract, Ceramide NP, and Panthenol in Subjects With Sensitive Skin: A Prospective, Observational Study', year: 2025, kind: 'open', n: 88, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70324' },
  '40778007': { title: 'Managing Rosacea with Nanodiamond-zinc Oxide: Real-world Evidence for Reduction in Redness and Acne Lesions', year: 2025, kind: 'open', n: 35, journal: 'J Clin Aesthet Dermatol' },
  '40820949': { title: 'A Novel Approach Against Male Pattern Hair Loss With Topical Dimethylglycine Sodium Salt (DMG-Na) and Caffeine: Efficacy of a 24-Week, Double-Blind, Randomized, Placebo-Controlled Trial', year: 2025, kind: 'rct', n: 154, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70390' },
  '40867538': { title: 'Adenosine as an Active Ingredient in Topical Preparations Against Hair Loss: A Systematic Review and Meta-Analysis of Published Clinical Trials', year: 2025, kind: 'review', journal: 'Biomolecules', doi: '10.3390/biom15081093' },
  '41037526': { title: '1% Colloidal Oatmeal Cream/Baby Wash Regimen Improved Atopic Dermatitis in Pediatric Patients From First Use', year: 2025, kind: 'open', n: 31, journal: 'J Drugs Dermatol', doi: '10.36849/JDD.9095' },
  '41044024': { title: 'Comparative Efficacy of Topical Chitosan and Minoxidil in Hair Loss: A Controlled Study With Microneedling', year: 2026, kind: 'rct', n: 30, journal: 'J Craniofac Surg', doi: '10.1097/SCS.0000000000012051' },
  '41134061': { title: 'Effect of Protease-Treated Royal Jelly Extract on Facial Wrinkles: A Placebo-Controlled, Double-Blind, Parallel-Group Study', year: 2025, kind: 'rct', n: 70, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70503' },
  '41134387': { title: 'Efficacy and safety of combination cream of stimu-tex AS™ (spent grain wax, Argania Spinosa Kernel oil, Butyrospermum Parkii (shea butter) extract), and saccharide isomerate after fractional CO2 laser procedure: split-face, double blinded, randomized controlled trial', year: 2025, kind: 'rct', n: 20, journal: 'Lasers Med Sci', doi: '10.1007/s10103-025-04703-5' },
  '41182319': { title: 'Low-temperature extracted Portulaca oleracea L. as a functional ingredient in facial masks for photorejuvenation of sensitive skin', year: 2025, kind: 'rct', journal: 'Cutan Ocul Toxicol', doi: '10.1080/15569527.2025.2579937' },
  '41187241': { title: 'Caffeine Supplementation and Hair: A Systematic Review', year: 2025, kind: 'review', journal: 'J Drugs Dermatol', doi: '10.36849/JDD.8902' },
  '41211697': { title: 'A novel facial moisturizer containing Saccharide isomerate accelerates skin barrier restoration following intense pulsed light treatment: a randomized split-face study', year: 2025, kind: 'rct', n: 30, journal: 'J Dermatolog Treat', doi: '10.1080/09546634.2025.2585243' },
  '41222137': { title: 'Anti-Pruritic and Analgesic Effects of a Topical Formulation Containing Troxerutin: A Pilot Study', year: 2025, kind: 'open', n: 20, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70541' },
  '41277649': { title: 'Keratosis pilaris: a systematic review of the literature and strategies for optimal treatment', year: 2025, kind: 'review', journal: 'Eur J Dermatol', doi: '10.1684/ejd.2025.4951' },
  '41312593': { title: 'Enhancing Facial Rejuvenation Outcomes With a Novel Retinaldehyde-Based Cream: A Comparative Randomized Intra-Individual Study', year: 2025, kind: 'rct', n: 66, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70555' },
  '41315336': { title: 'Safety and efficacy of niosomal and conventional tranexamic acid/niacinamide vs. hydroquinone creams in melasma: A randomized, double-blind, case-controlled clinical trial', year: 2025, kind: 'rct', n: 99, journal: 'Sci Rep', doi: '10.1038/s41598-025-26693-8' },
  '41387498': { title: 'Apple oil as a source of ursolic acid for the treatment of hyperpigmentary disorders with molecular and clinical evaluation', year: 2025, kind: 'rct', n: 42, journal: 'Sci Rep', doi: '10.1038/s41598-025-29398-0' },
  '41424674': { title: 'Prospective, Randomized, Double-Blind Assessment of Supramolecular Bakuchiol and Terminalia Chebula Extract for Facial Photoaging in Chinese Sensitive Skin Population', year: 2025, kind: 'open', n: 34, journal: 'Health Sci Rep', doi: '10.1002/hsr2.71629' },
  '41439609': { title: 'An Innovative Formula for Keratosis Pilaris Treatment-A Randomized Controlled Study Based on the "Exfoliation-Dissolution-Repair" Concept', year: 2026, kind: 'rct', n: 60, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70605' },
  '41507660': { title: 'Development, Stability, and Clinical Efficacy of an Oil-in-Serum Formulation with Olive Extract Standardized in Hydroxytyrosol for Post-Inflammatory Hyperpigmentation Treatment', year: 2026, kind: 'open', journal: 'AAPS PharmSciTech', doi: '10.1208/s12249-025-03318-x' },
  '41562471': { title: 'A Randomized Controlled Trial of the Genistein Plus Bakuchiol and Vitamins (GEN+) Product for Male Facial Skin: Effects on Skin Appearance and Properties', year: 2026, kind: 'rct', n: 80, journal: 'Skin Res Technol', doi: '10.1111/srt.70310' },
  '41566113': { title: 'Efficacy and Tolerability of 0.2% Thiamidol Cream for Facial Hyperpigmentation: A Randomized, Double-Blind, and Vehicle-Controlled Study', year: 2026, kind: 'rct', n: 200, journal: 'Dermatol Ther (Heidelb)', doi: '10.1007/s13555-025-01649-y' },
  '41729119': { title: 'Comparative Evaluation of Topical Stabilized Retinaldehyde 0.1% vs. 0.05% on Skin Biophysical and Biomechanical Parameters', year: 2026, kind: 'open', n: 56, journal: 'Skin Res Technol', doi: '10.1111/srt.70326' },
  '41814138': { title: 'Impact of Ceramide Acyl Chain Length on Human Skin Barrier Recovery and Hydration', year: 2026, kind: 'controlled', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70795' },
  '41931685': { title: 'Beyond Efficacy: 0.6% Selenium Disulfide Shampoo Matches 2% Ketoconazole for Seborrheic Dermatitis with Superior Cosmesis', year: 2026, kind: 'rct', n: 87, journal: 'J Drugs Dermatol', doi: '10.36849/jdd.9476' },
  '42034839': { title: 'Epigenetic Skin Aging and Its Reversal to Improve Skin Longevity across Ethnicities and Phototypes Using a Dihydromyricetin-Containing Serum: Results from a Prospective, Single-Cohort Study', year: 2026, kind: 'open', n: 60, journal: 'Dermatol Ther (Heidelb)', doi: '10.1007/s13555-026-01764-4' },
  '42098589': { title: 'Efficacy and Safety of Melaleuca alternifolia (Tea Tree) Oil for Acne-A Systematic Review and Meta-Analysis', year: 2026, kind: 'review', n: 445, journal: 'Phytother Res', doi: '10.1002/ptr.70344' },
  '42175889': { title: 'Reduction of Ultraviolet- and Heat-Induced Aging Using Betulin-Loaded Arginine-Caprylate Self-Assembly: Randomized Double-Blind Clinical Trials', year: 2026, kind: 'rct', n: 12, journal: 'Skin Res Technol', doi: '10.1111/srt.70361' },
  '42505409': { title: 'Hyssopus officinalis L. (Lamiaceae) Cell Culture Extract Modulates Epidermal Lipid-Related and Differentiation Markers', year: 2026, kind: 'controlled', n: 10, journal: 'Cells', doi: '10.3390/cells15141300' },
  '42696337': { title: 'A Novel Moisturizer Formulated With Micronized Centella asiatica and Mandelic Acid Improves Mature, Crepey Skin', year: 2026, kind: 'open', journal: 'J Drugs Dermatol', doi: '10.36849/JDD.10191' },
  '42868105': { title: 'Effect of a Ceramide NP-Containing Moisturizer on Skin Barrier Function in Adults with Atopic Dermatitis: A Randomized, Double-Blind, Placebo-Controlled Study', year: 2026, kind: 'rct', n: 60, journal: 'Skin Pharmacol Physiol', doi: '10.1159/spp/aetag011' },
  '42876425': { title: 'Effectiveness and Safety of a Moisturizer Containing Centella Asiatica Extract, Ceramide NP, and Panthenol for Erythema and Skin Barrier in Erythematotelangiectatic Rosacea: A Randomized Controlled Trial Study', year: 2026, kind: 'rct', n: 75, journal: 'Skin Res Technol', doi: '10.1111/srt.70396' },
  '43047069': { title: 'Efficacy and Tolerability of a Multi-Targeted Anti-Acne Regimen Incorporating Salicylic Acid, Prebiotics, and Zinc PCA: A 30-Day Clinical Trial', year: 2026, kind: 'open', n: 20, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.71034' },
  '43047200': { title: 'Naringenin as a Multifunctional Ingredient Targeting Pathways Associated With Skin Inflammaging: Preclinical and Clinical Evidence', year: 2026, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.71167' },
  '43047307': { title: 'Prospective, Double-Blinded, Randomized Study of Topical Almond Oil and Tretinoin on the Appearance of Facial Wrinkles', year: 2026, kind: 'rct', n: 79, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.71279' },
  '43047310': { title: 'Clinical Evidence for Macrocystis pyrifera Ferment-Containing Serum in Barrier Repair and Skin Tone Improvement', year: 2026, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.71280' },
  '43048782': { title: 'The role of superoxide dismutase cream in diminishing erythema index and transepidermal water loss in chronic dermatosis', year: 2026, kind: 'controlled', journal: 'Dermatol Online J', doi: '10.25251/s7m5pb90' },
}

export const CLAIMS: Claim[] = [
  {
    ing: 'ing_retinol', benefit: 'aging', dose: '0,1–0,4%',
    note: 'Dễ gây khô, bong da khi mới dùng. Phụ nữ mang thai nên tránh.',
    refs: [
      { pmid: '38564380', effect: 'yes', found: 'Gộp 6 thử nghiệm: nhóm dùng retinol 0,1% giảm dấu hiệu lão hoá do nắng hơn nhóm dùng nền kem.' },
      { pmid: '34980969', effect: 'mixed', found: 'Tổng quan 9 thử nghiệm mỹ phẩm vitamin A bán tự do: 4 thử nghiệm không khác nền kem, 5 thử nghiệm còn lại chỉ giảm nhẹ đường nhăn nhỏ và có lỗi thiết kế lớn.' },
      { pmid: '29947134', effect: 'yes', found: 'Retinol 0,5% giảm nếp nhăn sau 12 tuần, không khác biệt rõ với bakuchiol nhưng rát và bong da nhiều hơn.' },
      { pmid: '18452434', effect: 'yes', combo: true, found: 'Kem có retinol, lactose và glycolic acid cải thiện da lão hoá do nắng.' },
      { pmid: '20078381', effect: 'yes', found: 'Loại 0,075% ở 57 người: nếp nhăn nhỏ giảm ở 50% người dùng, nhóm đối chứng 24%.' },
    ],
  },
  {
    ing: 'ing_retinal', benefit: 'aging', dose: '0,05–0,1%',
    note: 'Dễ gây khô, bong da khi mới dùng. Phụ nữ mang thai nên tránh.',
    refs: [
      { pmid: '33569865', effect: 'yes', found: 'Thử nửa mặt ở 23 người: dạng retinal bọc nhiều lớp cải thiện nếp nhăn, tốt hơn retinol.' },
      { pmid: '41729119', effect: 'yes', found: 'So hai nồng độ 0,05% và 0,1% trong 24 tuần: cả hai bên mặt đều cải thiện, không có nhóm giả dược.' },
      { pmid: '30027612', effect: 'yes', combo: true, found: 'Kem retinal 0,1% phối nhiều chất cho kết quả tương đương ba lần lột da bằng glycolic acid, ít tác dụng phụ hơn.' },
      { pmid: '41312593', effect: 'yes', combo: true, found: 'Kem phối niacinamide dùng sau thủ thuật trẻ hoá da: nếp nhăn giảm hơn nửa mặt đối chứng.' },
    ],
  },
  {
    ing: 'ing_bakuchiol', benefit: 'aging', dose: '0,5%',
    refs: [
      { pmid: '29947134', effect: 'yes', found: 'Sau 12 tuần, nếp nhăn giảm, không khác biệt rõ với retinol 0,5% và ít rát, ít bong da hơn.' },
      { pmid: '38564402', effect: 'mixed', found: 'Tổng quan 15 thử nghiệm: thường phối chất khác nên khó so với retinoid, cần thiết kế tốt hơn.' },
      { pmid: '41424674', effect: 'yes', combo: true, found: 'Serum phối chiết xuất chiêu liêu ở 34 người da nhạy cảm, 28 ngày: diện tích nếp nhăn giảm 16%.' },
    ],
  },
  {
    ing: 'ing_ascorbic_acid', benefit: 'aging', dose: '5%',
    refs: [
      { pmid: '12823436', effect: 'yes', found: 'Bôi 6 tháng: kết cấu da mịn hơn, rãnh sâu giảm hơn bên dùng nền kem.' },
      { pmid: '37128827', effect: 'yes', found: 'Tổng quan 7 thử nghiệm trên 139 người: có lợi cho da lão hoá do nắng, cần thêm nghiên cứu.' },
      { pmid: '18503551', effect: 'yes', combo: true, found: 'Kem 5% phối madecassoside 0,1% dùng 6 tháng cải thiện nếp nhăn, độ săn và độ ẩm.' },
    ],
  },
  {
    ing: 'ing_madecassoside', benefit: 'aging', dose: '0,1%',
    refs: [
      { pmid: '18503551', effect: 'yes', combo: true, found: 'Thử chung với vitamin C 5% trong 6 tháng: nếp nhăn và độ săn cải thiện.' },
    ],
  },
  {
    ing: 'ing_niacinamide', benefit: 'aging', dose: '5%',
    refs: [
      { pmid: '16029679', effect: 'yes', found: 'Thử nửa mặt ở 50 phụ nữ trong 12 tuần: nếp nhăn nhỏ, đốm sẫm màu và vết đỏ giảm hơn nền kem.' },
      { pmid: '41312593', effect: 'yes', combo: true, found: 'Kem phối retinal dùng sau thủ thuật trẻ hoá da: nếp nhăn giảm hơn nửa mặt đối chứng.' },
      { pmid: '20374604', effect: 'yes', combo: true, found: 'Bộ sản phẩm có niacinamide 5%, peptide và retinyl propionate ở 196 phụ nữ: nếp nhăn giảm tương đương tretinoin 0,02%.' },
      { pmid: '38685700', effect: 'yes', combo: true, found: 'Kem phối hexylresorcinol và retinyl propionate: nếp nhăn cải thiện gần bằng tretinoin 0,02%.' },
    ],
  },
  {
    ing: 'ing_palmitoyl_pentapeptide4', benefit: 'aging', dose: '0,0003% (3 ppm)',
    refs: [
      { pmid: '18492182', effect: 'yes', found: 'Thử nửa mặt ở 93 phụ nữ: nếp nhăn và đường nhăn nhỏ giảm hơn nền kem.' },
    ],
  },
  {
    ing: 'ing_adenosine', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '18489289', effect: 'yes', found: 'Dùng 2 tháng ở 126 phụ nữ: vùng quanh mắt mịn hơn rõ so với giả dược.' },
    ],
  },
  {
    ing: 'ing_alpha_lipoic_acid', benefit: 'aging', dose: '5%',
    refs: [
      { pmid: '14616378', effect: 'yes', found: 'Dùng 12 tuần ở 33 phụ nữ: độ nhám da giảm 50,8%, bên giả dược giảm 40,7%.' },
    ],
  },
  {
    ing: 'ing_snail_secretion', benefit: 'aging', dose: '8–40%',
    refs: [
      { pmid: '23652894', effect: 'yes', found: 'Nhũ tương 8% và tinh chất 40% ở 25 người: nếp nhăn quanh mắt giảm hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_sodium_hyaluronate', benefit: 'aging', dose: '0,1%',
    note: 'Chỉ loại phân tử nhỏ 50 và 130 kDa thấy giảm độ sâu nếp nhăn.',
    refs: [
      { pmid: '22052267', effect: 'yes', found: 'Dùng 60 ngày ở 76 phụ nữ: độ đàn hồi tăng ở mọi loại, nếp nhăn chỉ giảm ở loại 50 và 130 kDa.' },
    ],
  },
  {
    ing: 'ing_hyaluronic_acid', benefit: 'aging', dose: '0,1%',
    note: 'Chỉ loại phân tử nhỏ 50 và 130 kDa thấy giảm độ sâu nếp nhăn.',
    refs: [
      { pmid: '22052267', effect: 'yes', found: 'Dùng 60 ngày ở 76 phụ nữ: độ đàn hồi tăng ở mọi loại, nếp nhăn chỉ giảm ở loại 50 và 130 kDa.' },
    ],
  },
  {
    ing: 'ing_centella', benefit: 'aging',
    refs: [
      { pmid: '33413787', effect: 'yes', found: 'Phân tích gộp 5 thử nghiệm trên 172 người: hỗ trợ giảm nếp nhăn, an toàn khi bôi.' },
    ],
  },
  {
    ing: 'ing_acetyl_hexapeptide_8', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ. Chỉ thử 4 tuần.',
    refs: [
      { pmid: '23417317', effect: 'yes', found: 'Bôi quanh mắt 4 tuần ở 60 người: 48,9% cải thiện theo đánh giá chủ quan, nhóm giả dược 0%.' },
    ],
  },
  {
    ing: 'ing_thd_ascorbate', benefit: 'aging', dose: '1–3%',
    refs: [
      { pmid: '34910367', effect: 'yes', found: 'Thử nửa mặt ở ba nhóm 23 người: nếp nhăn quanh mắt giảm ở mức vừa đến rõ, bên kia dùng giả dược.' },
    ],
  },
  {
    ing: 'ing_idebenone', benefit: 'aging', dose: '0,5–1%',
    refs: [
      { pmid: '17129261', effect: 'yes', found: 'Dùng 6 tuần: đường nhăn nhỏ giảm 27–29%, không có nhóm giả dược.' },
    ],
  },
  {
    ing: 'ing_pro_xylane', benefit: 'aging',
    refs: [
      { pmid: '39107974', effect: 'yes', combo: true, found: 'Kem có chất này cải thiện nếp nhăn ở 49 người, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_gluconolactone', benefit: 'aging',
    refs: [
      { pmid: '15002657', effect: 'yes', found: 'Bộ sản phẩm có gluconolactone dùng 12 tuần giảm dấu hiệu lão hoá gần bằng glycolic acid, ít châm chích hơn.' },
    ],
  },
  {
    ing: 'ing_glycolic_acid', benefit: 'aging',
    note: 'Nồng độ 50% chỉ dùng tại phòng khám, không dùng cho công thức tại nhà.',
    refs: [
      { pmid: '8634809', effect: 'yes', found: 'Lột da 50% mỗi tuần tại phòng khám ở 41 người: da bớt nhám và đường nhăn nhỏ so với nền gel.' },
      { pmid: '15002657', effect: 'yes', found: 'Bộ sản phẩm có glycolic acid dùng 12 tuần giảm dấu hiệu lão hoá, châm chích nhiều hơn gluconolactone.' },
      { pmid: '18452434', effect: 'yes', combo: true, found: 'Kem có retinol, lactose và glycolic acid cải thiện da lão hoá do nắng.' },
    ],
  },
  {
    ing: 'ing_hpr', benefit: 'aging',
    refs: [
      { pmid: '36762391', effect: 'yes', combo: true, found: 'Phối với retinyl propionate, dùng 8 tuần: nếp nhăn cải thiện, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_retinyl_propionate', benefit: 'aging',
    refs: [
      { pmid: '9894360', effect: 'no', found: 'Thử 48 tuần ở 80 người: không khác biệt rõ so với giả dược.' },
      { pmid: '36762391', effect: 'yes', combo: true, found: 'Phối với HPR, dùng 8 tuần: nếp nhăn cải thiện, không có nhóm đối chứng.' },
      { pmid: '20374604', effect: 'yes', combo: true, found: 'Bộ sản phẩm có niacinamide, peptide và retinyl propionate 0,3% ở 196 phụ nữ: nếp nhăn giảm tương đương tretinoin 0,02%.' },
      { pmid: '38685700', effect: 'yes', combo: true, found: 'Kem phối niacinamide và hexylresorcinol: nếp nhăn cải thiện gần bằng tretinoin 0,02%.' },
    ],
  },
  {
    ing: 'ing_green_tea', benefit: 'aging',
    refs: [
      { pmid: '16029678', effect: 'no', found: 'Kem 10% kèm viên uống ở 40 phụ nữ: không khác biệt lâm sàng so với giả dược.' },
      { pmid: '21087067', effect: 'no', found: 'Tổng quan các chiết xuất thực vật: trà xanh không giảm nếp nhăn rõ rệt.' },
      { pmid: '34965006', effect: 'yes', found: 'Dạng vi hạt chitosan ở 29 phụ nữ, 4–6 tuần: da cải thiện hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_soybean_extract', benefit: 'aging',
    refs: [
      { pmid: '21087067', effect: 'mixed', found: 'Tổng quan các chiết xuất thực vật: có dấu hiệu tốt nhưng bằng chứng còn yếu.' },
      { pmid: '39731284', effect: 'yes', combo: true, found: 'Kem phối chiết xuất cỏ đuôi ngựa ở 15 người, 8 tuần: nếp nhăn trán giảm.' },
    ],
  },
  {
    ing: 'ing_genistein', benefit: 'aging',
    refs: [
      { pmid: '19450919', effect: 'mixed', found: 'Isoflavone đậu nành ở 36 phụ nữ sau mãn kinh: có thay đổi trên da nhưng yếu hơn estradiol.' },
    ],
  },
  {
    ing: 'ing_galactomyces', benefit: 'aging',
    note: 'Thử cả bộ ba sản phẩm của một hãng.',
    refs: [
      { pmid: '36769815', effect: 'yes', combo: true, found: 'Bộ ba sản phẩm dùng 12 tháng ở 86 người: nếp nhăn, đốm nâu và độ nhám giảm, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_azelaic_acid', benefit: 'acne', dose: '20%',
    refs: [
      { pmid: '37550898', effect: 'yes', found: 'Tổng quan hệ thống: hiệu quả hơn nền kem trên da mụn.' },
      { pmid: '33034949', effect: 'yes', found: 'Tổng quan Cochrane 49 thử nghiệm: có thể kém benzoyl peroxide và tương đương tretinoin.' },
      { pmid: '36729399', effect: 'yes', combo: true, found: 'Sản phẩm phối chiết xuất sim Địa Trung Hải ở 53 phụ nữ, 16 tuần: ít người tái phát mụn hơn nhóm so sánh.' },
    ],
  },
  {
    ing: 'ing_salicylic_acid', benefit: 'acne',
    refs: [
      { pmid: '33034949', effect: 'mixed', found: 'Tổng quan Cochrane: ít hoặc không khác tretinoin, độ chắc của bằng chứng thấp.' },
      { pmid: '38590107', effect: 'yes', found: 'Gel 2% dạng supramolecular ở 500 người, hiệu quả sau 12 tuần không khác rõ so với gel adapalene.' },
      { pmid: '30173582', effect: 'yes', found: 'Kem 2% dạng supramolecular, thử nửa mặt ở 31 người, 28 ngày: nốt mụn giảm 44,1%, tương đương thuốc phối adapalene và benzoyl peroxide.' },
      { pmid: '33150170', effect: 'yes', combo: true, found: 'Kem phối licochalcone A và L-carnitine, thử nửa mặt ở 50 người đã trị mụn: sau 12 tuần ít nốt mụn hơn bên kem nền.' },
      { pmid: '14708455', effect: 'yes', combo: true, found: 'Kem 2% phối chloroxylenol ở 37 người, 12 tuần: mụn viêm giảm 62%, tương đương benzoyl peroxide 5%.' },
      { pmid: '20666879', effect: 'yes', combo: true, found: 'Loại 3% phối clindamycin ở 46 người: giảm mụn không khác tretinoin 0,05%.' },
      { pmid: '43047069', effect: 'yes', combo: true, found: 'Bộ sản phẩm phối zinc PCA ở 20 người, 30 ngày: nốt mụn viêm giảm 23%, bã nhờn giảm 9,1%.' },
    ],
  },
  {
    ing: 'ing_niacinamide', benefit: 'acne', dose: '4–5%',
    note: 'Các thử nghiệm so với thuốc bôi clindamycin, không so với giả dược.',
    refs: [
      { pmid: '7657446', effect: 'yes', found: 'Gel 4% dùng 8 tuần ở 76 người mụn viêm: 82% cải thiện, tương đương gel clindamycin 1%.' },
      { pmid: '23914212', effect: 'yes', found: 'Gel 5% dùng 8 tuần ở 60 phụ nữ: mức độ mụn giảm, tương đương gel clindamycin 2%.' },
      { pmid: '32983333', effect: 'yes', combo: true, found: 'Kem phối zinc PCA, dùng kèm adapalene ở 140 người: mụn không viêm giảm nhanh hơn ở tuần thứ hai.' },
      { pmid: '33034949', effect: 'mixed', found: 'Tổng quan Cochrane: chưa có thử nghiệm nào đo đánh giá chung của bác sĩ cho chất này, độ chắc của bằng chứng thấp.' },
      { pmid: '21668835', effect: 'yes', combo: true, found: 'Loại 4% phối phosphatidylcholine: nốt mụn giảm.' },
      { pmid: '32390309', effect: 'yes', combo: true, found: 'Phối gallic acid 1% và lauric acid 1% ở 90 người, 8 tuần: mụn giảm, không có nhóm giả dược.' },
    ],
  },
  {
    ing: 'ing_capryloyl_salicylic_acid', benefit: 'acne',
    refs: [
      { pmid: '19250161', effect: 'yes', found: 'Ở 80 người: nốt viêm giảm 44%, không khác biệt với benzoyl peroxide (47%).' },
    ],
  },
  {
    ing: 'ing_gluconolactone', benefit: 'acne', dose: '14%',
    refs: [
      { pmid: '1303072', effect: 'yes', found: 'Ở 150 người: số nốt mụn giảm rõ, ít kích ứng hơn benzoyl peroxide.' },
    ],
  },
  {
    ing: 'ing_glycolic_acid', benefit: 'acne', dose: '10%, pH 4',
    refs: [
      { pmid: '21896132', effect: 'yes', found: 'Nhũ tương 10% ở 120 người mụn nhẹ: cải thiện hơn giả dược.' },
      { pmid: '17377389', effect: 'yes', combo: true, found: 'Loại 6% phối retinal 0,1% ở 145 người, 3 tháng: nốt mụn viêm và sẹo mụn giảm.' },
    ],
  },
  {
    ing: 'ing_tea_tree_oil', benefit: 'acne', dose: '5%',
    note: 'Nồng độ thử cao hơn mức khuyến nghị trên trang này; tinh dầu dễ gây dị ứng.',
    refs: [
      { pmid: '17314442', effect: 'yes', found: 'Gel 5% ở 60 người: giảm số nốt mụn gấp 3,55 lần so với giả dược.' },
      { pmid: '30588129', effect: 'yes', combo: true, found: 'Kem có keo ong 20%, tinh dầu tràm trà 3% và lô hội 10%: số nốt mụn giảm hơn giả dược.' },
      { pmid: '42098589', effect: 'yes', found: 'Gộp các thử nghiệm với 445 người: nốt mụn giảm nhiều hơn nhóm đối chứng.' },
      { pmid: '37033604', effect: 'mixed', found: 'Tổng quan các thử nghiệm: có dấu hiệu tốt nhưng cần thêm bằng chứng; loại từ 25% dễ gây kích ứng.' },
    ],
  },
  {
    ing: 'ing_sodium_ascorbyl_phosphate', benefit: 'acne', dose: '5%',
    refs: [
      { pmid: '20367669', effect: 'yes', found: 'Lotion 5% ở 50 người: mụn cải thiện hơn nền kem.' },
      { pmid: '19134126', effect: 'yes', found: 'Sau 8 tuần, nốt viêm giảm 48,8%.' },
    ],
  },
  {
    ing: 'ing_retinol', benefit: 'acne', dose: '0,2%',
    note: 'Phụ nữ mang thai nên tránh.',
    refs: [
      { pmid: '19134126', effect: 'yes', found: 'Sau 8 tuần, nốt viêm giảm 49,5%.' },
      { pmid: '21982956', effect: 'yes', combo: true, found: 'Sản phẩm 0,03% phối hexamidine và chiết xuất hoa hồng ở 97 người: mụn giảm, không khác rõ adapalene 0,1%.' },
    ],
  },
  {
    ing: 'ing_green_tea', benefit: 'acne',
    refs: [
      { pmid: '32812270', effect: 'yes', found: 'Phân tích gộp 5 thử nghiệm: dạng bôi giảm số nốt mụn viêm.' },
    ],
  },
  {
    ing: 'ing_linoleic_acid', benefit: 'acne',
    refs: [
      { pmid: '9692305', effect: 'yes', found: 'Bôi 1 tháng: nhân mụn li ti nhỏ đi gần 25%, bên giả dược không đổi.' },
    ],
  },
  {
    ing: 'ing_thiamidol', benefit: 'dark_spots', dose: '0,2%',
    note: 'Có người bị viêm da tiếp xúc, nên thử trước trên vùng da nhỏ.',
    refs: [
      { pmid: '41566113', effect: 'yes', found: 'Ở 200 người: điểm nám giảm 36,1%, nhóm dùng nền kem giảm 16,1%.' },
      { pmid: '33988887', effect: 'yes', found: 'Ở 50 phụ nữ: điểm nám giảm 43%, hydroquinone 4% giảm 33%, khác biệt chưa rõ; 8% bị viêm da tiếp xúc.' },
      { pmid: '30825454', effect: 'yes', found: 'Thử nửa mặt: nám cải thiện hơn bên dùng hydroquinone.' },
      { pmid: '39496126', effect: 'yes', found: 'Tổng quan 14 nghiên cứu: loại 0,1–0,2% bôi 2–4 lần mỗi ngày, 12–24 tuần, làm giảm nám và thâm.' },
      { pmid: '33559186', effect: 'yes', found: 'Bôi 12 tuần: vết thâm sau mụn mờ hơn vùng bôi kem nền.' },
    ],
  },
  {
    ing: 'ing_azelaic_acid', benefit: 'dark_spots', dose: '20%',
    refs: [
      { pmid: '37550898', effect: 'yes', found: 'Tổng quan có 7 nghiên cứu về nám: nồng độ 20% hiệu quả hơn nền kem.' },
      { pmid: '2528260', effect: 'yes', found: 'Kem 20% dùng 24 tuần ở 155 người: 73% cải thiện tốt, nhóm hydroquinone 2% là 19%.' },
    ],
  },
  {
    ing: 'ing_niacinamide', benefit: 'dark_spots', dose: '2–5%',
    refs: [
      { pmid: '12100180', effect: 'yes', found: 'Thử ở 18 và 120 người: đốm sẫm màu giảm, da sáng hơn nền kem sau 4 tuần.' },
      { pmid: '16029679', effect: 'yes', found: 'Thử nửa mặt ở 50 phụ nữ: đốm sẫm màu giảm hơn nền kem.' },
      { pmid: '39376788', effect: 'mixed', combo: true, found: 'Kem phối magnesium ascorbyl phosphate 5% ở 50 phụ nữ bị nám, 60 ngày: điểm nám giảm 32%, thấp hơn hydroquinone 4% (43%).' },
      { pmid: '24033822', effect: 'yes', combo: true, found: 'Kem phối tranexamic acid 2% ở 42 người, so với kem nền: vùng sạm mờ hơn.' },
      { pmid: '41315336', effect: 'yes', combo: true, found: 'Kem phối tranexamic acid ở 99 người bị nám chia ba nhóm, 3 tháng: hiệu quả ngang hydroquinone 4%.' },
    ],
  },
  {
    ing: 'ing_tranexamic_acid', benefit: 'dark_spots', dose: '3–5%',
    note: 'Các nghiên cứu trái chiều khi bôi ngoài da.',
    refs: [
      { pmid: '38918942', effect: 'yes', found: 'Thử nửa mặt ở 20 người: kem 3% tương đương hydroquinone 4%.' },
      { pmid: '22506692', effect: 'no', found: 'Thử nửa mặt ở 23 người: gel 5% không hơn nền gel và gây đỏ da.' },
      { pmid: '38283017', effect: 'mixed', found: 'Phân tích gộp: dạng bôi chưa đạt mức khác biệt có ý nghĩa.' },
      { pmid: '24688154', effect: 'yes', combo: true, found: 'Nhũ tương phối potassium azeloyl diglycinate và niacinamide: sắc tố giảm hơn nền kem sau 6 tuần.' },
      { pmid: '24033822', effect: 'yes', combo: true, found: 'Kem phối niacinamide 2% ở 42 người, so với kem nền: vùng sạm mờ hơn.' },
      { pmid: '41315336', effect: 'yes', combo: true, found: 'Kem phối niacinamide ở 99 người bị nám chia ba nhóm, 3 tháng: hiệu quả ngang hydroquinone 4%.' },
    ],
  },
  {
    ing: 'ing_ascorbic_acid', benefit: 'dark_spots', dose: '5%',
    refs: [
      { pmid: '37128827', effect: 'yes', found: 'Tổng quan 7 thử nghiệm: có lợi cho da nám, cần thêm nghiên cứu.' },
      { pmid: '15304189', effect: 'yes', found: 'Thử nửa mặt ở 16 phụ nữ: 62,5% tự thấy cải thiện, hydroquinone 4% là 93%; ít kích ứng hơn.' },
    ],
  },
  {
    ing: 'ing_butylresorcinol', benefit: 'dark_spots', dose: '0,1–0,3%',
    refs: [
      { pmid: '20548876', effect: 'yes', found: 'Thử nửa mặt ở 20 người bị nám: sắc tố giảm hơn nền kem.' },
      { pmid: '17388924', effect: 'yes', found: 'Serum 0,3% dùng 12 tuần ở 32 phụ nữ bị nám: điểm sắc tố thấp hơn bên nền kem.' },
      { pmid: '31347777', effect: 'yes', combo: true, found: 'Phối resveratrol ở 21 phụ nữ: vết thâm nám mờ hơn trước khi dùng.' },
    ],
  },
  {
    ing: 'ing_acetyl_glucosamine', benefit: 'dark_spots', dose: '2%',
    refs: [
      { pmid: '17348991', effect: 'yes', found: 'Thử nửa mặt 8 tuần: đốm sẫm màu giảm hơn giả dược; phối niacinamide 4% thì rõ hơn.' },
    ],
  },
  {
    ing: 'ing_undecylenoyl_phenylalanine', benefit: 'dark_spots', dose: '2%',
    refs: [
      { pmid: '24910270', effect: 'yes', found: 'Dùng 12 tuần ở 40 phụ nữ bị nám: 85% người dùng cải thiện một phần, hơn nền kem.' },
      { pmid: '19874316', effect: 'yes', found: 'Đốm nâu do nắng nhạt hơn so với nền kem.' },
    ],
  },
  {
    ing: 'ing_hexylresorcinol', benefit: 'dark_spots', dose: '1%',
    refs: [
      { pmid: '36502500', effect: 'yes', found: 'Thử hai bên ở 32 người: tương đương hydroquinone 2%.' },
      { pmid: '32985076', effect: 'yes', combo: true, found: 'Serum phối silymarin, vitamin C 20% và vitamin E ở 42 phụ nữ: da sáng hơn sau 12 tuần, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_arbutin', benefit: 'dark_spots',
    note: 'Nhóm nhỏ, không có giả dược.',
    refs: [
      { pmid: '18837701', effect: 'yes', found: '10 người dùng arbutin: lượng sắc tố ở vùng nám giảm.' },
    ],
  },
  {
    ing: 'ing_ellagic_acid', benefit: 'dark_spots',
    note: 'Nhóm nhỏ, không có giả dược.',
    refs: [
      { pmid: '18837701', effect: 'yes', found: '8 trên 9 người dùng loại tổng hợp giảm sắc tố ở vùng nám.' },
    ],
  },
  {
    ing: 'ing_kojic_acid', benefit: 'dark_spots', dose: '1%',
    note: 'Không có nhóm giả dược.',
    refs: [
      { pmid: '23918998', effect: 'mixed', found: 'Ở 80 người bị nám: dùng riêng yếu hơn khi phối với hydroquinone.' },
      { pmid: '39555866', effect: 'yes', combo: true, found: 'Kem có alpha-arbutin 5% và kojic acid 2%, thử nửa mặt ở 30 người bị nám: điểm nám không khác kem ba thành phần kê đơn, ít kích ứng hơn.' },
      { pmid: '31141852', effect: 'yes', combo: true, found: 'Serum phối tranexamic acid 3% và niacinamide 5%, 12 tuần: vùng nám và vết thâm mờ hơn, chỉ số sắc tố giảm.' },
    ],
  },
  {
    ing: 'ing_bakuchiol', benefit: 'dark_spots', dose: '0,5%',
    refs: [
      { pmid: '29947134', effect: 'yes', found: 'Sau 12 tuần, vùng da sẫm màu giảm, không khác biệt rõ với retinol 0,5%.' },
      { pmid: '41562471', effect: 'yes', combo: true, found: 'Phối genistein và vitamin ở 80 nam giới, 12 tuần: da sáng hơn và đốm ở trán giảm so với giả dược.' },
    ],
  },
  {
    ing: 'ing_bisabolol', benefit: 'dark_spots',
    note: 'Thử ở da lưng, không phải da mặt.',
    refs: [
      { pmid: '20642768', effect: 'yes', found: 'Bôi 8 tuần ở 28 phụ nữ châu Á: phần lớn sáng hơn ở vùng da sẫm màu.' },
    ],
  },
  {
    ing: 'ing_glutathione', benefit: 'dark_spots', dose: '0,5–2%',
    note: 'Chỉ nói về dạng bôi. Tổng quan này ghi rõ không nên tiêm truyền.',
    refs: [
      { pmid: '39444151', effect: 'mixed', found: 'Tổng quan: dạng bôi làm sáng da ở mức vừa, không bền; khoảng một nửa số nghiên cứu dễ sai lệch.' },
    ],
  },
  {
    ing: 'ing_galactomyces', benefit: 'dark_spots',
    note: 'Thử cả bộ ba sản phẩm của một hãng.',
    refs: [
      { pmid: '36769815', effect: 'yes', combo: true, found: 'Bộ ba sản phẩm dùng 12 tháng ở 86 người: đốm nâu giảm, không có nhóm đối chứng.' },
      { pmid: '33938432', effect: 'yes', combo: true, found: 'Serum phối rau má và panthenol ở 51 người, 8 tuần: vết sạm mờ hơn giả dược ở một phần người thử.' },
    ],
  },
  {
    ing: 'ing_glycerin', benefit: 'hydration', dose: '20%',
    refs: [
      { pmid: '12013198', effect: 'yes', found: 'Kem 20% ở 197 người da khô: tương đương kem urea 4%, ít châm chích hơn.' },
      { pmid: '18025807', effect: 'yes', found: 'Kem có glycerin tăng độ ẩm da hơn giả dược.' },
      { pmid: '31532576', effect: 'yes', found: 'Thử chéo ở 51 người: glycerin tăng độ ẩm lớp sừng.' },
      { pmid: '27349297', effect: 'yes', combo: true, found: 'Phối xylitol 5% ở 12 người da khô, 14 ngày: da ẩm hơn và mất nước ít hơn.' },
      { pmid: '39237662', effect: 'yes', found: 'Kem glycerin ở thợ nhuộm batik bị viêm da tay, 2 tuần: da bớt mất nước và ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_urea', benefit: 'hydration',
    note: 'Nồng độ cao như 40% dùng cho da chân dày sừng, không dùng cho mặt.',
    refs: [
      { pmid: '40109645', effect: 'yes', found: 'Tổng quan 31 nghiên cứu: giảm khô da và mất nước qua da.' },
      { pmid: '11978141', effect: 'yes', found: 'Kem 40% ở 25 người: da khô ở chân cải thiện nhanh hơn ammonium lactate 12%.' },
      { pmid: '25851453', effect: 'yes', combo: true, found: 'Kem phối arginine và carnosine ở 50 người tiểu đường, 32 tuần: da chân bớt khô.' },
      { pmid: '23009311', effect: 'yes', combo: true, found: 'Kem 5% phối arginine và carnosine ở 40 người tiểu đường, 28 ngày: da chân bớt khô hơn kem glycerol.' },
    ],
  },
  {
    ing: 'ing_ammonium_lactate', benefit: 'hydration', dose: '12%',
    refs: [
      { pmid: '12553635', effect: 'yes', found: 'Ở 92 người da khô: cải thiện, tương đương lanolin.' },
      { pmid: '11978141', effect: 'mixed', found: 'Cải thiện da khô nhưng chậm hơn kem urea 40%.' },
    ],
  },
  {
    ing: 'ing_lanolin', benefit: 'hydration',
    note: 'Có người dị ứng với lanolin.',
    refs: [
      { pmid: '12553635', effect: 'yes', found: 'Ở 92 người da khô: cải thiện, tương đương ammonium lactate 12%.' },
    ],
  },
  {
    ing: 'ing_sodium_hyaluronate', benefit: 'hydration', dose: '0,1%',
    refs: [
      { pmid: '22052267', effect: 'yes', found: 'Dùng 60 ngày ở 76 phụ nữ: độ ẩm da tăng hơn nền kem ở mọi cỡ phân tử.' },
      { pmid: '38829483', effect: 'yes', found: 'Ở 36 người cao tuổi da khô: loại phân tử nhỏ tăng độ ẩm hơn nền kem.' },
    ],
  },
  {
    ing: 'ing_hyaluronic_acid', benefit: 'hydration', dose: '0,1%',
    refs: [
      { pmid: '22052267', effect: 'yes', found: 'Dùng 60 ngày ở 76 phụ nữ: độ ẩm da tăng hơn nền kem ở mọi cỡ phân tử.' },
      { pmid: '38829483', effect: 'yes', found: 'Ở 36 người cao tuổi da khô: loại phân tử nhỏ tăng độ ẩm hơn nền kem.' },
    ],
  },
  {
    ing: 'ing_panthenol', benefit: 'hydration', dose: '0,5–5%',
    refs: [
      { pmid: '10965426', effect: 'yes', found: 'Độ ẩm lớp sừng tăng hơn nền kem.' },
      { pmid: '19753737', effect: 'yes', found: 'Da bị kích ứng do xà phòng giữ ẩm tốt hơn nền kem.' },
      { pmid: '21982351', effect: 'yes', found: 'Công thức có panthenol giữ ẩm tốt; từ 1% trở lên giảm mất nước qua da.' },
    ],
  },
  {
    ing: 'ing_coconut', benefit: 'hydration',
    refs: [
      { pmid: '15724344', effect: 'yes', found: 'Ở người da khô: tăng độ ẩm, tương đương dầu khoáng.' },
      { pmid: '34121304', effect: 'yes', found: 'Bôi tay qua đêm ở người hay rửa cồn: người dùng thấy da ẩm hơn 25%.' },
      { pmid: '39237662', effect: 'no', combo: true, found: 'Kem dầu dừa phối glycerin ở thợ nhuộm batik, 2 tuần: không hơn kem chỉ có glycerin.' },
    ],
  },
  {
    ing: 'ing_mineral_oil', benefit: 'hydration',
    refs: [
      { pmid: '15724344', effect: 'yes', found: 'Ở người da khô: tăng độ ẩm, tương đương dầu dừa.' },
    ],
  },
  {
    ing: 'ing_sunflower', benefit: 'hydration',
    refs: [
      { pmid: '22995032', effect: 'yes', found: 'Ở 19 người: tăng độ ẩm, không làm hại lớp sừng.' },
      { pmid: '32697476', effect: 'yes', found: 'Ở 90 trẻ sinh non: da ẩm hơn nhóm không bôi dầu.' },
    ],
  },
  {
    ing: 'ing_colloidal_oatmeal', benefit: 'hydration', dose: '1%',
    refs: [
      { pmid: '25607563', effect: 'yes', found: 'Kem có yến mạch giảm khô da hơn chính nền kem đó.' },
      { pmid: '32484623', effect: 'yes', found: 'Kem 1% dùng 14 ngày ở 61 người có cơ địa chàm: độ ẩm da tăng.' },
      { pmid: '27272074', effect: 'yes', found: 'Sữa dưỡng thể ở 50 phụ nữ da khô: da bớt khô và ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_sericin', benefit: 'hydration',
    refs: [
      { pmid: '17168872', effect: 'yes', found: 'Gel sericin tăng độ ẩm lớp sừng, không có nhóm giả dược.' },
    ],
  },
  {
    ing: 'ing_centella', benefit: 'hydration',
    refs: [
      { pmid: '34214362', effect: 'yes', found: 'Dùng 4 tuần ở 30 thợ nhuộm da khô: độ ẩm da tay tăng, không khác ceramide.' },
      { pmid: '27168678', effect: 'yes', found: 'Kem 2,5% và 5% trên cẳng tay 25 người, 4 tuần: mức 5% giúp da ẩm hơn và mất nước ít hơn.' },
    ],
  },
  {
    ing: 'ing_ceramide_np', benefit: 'barrier',
    note: 'Lợi ích rõ hơn khi phối trong nền kem giàu lipid. Các nghiên cứu trái chiều.',
    refs: [
      { pmid: '42868105', effect: 'no', found: 'Ở 60 người có cơ địa chàm đang điều trị: hàng rào da không khác biệt rõ so với giả dược.' },
      { pmid: '33984185', effect: 'yes', combo: true, found: 'Bộ kem và sữa rửa giàu ceramide: giảm mất nước qua da và tăng độ ẩm hơn giả dược.' },
      { pmid: '34214362', effect: 'yes', found: 'Dùng 4 tuần ở 30 thợ nhuộm: mất nước qua mu bàn tay giảm.' },
      { pmid: '41814138', effect: 'yes', found: 'So với nền trên da người: loại mạch dài C24–C30 giúp hàng rào da hồi phục tốt hơn loại C18.' },
    ],
  },
  {
    ing: 'ing_panthenol', benefit: 'barrier', dose: '1–5%',
    refs: [
      { pmid: '10965426', effect: 'yes', found: 'Mất nước qua da giảm hơn nền kem.' },
      { pmid: '19753737', effect: 'yes', found: 'Hàng rào da hồi phục nhanh hơn sau khi bị kích ứng do xà phòng.' },
      { pmid: '17128840', effect: 'mixed', combo: true, found: 'Thuốc mỡ phối zinc oxide ở 46 trẻ bị hăm: mất nước qua da ít hơn ở ngày 3, mức độ hăm không khác.' },
    ],
  },
  {
    ing: 'ing_niacinamide', benefit: 'barrier',
    refs: [
      { pmid: '16209160', effect: 'yes', combo: true, found: 'Kem dưỡng có niacinamide ở 50 người da đỏ (rosacea): hàng rào da tốt hơn vùng không bôi, chưa tách được phần của nền kem.' },
      { pmid: '10971324', effect: 'yes', found: 'Tăng tạo ceramide trên tế bào; bôi trên người da khô thì ceramide lớp sừng tăng và mất nước qua da giảm.' },
    ],
  },
  {
    ing: 'ing_centella', benefit: 'barrier',
    refs: [
      { pmid: '34214362', effect: 'mixed', found: 'Dùng 4 tuần ở 30 thợ nhuộm: độ ẩm và pH da cải thiện, không khác ceramide.' },
    ],
  },
  {
    ing: 'ing_sunflower', benefit: 'barrier',
    refs: [
      { pmid: '22995032', effect: 'yes', found: 'Ở 19 người: giữ nguyên độ vững của lớp sừng, không gây đỏ.' },
    ],
  },
  {
    ing: 'ing_olea_europaea_fruit_oil', benefit: 'barrier',
    note: 'Không nên chọn làm dầu nền chính cho da khô, da yếu.',
    refs: [
      { pmid: '22995032', effect: 'no', found: 'Ở 19 người: làm yếu lớp sừng và gây đỏ nhẹ.' },
    ],
  },
  {
    ing: 'ing_petrolatum', benefit: 'barrier',
    refs: [
      { pmid: '31532576', effect: 'yes', found: 'Thử chéo ở 51 người: giảm mất nước qua da.' },
      { pmid: '11720074', effect: 'yes', combo: true, found: 'Tã phủ petrolatum và zinc oxide ở 268 trẻ: hăm tã và đỏ da ít hơn tã thường.' },
    ],
  },
  {
    ing: 'ing_colloidal_oatmeal', benefit: 'barrier', dose: '1%',
    refs: [
      { pmid: '32484623', effect: 'yes', found: 'Kem 1% dùng 14 ngày ở 61 người có cơ địa chàm: hàng rào da và pH cải thiện.' },
      { pmid: '27272074', effect: 'yes', found: 'Sữa dưỡng thể ở 50 phụ nữ da khô: hàng rào da cải thiện.' },
    ],
  },
  {
    ing: 'ing_bifida_ferment', benefit: 'barrier', dose: '10%',
    refs: [
      { pmid: '19624730', effect: 'yes', found: 'Kem 10% ở 66 người da nhạy cảm: da chịu kích thích tốt hơn nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_allantoin', benefit: 'barrier', dose: '5%',
    note: 'Chưa tìm được thử nghiệm riêng chất này trên người.',
    refs: [
      { pmid: '20877959', effect: 'yes', found: 'Trên chuột: nhũ tương 5% giúp vùng da tổn thương lành nhanh hơn.' },
    ],
  },
  {
    ing: 'ing_licochalcone_a', benefit: 'soothing',
    refs: [
      { pmid: '16552540', effect: 'yes', found: 'Đỏ da sau cạo râu và sau chiếu tia UV giảm rõ hơn nền kem.' },
      { pmid: '28686779', effect: 'yes', combo: true, found: 'Kem phối nhiều chất ở 1.221 người da nhạy cảm, dễ đỏ: da dịu hơn, không có nhóm đối chứng.' },
      { pmid: '29411520', effect: 'yes', combo: true, found: 'Kem phối 4-t-butylcyclohexanol ở 80 người viêm da mặt nhẹ: da bớt đỏ, chậm hơn thuốc triamcinolone 0,02% lúc đầu.' },
      { pmid: '26805417', effect: 'yes', combo: true, found: 'Kem phối 4-t-butylcyclohexanol trong thử nghiệm có đối chứng: da bớt đỏ sau khi cạo râu.' },
    ],
  },
  {
    ing: 'ing_colloidal_oatmeal', benefit: 'soothing', dose: '1%',
    refs: [
      { pmid: '32484623', effect: 'yes', found: 'Kem 1% ở 61 người có cơ địa chàm: điểm mức độ chàm giảm 51%.' },
      { pmid: '41037526', effect: 'yes', found: 'Kem 1% ở 31 người: triệu chứng giảm, không có nhóm đối chứng.' },
      { pmid: '25607907', effect: 'yes', found: 'Sữa dưỡng thể ở 29 phụ nữ da khô ngứa: bớt ngứa, bớt khô và bong vảy.' },
    ],
  },
  {
    ing: 'ing_panthenol', benefit: 'soothing',
    refs: [
      { pmid: '19753737', effect: 'yes', found: 'Giảm đỏ da do kích ứng xà phòng hơn nền kem.' },
      { pmid: '42876425', effect: 'yes', combo: true, found: 'Kem phối rau má và ceramide NP ở 75 người da rosacea: vùng đỏ giảm hơn nhóm đối chứng sau 28 ngày.' },
      { pmid: '30945430', effect: 'yes', combo: true, found: 'Kem 5% phối madecassoside, thử nửa mặt sau laser ở 20 người: giảm sưng đỏ tương đương triamcinolone 0,02%.' },
    ],
  },
  {
    ing: 'ing_azelaic_acid', benefit: 'soothing',
    refs: [
      { pmid: '37550898', effect: 'yes', found: 'Tổng quan: da rosacea giảm đỏ và giảm nốt viêm hơn nền kem.' },
    ],
  },
  {
    ing: 'ing_betaine', benefit: 'soothing',
    refs: [
      { pmid: '12535285', effect: 'yes', found: 'Ở 21 người: giảm kích ứng do chất tẩy rửa.' },
    ],
  },
  {
    ing: 'ing_witch_hazel', benefit: 'soothing', dose: '10%',
    refs: [
      { pmid: '11867970', effect: 'mixed', found: 'Ở 40 người, đỏ da do tia UV: chỉ một phần công thức có hamamelis hơn nền.' },
      { pmid: '8582464', effect: 'no', found: 'Ở 72 người có cơ địa chàm: không hơn nền kem.' },
    ],
  },
  {
    ing: 'ing_glycyrrhiza_glabra_root_extract', benefit: 'soothing', dose: '1–2%',
    refs: [
      { pmid: '14522625', effect: 'yes', found: 'Gel 2% giảm đỏ, sưng và ngứa tốt hơn gel 1% ở người có cơ địa chàm.' },
    ],
  },
  {
    ing: 'ing_chamomile_extract', benefit: 'soothing',
    refs: [
      { pmid: '10799352', effect: 'mixed', found: 'Ở người có cơ địa chàm: chỉ nhỉnh hơn giả dược chút ít.' },
    ],
  },
  {
    ing: 'ing_bifida_ferment', benefit: 'soothing', dose: '10%',
    refs: [
      { pmid: '19624730', effect: 'yes', found: 'Kem 10% ở 66 người da nhạy cảm: da bớt phản ứng hơn nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_niacinamide', benefit: 'oil_control', dose: '2%',
    refs: [
      { pmid: '16766489', effect: 'yes', found: 'Ở 100 người Nhật: tốc độ tiết dầu giảm hơn giả dược; ở 30 người da trắng chỉ lượng dầu trên mặt giảm.' },
    ],
  },
  {
    ing: 'ing_carnitine', benefit: 'oil_control', dose: '2%',
    refs: [
      { pmid: '22360332', effect: 'yes', found: 'Dùng 3 tuần: tốc độ tiết dầu giảm hơn nền kem.' },
      { pmid: '37194909', effect: 'yes', found: 'Dùng 4 tuần ở nhóm 30 người: lượng dầu giảm so với ban đầu.' },
    ],
  },
  {
    ing: 'ing_epigallocatechin_gallate', benefit: 'oil_control', dose: '5%',
    note: 'Không có nhóm giả dược.',
    refs: [
      { pmid: '37194909', effect: 'yes', found: 'Dùng 4 tuần ở nhóm 30 người: lượng dầu giảm so với ban đầu.' },
    ],
  },
  {
    ing: 'ing_lactic_acid', benefit: 'texture', dose: '10%',
    note: 'Nồng độ thử có thể cao hơn mức dùng tại nhà.',
    refs: [
      { pmid: '25802513', effect: 'yes', found: 'Dùng 3 tháng ở người dày sừng nang lông: nốt sần giảm 66%.' },
      { pmid: '41277649', effect: 'yes', found: 'Tổng quan 27 bài về dày sừng nang lông: là một trong hai chất bôi được ưu tiên.' },
    ],
  },
  {
    ing: 'ing_salicylic_acid', benefit: 'texture', dose: '5%',
    note: 'Nồng độ thử cao hơn mức cho phép với mỹ phẩm để lại trên da.',
    refs: [
      { pmid: '25802513', effect: 'yes', found: 'Dùng 3 tháng ở người dày sừng nang lông: nốt sần giảm 52%.' },
      { pmid: '9680769', effect: 'yes', combo: true, found: 'Phối urea 10%: da chân khô sần cải thiện, tương đương ammonium lactate 12%.' },
      { pmid: '41439609', effect: 'yes', found: 'Lotion salicylic acid ở 30 người dày sừng nang lông, 28 ngày: số nốt sần giảm, tương tự bộ sản phẩm được so sánh.' },
    ],
  },
  {
    ing: 'ing_glycolic_acid', benefit: 'texture',
    refs: [
      { pmid: '41277649', effect: 'yes', found: 'Tổng quan 27 bài về dày sừng nang lông: là một trong hai chất bôi được ưu tiên.' },
    ],
  },
  {
    ing: 'ing_urea', benefit: 'texture', dose: '10%',
    refs: [
      { pmid: '9680769', effect: 'yes', combo: true, found: 'Phối salicylic acid 5%: da chân khô sần cải thiện, tương đương ammonium lactate 12%.' },
      { pmid: '38206153', effect: 'yes', found: 'Kem 20% ở 30 người dày sừng nang lông: da mịn hơn, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_ammonium_lactate', benefit: 'texture', dose: '12%',
    refs: [
      { pmid: '9680769', effect: 'yes', found: 'Da chân khô sần cải thiện sau 4 tuần.' },
    ],
  },
  {
    ing: 'ing_piroctone_olamine', benefit: 'dandruff', dose: '0,5–1%',
    note: 'So với các dầu gội trị gàu khác, không có nhóm giả dược.',
    refs: [
      { pmid: '18498517', effect: 'yes', found: 'Dầu gội 1% ở 150 nam giới: hết gàu, tương đương ketoconazole 1%.' },
      { pmid: '21272039', effect: 'yes', combo: true, found: 'Phối climbazole 0,45%: giảm gàu tương đương dầu gội kẽm pyrithione.' },
      { pmid: '18503415', effect: 'yes', combo: true, found: 'Phối salicylic acid 2%: giảm gàu.' },
    ],
  },
  {
    ing: 'ing_climbazole', benefit: 'dandruff', dose: '0,45–0,65%',
    refs: [
      { pmid: '21272039', effect: 'yes', combo: true, found: 'Phối piroctone olamine 0,5%: giảm gàu tương đương dầu gội kẽm pyrithione.' },
      { pmid: '11534318', effect: 'yes', found: 'Dầu gội 0,65% ở 30 người: gàu giảm, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_selenium_sulfide', benefit: 'dandruff', dose: '0,6%',
    refs: [
      { pmid: '41931685', effect: 'yes', found: 'Dầu gội 0,6% dùng 6 tuần ở 87 người: điểm gàu giảm 77,9%, tương đương ketoconazole 2%.' },
      { pmid: '37098775', effect: 'yes', found: 'Theo dõi nhiều nơi trong 4 tuần: gàu và ngứa giảm, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_salicylic_acid', benefit: 'dandruff', dose: '2%',
    refs: [
      { pmid: '18503415', effect: 'yes', combo: true, found: 'Phối piroctone olamine 0,75%: giảm gàu.' },
      { pmid: '3301220', effect: 'yes', combo: true, found: 'Dầu gội có lưu huỳnh 2% và salicylic acid 2% ở 48 người: giảm gàu nhanh và nhiều hơn dùng từng chất riêng hay nền dầu gội.' },
      { pmid: '12060502', effect: 'yes', combo: true, found: 'Dầu gội 3% phối ciclopirox olamine 1,5% ở 154 người: gàu giảm, bớt ngứa hơn ketoconazole 2%.' },
    ],
  },
  {
    ing: 'ing_tea_tree_oil', benefit: 'dandruff', dose: '5%',
    note: 'Nồng độ thử cao hơn mức khuyến nghị trên trang này; tinh dầu dễ gây dị ứng.',
    refs: [
      { pmid: '12451368', effect: 'yes', found: 'Dầu gội 5% ở 126 người: gàu cải thiện 41%, nhóm giả dược 11%.' },
    ],
  },
  {
    ing: 'ing_caffeine', benefit: 'hair_loss', dose: '0,2%',
    note: 'Người bị rụng tóc nhiều nên khám da liễu.',
    refs: [
      { pmid: '41187241', effect: 'yes', found: 'Tổng quan 9 nghiên cứu: có tiềm năng, cần thử nghiệm lớn hơn.' },
      { pmid: '29055953', effect: 'yes', found: 'Dung dịch 0,2% dùng 6 tháng ở 210 nam giới: không kém minoxidil 5% về tỉ lệ tóc đang mọc.' },
      { pmid: '40820949', effect: 'yes', combo: true, found: 'Dầu gội phối dimethylglycine sodium ở 154 nam, 6 tháng: tóc rụng khi kéo ít hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_rosemary_oil', benefit: 'hair_loss',
    note: 'Không có nhóm giả dược. Tinh dầu phải pha loãng.',
    refs: [
      { pmid: '25842469', effect: 'yes', found: 'Dùng 6 tháng: số sợi tóc tăng, tương đương minoxidil 2%.' },
      { pmid: '40656290', effect: 'yes', combo: true, found: 'Hai loại dầu phối hương thảo ở 90 người khoẻ mạnh, 90 ngày: tóc dày và ít rụng hơn nhóm dùng dầu dừa.' },
    ],
  },
  {
    ing: 'ing_piroctone_olamine', benefit: 'hair_loss', dose: '1%',
    refs: [
      { pmid: '18498517', effect: 'mixed', found: 'Dầu gội 1% dùng 6 tháng: tóc rụng giảm 16,5% nhưng mật độ tóc không đổi.' },
    ],
  },
  {
    ing: 'ing_argan', benefit: 'aging',
    note: 'Chỉ đo độ đàn hồi ở cẳng tay, chưa đo nếp nhăn mặt.',
    refs: [
      { pmid: '25673976', effect: 'yes', found: 'Bôi 60 ngày ở 60 phụ nữ sau mãn kinh: độ đàn hồi da tăng so với ban đầu, không có dầu đối chứng ở vùng bôi.' },
    ],
  },
  {
    ing: 'ing_almond', benefit: 'aging',
    note: 'Không có nhóm giả dược. Có thể làm da sẫm nhẹ.',
    refs: [
      { pmid: '43047307', effect: 'yes', found: 'Dùng 16 tuần, 79 người chia ba nhóm: nếp nhăn giảm tương đương tretinoin 0,025%; sắc tố da tăng khoảng 4%.' },
    ],
  },
  {
    ing: 'ing_almond', benefit: 'hydration',
    refs: [
      { pmid: '32697476', effect: 'yes', found: 'Ở 90 trẻ sinh non: da ẩm hơn nhóm không bôi dầu.' },
    ],
  },
  {
    ing: 'ing_tocopherol', benefit: 'aging', dose: '0,5%',
    note: 'Có người bị viêm da tiếp xúc với vitamin E.',
    refs: [
      { pmid: '43047307', effect: 'no', found: 'Thêm vitamin E 0,5% vào dầu hạnh nhân: nếp nhăn không giảm hơn dầu hạnh nhân dùng riêng.' },
      { pmid: '31975502', effect: 'yes', combo: true, found: 'Serum có vitamin C 20%, vitamin E và chiết xuất lá mâm xôi ở 50 phụ nữ: nếp nhăn và độ đàn hồi tốt hơn nửa mặt không bôi.' },
      { pmid: '25607790', effect: 'yes', combo: true, found: 'Loại 1% phối resveratrol 1% và baicalin 0,5%, 12 tuần: nếp nhăn nhỏ cải thiện so với ban đầu.' },
    ],
  },
  {
    ing: 'ing_tocopherol', benefit: 'dark_spots',
    note: 'Có người bị viêm da tiếp xúc với vitamin E.',
    refs: [
      { pmid: '31975502', effect: 'yes', combo: true, found: 'Serum có vitamin C 20%, vitamin E và chiết xuất lá mâm xôi ở 50 phụ nữ: màu da sáng hơn.' },
    ],
  },
  {
    ing: 'ing_jojoba', benefit: 'acne',
    note: 'Thử chung với đất sét, không có nhóm đối chứng.',
    refs: [
      { pmid: '22585103', effect: 'yes', combo: true, found: 'Mặt nạ đất sét và dầu jojoba dùng 6 tuần: số nốt mụn giảm trung bình 54% ở những người gửi lại phiếu.' },
    ],
  },
  {
    ing: 'ing_aloe', benefit: 'hydration', dose: '0,1–0,5% dạng chiết xuất sấy khô',
    note: 'Nghiên cứu dùng chiết xuất sấy khô, không phải nước ép.',
    refs: [
      { pmid: '17026654', effect: 'yes', found: 'Bôi 2 tuần ở 20 phụ nữ: lớp sừng ẩm hơn nền kem, mất nước qua da không đổi.' },
      { pmid: '24991119', effect: 'yes', found: 'Bôi cẳng tay phụ nữ: da ẩm hơn sau một lần bôi so với giả dược.' },
    ],
  },
  {
    ing: 'ing_aloe_powder', benefit: 'hydration', dose: '0,1–0,5%',
    refs: [
      { pmid: '17026654', effect: 'yes', found: 'Bôi 2 tuần ở 20 phụ nữ: lớp sừng ẩm hơn nền kem, mất nước qua da không đổi.' },
    ],
  },
  {
    ing: 'ing_aloe', benefit: 'acne', dose: '10%',
    refs: [
      { pmid: '30588129', effect: 'yes', combo: true, found: 'Kem có keo ong 20%, tinh dầu tràm trà 3% và lô hội 10% ở 60 người: số nốt mụn giảm hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_propolis_extract', benefit: 'acne', dose: '20%',
    note: 'Nồng độ thử cao hơn mức thường dùng. Keo ong dễ gây dị ứng.',
    refs: [
      { pmid: '30588129', effect: 'yes', combo: true, found: 'Kem có keo ong 20%, tinh dầu tràm trà 3% và lô hội 10% ở 60 người: số nốt mụn giảm hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_calendula_officinalis_flower_extract', benefit: 'hydration',
    refs: [
      { pmid: '21928714', effect: 'mixed', found: 'Dùng 8 tuần ở 21 người: độ ẩm và độ săn tăng, nhưng phần lớn chỉ số đàn hồi không đổi rõ.' },
    ],
  },
  {
    ing: 'ing_calendula_officinalis_flower_extract', benefit: 'soothing',
    refs: [
      { pmid: '15908760', effect: 'mixed', found: 'Bôi cùng lúc với chất tẩy rửa thì da ít kích ứng hơn; bôi sau khi da đã kích ứng thì không có tác dụng.' },
      { pmid: '22606064', effect: 'yes', found: 'Ở 66 trẻ hăm tã: cả hai nhóm đều đỡ, thuốc mỡ cúc kim tiền ít nốt đỏ hơn kem lô hội.' },
      { pmid: '32965030', effect: 'no', found: 'Ở 81 người xạ trị: tỷ lệ viêm da không khác kem dưỡng thường, nhưng số người còn ít.' },
    ],
  },
  {
    ing: 'ing_ricinus_communis_seed_oil', benefit: 'dark_spots',
    note: 'Chỉ thử ở quầng mắt, không có nhóm đối chứng.',
    refs: [
      { pmid: '37927123', effect: 'yes', found: 'Kem dầu thầu dầu ở 25 người: sắc tố quầng mắt giảm.' },
    ],
  },
  {
    ing: 'ing_ricinus_communis_seed_oil', benefit: 'hair_loss',
    refs: [
      { pmid: '40656290', effect: 'yes', combo: true, found: 'Dầu phối hương thảo và thầu dầu dùng 90 ngày: tóc dày và ít rụng hơn nhóm dùng dầu dừa.' },
    ],
  },
  {
    ing: 'ing_lavender_oil', benefit: 'hair_loss',
    note: 'Tinh dầu phải pha loãng.',
    refs: [
      { pmid: '40656290', effect: 'yes', combo: true, found: 'Dầu phối hương thảo và oải hương dùng 90 ngày: tóc dày và ít rụng hơn nhóm dùng dầu dừa.' },
    ],
  },
  {
    ing: 'ing_alpha_arbutin', benefit: 'dark_spots', dose: '5%',
    note: 'Nồng độ thử cao hơn mức thường dùng.',
    refs: [
      { pmid: '39555866', effect: 'yes', combo: true, found: 'Kem có alpha-arbutin 5% và kojic acid 2%, thử nửa mặt ở 30 người bị nám: điểm nám không khác kem ba thành phần kê đơn, ít kích ứng hơn.' },
    ],
  },
  {
    ing: 'ing_ascorbyl_glucoside', benefit: 'dark_spots', dose: '28% dạng phức với arginine',
    note: 'Nghiên cứu dùng phức với arginine ở nồng độ rất cao so với mức thường dùng.',
    refs: [
      { pmid: '39769217', effect: 'yes', found: 'Thử nửa mặt 24 tuần ở 27 phụ nữ: đốm nâu nhạt hơn bên dùng giả dược.' },
    ],
  },
  {
    ing: 'ing_beta_glucan', benefit: 'soothing',
    note: 'Không có kem giả dược.',
    refs: [
      { pmid: '26654776', effect: 'yes', found: 'Kem beta-glucan bôi nửa người ở 105 người có cơ địa chàm, 80 người theo hết: bên bôi ít ngứa và ít đợt bùng phát hơn.' },
    ],
  },
  {
    ing: 'ing_ferulic_acid', benefit: 'aging', dose: '14% dạng peel',
    note: 'Nồng độ 14% là peel, không dùng cho công thức tại nhà.',
    refs: [
      { pmid: '40538529', effect: 'mixed', found: 'Tổng quan 18 nghiên cứu trên người: có lợi cho màu da, độ đàn hồi, nhưng mẫu nhỏ và thường phối chất khác.' },
      { pmid: '35486440', effect: 'yes', found: 'Peel 14% tám lần ở 20 phụ nữ: độ ẩm, bề mặt da và sắc tố cải thiện, vùng không bôi thì không đổi.' },
    ],
  },
  {
    ing: 'ing_ferulic_acid', benefit: 'dark_spots', dose: '14% dạng peel',
    note: 'Nồng độ 14% là peel, không dùng cho công thức tại nhà.',
    refs: [
      { pmid: '40538529', effect: 'mixed', found: 'Tổng quan 18 nghiên cứu trên người: có lợi cho da không đều màu, nhưng mẫu nhỏ và thường phối chất khác.' },
      { pmid: '35486440', effect: 'yes', found: 'Peel 14% tám lần ở 20 phụ nữ: lượng sắc tố giảm, vùng không bôi thì không đổi.' },
    ],
  },
  {
    ing: 'ing_potassium_azeloyl_diglycinate', benefit: 'soothing', dose: '5%',
    refs: [
      { pmid: '22360333', effect: 'yes', combo: true, found: 'Kem 5% phối hydroxypropyl chitosan ở 42 người da rosacea: đỏ da giảm sau 28 ngày.' },
    ],
  },
  {
    ing: 'ing_potassium_azeloyl_diglycinate', benefit: 'dark_spots',
    refs: [
      { pmid: '24688154', effect: 'yes', combo: true, found: 'Nhũ tương phối tranexamic acid và niacinamide ở người bị nám: sắc tố giảm hơn nền kem sau 6 tuần.' },
    ],
  },
  {
    ing: 'ing_sulfur', benefit: 'dandruff', dose: '2%',
    refs: [
      { pmid: '3301220', effect: 'yes', combo: true, found: 'Dầu gội có lưu huỳnh 2% và salicylic acid 2% ở 48 người: giảm gàu nhanh và nhiều hơn dùng từng chất riêng hay nền dầu gội.' },
    ],
  },
  {
    ing: 'ing_zinc_pca', benefit: 'acne', dose: '0,1%',
    refs: [
      { pmid: '22369176', effect: 'yes', combo: true, found: 'Phức với oligosaccharide rong biển, 0,1%, ở 60 người mụn nhẹ: mụn giảm hơn nền kem sau 8 tuần.' },
      { pmid: '32983333', effect: 'yes', combo: true, found: 'Kem phối niacinamide, dùng kèm adapalene ở 140 người: mụn không viêm giảm nhanh hơn ở tuần thứ hai.' },
      { pmid: '43047069', effect: 'yes', combo: true, found: 'Bộ sản phẩm phối salicylic acid ở 20 người, 30 ngày: nốt mụn viêm giảm 23%, bã nhờn giảm 9,1%.' },
    ],
  },
  {
    ing: 'ing_glyceryl_glucoside', benefit: 'barrier', dose: '5%',
    refs: [
      { pmid: '22584263', effect: 'yes', found: 'Mất nước qua da giảm hơn vùng dùng nền kem.' },
    ],
  },
  {
    ing: 'ing_glyceryl_glucoside', benefit: 'hydration',
    refs: [
      { pmid: '22916312', effect: 'yes', combo: true, found: 'Kem phối các chất giữ ẩm tự nhiên và ceramide ở 169 người da khô: độ ẩm tăng hơn nền kem.' },
    ],
  },
  {
    ing: 'ing_menthol', benefit: 'soothing', dose: '3%',
    note: 'Nồng độ thử cao hơn mức thường dùng. Có người bị châm chích.',
    refs: [
      { pmid: '29282180', effect: 'yes', combo: true, found: 'Kem có menthol 3% và ceramide: 19 người có bệnh da thấy bớt ngứa sau 1 tuần và 1 tháng, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_cucurbita_pepo_seed_oil', benefit: 'hair_loss',
    note: 'Không có nhóm giả dược.',
    refs: [
      { pmid: '33544448', effect: 'yes', found: 'Bôi 3 tháng ở 60 phụ nữ tóc thưa (nửa dùng minoxidil 5%): tóc con mọc lại tăng so với ban đầu.' },
    ],
  },
  {
    ing: 'ing_serenoa_serrulata_fruit_oil', benefit: 'hair_loss', dose: '20%',
    note: 'Nồng độ thử cao hơn mức thường dùng.',
    refs: [
      { pmid: '38021422', effect: 'yes', found: 'Bôi 16 tuần, nghiên cứu 80 người chia bốn nhóm: tóc rụng giảm 22%, mật độ tóc tăng 7,6% so với ban đầu.' },
    ],
  },
  {
    ing: 'ing_honey', benefit: 'acne', dose: '90%',
    refs: [
      { pmid: '26832428', effect: 'no', found: 'Mật ong kanuka 90% dùng thêm sau xà phòng kháng khuẩn ở 136 người: không hơn chỉ dùng xà phòng.' },
    ],
  },
  {
    ing: 'ing_phytosphingosine', benefit: 'acne',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '18489348', effect: 'mixed', found: 'Thử trên da người có mụn được báo cáo là tốt, nhưng tóm tắt không kèm số liệu.' },
    ],
  },
  {
    ing: 'ing_bakuchiol', benefit: 'acne',
    refs: [
      { pmid: '25914553', effect: 'yes', combo: true, found: 'Phối chiết xuất bạch quả và mannitol, dùng kèm adapalene ở 111 người: nốt viêm giảm hơn nhóm dùng nền kem.' },
    ],
  },
  {
    ing: 'ing_genistein', benefit: 'dark_spots',
    refs: [
      { pmid: '41562471', effect: 'yes', combo: true, found: 'Phối bakuchiol và vitamin ở 80 nam giới, 12 tuần: da sáng hơn và đốm ở trán giảm so với giả dược.' },
    ],
  },
  {
    ing: 'ing_silymarin', benefit: 'dark_spots', dose: '0,1–0,2%',
    refs: [
      { pmid: '23031632', effect: 'yes', found: 'Kem bôi 4 tuần ở 96 người bị nám: mức độ nám và kích thước vùng nám giảm.' },
      { pmid: '32985076', effect: 'yes', combo: true, found: 'Serum phối hexylresorcinol, vitamin C 20% và vitamin E ở 42 phụ nữ: da sáng hơn sau 12 tuần, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_salix_alba_bark_extract', benefit: 'dark_spots', dose: '2%',
    note: 'Chỉ thử ở quầng mắt, không có nhóm đối chứng.',
    refs: [
      { pmid: '37235713', effect: 'yes', found: 'Kem 2% dùng 8 tuần ở 29 người: quầng thâm mắt cải thiện.' },
    ],
  },
  {
    ing: 'ing_centella', benefit: 'soothing',
    refs: [
      { pmid: '42876425', effect: 'yes', combo: true, found: 'Kem phối ceramide NP và panthenol ở 75 người da rosacea: vùng đỏ giảm hơn nhóm đối chứng sau 28 ngày.' },
      { pmid: '40682399', effect: 'yes', combo: true, found: 'Kem phối ceramide NP và panthenol ở 88 phụ nữ da nhạy cảm: bớt đỏ và ngứa, không có nhóm đối chứng.' },
      { pmid: '18077922', effect: 'no', combo: true, found: 'Thuốc mỡ phối hai cây khác ở 88 người bị chàm: không hơn kem nền.' },
      { pmid: '32310680', effect: 'yes', found: 'Chiết xuất ECa 233 bôi sau laser ở 30 người: da bớt đỏ và mau dịu hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_ceramide_np', benefit: 'soothing',
    refs: [
      { pmid: '42876425', effect: 'yes', combo: true, found: 'Kem phối rau má và panthenol ở 75 người da rosacea: vùng đỏ giảm hơn nhóm đối chứng sau 28 ngày.' },
      { pmid: '40682399', effect: 'yes', combo: true, found: 'Kem phối rau má và panthenol ở 88 phụ nữ da nhạy cảm: bớt đỏ và ngứa, không có nhóm đối chứng.' },
      { pmid: '24750568', effect: 'yes', combo: true, found: 'Kem phối ceramide và isoleucine ở 107 trẻ bị chàm mặt, 6 tuần: mức viêm giảm 84%, nhóm kem dưỡng giảm 50%.' },
    ],
  },
  {
    ing: 'ing_madecassoside', benefit: 'soothing',
    refs: [
      { pmid: '30945430', effect: 'yes', combo: true, found: 'Kem phối panthenol 5%, thử nửa mặt sau laser ở 20 người: giảm sưng đỏ tương đương triamcinolone 0,02%.' },
    ],
  },
  {
    ing: 'ing_dipotassium_glycyrrhizate', benefit: 'barrier', dose: '2%',
    note: 'Chưa tìm được thử nghiệm riêng chất này trên da người.',
    refs: [
      { pmid: '34644769', effect: 'yes', found: 'Trên chuột: vùng da tổn thương bôi 2% có nhiều collagen hơn vùng không bôi.' },
    ],
  },
  {
    ing: 'ing_ectoin', benefit: 'soothing', dose: '7%',
    note: 'Thử ở người đang xạ trị; nồng độ cao hơn mức thường dùng.',
    refs: [
      { pmid: '37792331', effect: 'yes', found: 'Kem 7% ở 50 người viêm da do xạ trị: mức viêm thấp hơn kem dexpanthenol 5% ở tuần thứ hai.' },
    ],
  },
  {
    ing: 'ing_ectoin', benefit: 'barrier',
    note: 'Không có nhóm đối chứng dùng cùng lúc.',
    refs: [
      { pmid: '30987568', effect: 'yes', found: 'Kem dưỡng có ectoin ở 30 người có cơ địa chàm: mất nước qua da giảm sau 4 tuần.' },
    ],
  },
  {
    ing: 'ing_ectoin', benefit: 'hydration',
    refs: [
      { pmid: '30987568', effect: 'no', found: 'Kem dưỡng có ectoin ở 30 người có cơ địa chàm: độ ẩm da không tăng rõ sau 4 tuần.' },
    ],
  },
  {
    ing: 'ing_resveratrol', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '31518087', effect: 'mixed', found: 'Kem có resveratrol so với kem không có: tác giả ghi nhận da ẩm hơn nhưng tóm tắt không kèm số liệu.' },
    ],
  },
  {
    ing: 'ing_avocado_oil', benefit: 'aging',
    refs: [
      { pmid: '31957954', effect: 'yes', combo: true, found: 'Kem phối chiết xuất nhuỵ hoa nghệ tây ở 20 người, 12 tuần: rãnh mũi má nông hơn, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_cyanocobalamin', benefit: 'soothing',
    note: 'Hai thử nghiệm đều ở người viêm da cơ địa. Tóm tắt không nêu nồng độ.',
    refs: [
      { pmid: '15149512', effect: 'yes', found: 'Kem vitamin B12 so với kem không có hoạt chất ở 49 người viêm da cơ địa, 8 tuần: mức viêm da giảm rõ hơn bên không có.' },
      { pmid: '28677237', effect: 'yes', found: 'Kem vitamin B12 ở 22 người viêm da cơ địa nhẹ, 12 tuần: mức viêm giảm 77,6%, bên kem dưỡng glycerol–petrolatum giảm 33,5%.' },
    ],
  },
  {
    ing: 'ing_lycopene', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '36283632', effect: 'yes', found: 'Gel nhũ tương lycopene so với gel không có, 12 tuần: da ẩm và đàn hồi hơn.' },
    ],
  },
  {
    ing: 'ing_lycopene', benefit: 'oil_control',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '36283632', effect: 'yes', found: 'Gel nhũ tương lycopene so với gel không có, 12 tuần: lượng dầu trên da giảm rõ hơn.' },
    ],
  },
  {
    ing: 'ing_phytic_acid', benefit: 'dark_spots', dose: '2%',
    note: 'Nồng độ thử cao hơn mức thường dùng. Không có nhóm đối chứng.',
    refs: [
      { pmid: '33458927', effect: 'yes', combo: true, found: 'Nhũ tương phối glycolic acid 10%, dùng 12 tuần: vết thâm mờ dần từ tuần thứ tư.' },
    ],
  },
  {
    ing: 'ing_glycolic_acid', benefit: 'dark_spots', dose: '10%',
    note: 'Không có nhóm đối chứng. Làm da dễ bắt nắng.',
    refs: [
      { pmid: '33458927', effect: 'yes', combo: true, found: 'Nhũ tương phối phytic acid 2%, dùng 12 tuần: vết thâm mờ dần từ tuần thứ tư.' },
    ],
  },
  {
    ing: 'ing_citric_acid', benefit: 'aging', dose: '20%',
    note: 'Nồng độ 20% cao hơn nhiều so với mức dùng chỉnh pH.',
    refs: [
      { pmid: '9256916', effect: 'mixed', found: 'Lotion 20% so với nền, 3 tháng, đo bằng sinh thiết: thượng bì dày hơn, nhiều glycosaminoglycan hơn, chưa đánh giá nếp nhăn.' },
    ],
  },
  {
    ing: 'ing_tartaric_acid', benefit: 'barrier', dose: '8%',
    note: 'Nồng độ thử cao hơn mức thường dùng.',
    refs: [
      { pmid: '9470910', effect: 'yes', found: 'Kem 8% ở 11 người, 4 tuần: khi bị thử bằng chất tẩy rửa, da mất nước ít hơn vùng bôi kem nền.' },
    ],
  },
  {
    ing: 'ing_gluconolactone', benefit: 'barrier', dose: '8%',
    note: 'Nồng độ thử cao hơn mức thường dùng.',
    refs: [
      { pmid: '9470910', effect: 'yes', found: 'Kem 8% ở 11 người, 4 tuần: khi bị thử bằng chất tẩy rửa, da mất nước ít hơn vùng bôi kem nền.' },
    ],
  },
  {
    ing: 'ing_cetyl_tranexamate_mesylate', benefit: 'dark_spots', dose: '2%',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '32588531', effect: 'yes', found: 'Serum 2% ở 35 phụ nữ, 8 tuần: chỉ số sắc tố giảm 16,9%.' },
    ],
  },
  {
    ing: 'ing_superoxide_dismutase', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '43048782', effect: 'no', found: 'Kem SOD ở người viêm da mạn tính, 2 tuần: chỉ số đỏ da giảm nhưng chưa đủ rõ về thống kê.' },
    ],
  },
  {
    ing: 'ing_sh_oligopeptide_1', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ. Không có nhóm đối chứng.',
    refs: [
      { pmid: '22527430', effect: 'yes', found: 'Serum EGF từ lúa mạch ở 29 phụ nữ, 3 tháng: nếp nhăn nhỏ, bề mặt da và lỗ chân lông cải thiện.' },
    ],
  },
  {
    ing: 'ing_green_tea', benefit: 'oil_control', dose: '2–3%',
    refs: [
      { pmid: '23935347', effect: 'yes', found: 'Thử nửa mặt có giả dược ở 22 người, 60 ngày: lượng dầu giảm rõ hơn bên giả dược.' },
      { pmid: '20846135', effect: 'yes', found: 'Nhũ tương 3% ở 10 nam giới, 8 tuần: lượng dầu ở má giảm.' },
      { pmid: '29394016', effect: 'yes', found: 'Nước dưỡng tóc 2% ở 20 người, 28 ngày: da đầu bớt dầu.' },
      { pmid: '35455861', effect: 'yes', combo: true, found: 'Điện di siêu âm phối chiết xuất tre và lactic acid 5% ở 60 phụ nữ, 5 lần: bã nhờn giảm.' },
    ],
  },
  {
    ing: 'ing_lotus_extract', benefit: 'oil_control',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ và bộ phận cây sen.',
    refs: [
      { pmid: '23935347', effect: 'yes', combo: true, found: 'Phối trà xanh, thử nửa mặt có giả dược ở 22 người, 60 ngày: giảm dầu rõ hơn khi chỉ dùng trà xanh.' },
    ],
  },
  {
    ing: 'ing_adenosine', benefit: 'hair_loss', dose: '0,75%',
    note: 'Nồng độ thử cao hơn mức thường dùng. Người bị rụng tóc nhiều nên khám da liễu.',
    refs: [
      { pmid: '25925959', effect: 'yes', found: 'Lotion 0,75% ở 102 nam giới, 6 tháng: tóc dày lên rõ hơn nhóm dùng niacinamide.' },
      { pmid: '40867538', effect: 'mixed', found: 'Tổng quan 7 thử nghiệm: đều báo tóc bớt rụng, nhưng gộp số liệu thì chưa rõ khác biệt và độ tin cậy thấp.' },
    ],
  },
  {
    ing: 'ing_melatonin', benefit: 'hair_loss',
    note: 'Người bị rụng tóc nhiều nên khám da liễu.',
    refs: [
      { pmid: '38791203', effect: 'mixed', found: 'Tổng quan thử nghiệm bôi: phần lớn chưa chứng minh rõ tác dụng mọc tóc, trừ một thử nghiệm ở phụ nữ.' },
      { pmid: '23766606', effect: 'yes', found: 'Loạt khảo sát dung dịch bôi da đầu: ở 35 nam giới, mật độ tóc tăng sau 3 và 6 tháng, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_melatonin', benefit: 'soothing',
    note: 'Không thay thế kem chống nắng.',
    refs: [
      { pmid: '38791203', effect: 'yes', found: 'Tổng quan các thử nghiệm có giả dược: bôi trước khi tiếp xúc tia UV hoặc bức xạ giúp da bớt đỏ.' },
    ],
  },
  {
    ing: 'ing_palmitamide_mea', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '38408443', effect: 'yes', found: 'Ở 72 người bị chàm tay, 4 tuần: da bớt đỏ và bớt khô hơn nhóm dùng kem dưỡng thường.' },
    ],
  },
  {
    ing: 'ing_lactic_acid', benefit: 'hydration', dose: '5%',
    refs: [
      { pmid: '6336928', effect: 'mixed', found: 'Ở 60 người da khô: lotion 5% làm da bớt khô, nhưng lotion dưỡng thường cũng vậy và loại lactate 12% tốt hơn.' },
    ],
  },
  {
    ing: 'ing_xylitol', benefit: 'hydration', dose: '5%',
    refs: [
      { pmid: '27349297', effect: 'yes', combo: true, found: 'Phối glycerol 5% ở 12 người da khô, 14 ngày: da ẩm hơn và mất nước ít hơn.' },
      { pmid: '15927814', effect: 'yes', combo: true, found: 'Loại 5% phối farnesol 0,02% ở 17 người, 1 tuần: da ẩm hơn vùng bôi giả dược.' },
    ],
  },
  {
    ing: 'ing_hippophae_rhamnoides_fruit_extract', benefit: 'oil_control', dose: '1%',
    refs: [
      { pmid: '21814424', effect: 'yes', found: 'Kem 1% so với kem nền ở 10 người, 8 tuần: lượng dầu ở má giảm.' },
    ],
  },
  {
    ing: 'ing_hippophae_rhamnoides_fruit_extract', benefit: 'barrier', dose: '5%',
    note: 'Tóm tắt nghiên cứu không nêu bộ phận cây.',
    refs: [
      { pmid: '25362595', effect: 'yes', found: 'Nhũ tương 5% so với nền ở 13 nam giới, 84 ngày: da mất nước ít hơn.' },
    ],
  },
  {
    ing: 'ing_hippophae_rhamnoides_fruit_extract', benefit: 'hydration', dose: '5%',
    note: 'Tóm tắt nghiên cứu không nêu bộ phận cây.',
    refs: [
      { pmid: '25362595', effect: 'yes', found: 'Nhũ tương 5% so với nền ở 13 nam giới, 84 ngày: da ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_strontium_chloride_hexahydrate', benefit: 'soothing', dose: '1–5%',
    refs: [
      { pmid: '28250779', effect: 'yes', found: 'Ở 32 người da nhạy cảm bị thử bằng chất tẩy rửa: da bớt đỏ hơn vùng không bôi; nồng độ cao hơn không tốt hơn.' },
    ],
  },
  {
    ing: 'ing_mandelic_acid', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ. Không có nhóm đối chứng.',
    refs: [
      { pmid: '30513536', effect: 'yes', found: 'Bôi mặt ngày hai lần ở 24 người, 4 tuần: độ đàn hồi da mi dưới tăng 25,4%, độ săn chắc tăng 23,8%.' },
      { pmid: '42696337', effect: 'yes', combo: true, found: 'Kem phối rau má, 12 tuần: da nhăn mỏng và độ săn chắc cải thiện so với lúc đầu.' },
    ],
  },
  {
    ing: 'ing_mandelic_acid', benefit: 'hydration', dose: '40% dạng peel',
    note: 'Nồng độ 40% là peel, không dùng cho công thức tại nhà.',
    refs: [
      { pmid: '40095547', effect: 'mixed', found: 'Năm lần peel 40% ở phụ nữ: da ẩm hơn ở nhóm 30–40 tuổi, không tăng ở nhóm 50–60 tuổi; kem dưỡng cũng làm da ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_lactobionic_acid', benefit: 'hydration', dose: '10–40% dạng peel',
    note: 'Các nồng độ này là peel, không dùng cho công thức tại nhà.',
    refs: [
      { pmid: '40095547', effect: 'mixed', found: 'Năm lần peel 40% ở phụ nữ 30–60 tuổi: da ẩm hơn, nhưng nhóm chỉ dùng kem dưỡng cũng tăng.' },
      { pmid: '29318715', effect: 'yes', found: 'Peel 10% và 30% trên hai nửa mặt, 8 lần, kèm kem 5% buổi tối: da ẩm hơn, hai nồng độ như nhau.' },
    ],
  },
  {
    ing: 'ing_saccharide_isomerate', benefit: 'barrier',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '41211697', effect: 'yes', found: 'Thử nửa mặt sau chiếu ánh sáng xung ở 30 người, 7 ngày: hàng rào da hồi phục nhanh hơn bên kem đối chứng.' },
    ],
  },
  {
    ing: 'ing_saccharide_isomerate', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '41211697', effect: 'yes', found: 'Thử nửa mặt sau chiếu ánh sáng xung ở 30 người, 7 ngày: da ẩm hơn bên kem đối chứng.' },
    ],
  },
  {
    ing: 'ing_saccharide_isomerate', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '41211697', effect: 'yes', found: 'Thử nửa mặt sau chiếu ánh sáng xung ở 30 người, 7 ngày: da bớt đỏ và dễ chịu hơn bên kem đối chứng.' },
    ],
  },
  {
    ing: 'ing_saccharide_isomerate', benefit: 'dandruff',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '35279940', effect: 'yes', found: 'So với giả dược ở người có gàu, 28 ngày: vảy gàu giảm rõ hơn.' },
    ],
  },
  {
    ing: 'ing_saccharide_isomerate', benefit: 'oil_control',
    note: 'Chỉ đo trên da đầu.',
    refs: [
      { pmid: '35279940', effect: 'yes', found: 'So với giả dược ở người có gàu, 28 ngày: da đầu bớt dầu hơn.' },
    ],
  },
  {
    ing: 'ing_carnosine', benefit: 'aging',
    note: 'Chưa tìm được thử nghiệm riêng chất này trên người.',
    refs: [
      { pmid: '30199874', effect: 'yes', found: 'Trên mẫu da người nuôi trong phòng thí nghiệm: giảm các sản phẩm đường hoá liên quan tới lão hoá da.' },
    ],
  },
  {
    ing: 'ing_licochalcone_a', benefit: 'acne',
    note: 'Đều thử trong kem phối nhiều hoạt chất.',
    refs: [
      { pmid: '33150170', effect: 'yes', combo: true, found: 'Kem phối salicylic acid và L-carnitine, thử nửa mặt ở 50 người đã trị mụn: sau 12 tuần ít nốt mụn hơn bên kem nền.' },
      { pmid: '31587493', effect: 'yes', combo: true, found: 'Kem phối L-carnitine, dùng kèm trị liệu ánh sáng, thử nửa mặt ở 29 người: nốt mụn giảm nhiều hơn bên kem nền.' },
    ],
  },
  {
    ing: 'ing_carnitine', benefit: 'acne',
    note: 'Đều thử trong kem phối nhiều hoạt chất.',
    refs: [
      { pmid: '33150170', effect: 'yes', combo: true, found: 'Kem phối licochalcone A và salicylic acid, thử nửa mặt ở 50 người đã trị mụn: sau 12 tuần ít nốt mụn hơn bên kem nền.' },
      { pmid: '31587493', effect: 'yes', combo: true, found: 'Kem phối licochalcone A, dùng kèm trị liệu ánh sáng, thử nửa mặt ở 29 người: nốt mụn giảm nhiều hơn bên kem nền.' },
    ],
  },
  {
    ing: 'ing_hesperidin_methyl_chalcone', benefit: 'soothing',
    note: 'Chưa tìm được thử nghiệm riêng chất này trên da người.',
    refs: [
      { pmid: '30233225', effect: 'yes', found: 'Trên mẫu da người trong phòng thí nghiệm: ít mạch máu giãn và ít tín hiệu viêm hơn.' },
    ],
  },
  {
    ing: 'ing_pongamia_glabra_seed_oil', benefit: 'soothing',
    note: 'Chưa tìm được thử nghiệm riêng chất này trên da người.',
    refs: [
      { pmid: '30233225', effect: 'yes', found: 'Trên tế bào da trong phòng thí nghiệm: giảm tín hiệu gây viêm.' },
    ],
  },
  {
    ing: 'ing_dihydroavenanthramide_d', benefit: 'soothing',
    note: 'Chưa tìm được thử nghiệm riêng chất này trên da người.',
    refs: [
      { pmid: '27892633', effect: 'yes', found: 'Trên tế bào: hạn chế tín hiệu gây ngứa và gây viêm.' },
    ],
  },
  {
    ing: 'ing_boswellia_serrata_extract', benefit: 'aging', dose: '0,5% boswellic acid',
    note: 'Thử boswellic acid tách từ nhựa cây, không phải mọi loại chiết xuất.',
    refs: [
      { pmid: '20136919', effect: 'yes', found: 'Thử nửa mặt có giả dược ở 15 phụ nữ, 30 ngày: nếp nhăn nhỏ và độ sần giảm, da đàn hồi hơn.' },
    ],
  },
  {
    ing: 'ing_boswellia_serrata_extract', benefit: 'oil_control', dose: '0,5% boswellic acid',
    note: 'Thử boswellic acid tách từ nhựa cây, không phải mọi loại chiết xuất.',
    refs: [
      { pmid: '20136919', effect: 'yes', found: 'Thử nửa mặt có giả dược ở 15 phụ nữ, 30 ngày: lượng dầu trên da giảm.' },
    ],
  },
  {
    ing: 'ing_crocus_sativus_stigma_extract', benefit: 'hydration', dose: '3%',
    note: 'Nồng độ thử cao hơn mức thường dùng. Tóm tắt không nêu số người.',
    refs: [
      { pmid: '25362612', effect: 'yes', found: 'Kem 3% chiết xuất nghệ tây so với kem nền, 8 tuần: da ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_hypericum_perforatum_extract', benefit: 'soothing', dose: 'chuẩn hoá 1,5% hyperforin',
    note: 'Có thể làm da nhạy cảm với nắng.',
    refs: [
      { pmid: '12634994', effect: 'yes', found: 'Thử nửa người có giả dược ở 21 người viêm da cơ địa, 28 ngày: da bớt viêm hơn bên kem nền.' },
    ],
  },
  {
    ing: 'ing_sclerocarya_birrea_seed_oil', benefit: 'hydration',
    refs: [
      { pmid: '26528587', effect: 'yes', found: 'Dầu marula ở 20 phụ nữ: có tác dụng dưỡng ẩm và giữ nước ở mức vừa phải, không gây kích ứng.' },
    ],
  },
  {
    ing: 'ing_moringa_oleifera_leaf_extract', benefit: 'aging', dose: '3%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '25097471', effect: 'yes', found: 'Kem 3% so với kem nền, 3 tháng: chỉ số độ sần và nếp nhăn cải thiện, kem nền thì không.' },
    ],
  },
  {
    ing: 'ing_magnesium_ascorbyl_phosphate', benefit: 'dark_spots', dose: '5%',
    note: 'Nồng độ thử cao hơn mức thường dùng.',
    refs: [
      { pmid: '24168559', effect: 'yes', combo: true, found: 'Bôi 5% kèm chiếu ánh sáng ở 65 người nám khó trị, 12 tuần: điểm nám giảm 69,3%, không tách được phần của riêng chất này.' },
      { pmid: '39376788', effect: 'mixed', combo: true, found: 'Kem phối niacinamide 10% ở 50 phụ nữ bị nám, 60 ngày: điểm nám giảm 32%, thấp hơn hydroquinone 4% (43%).' },
    ],
  },
  {
    ing: 'ing_propanediol', benefit: 'hydration', dose: '5–15%',
    refs: [
      { pmid: '37699769', effect: 'yes', found: 'Ở 30 phụ nữ, đo trong 8 giờ sau khi bôi: da ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_propanediol', benefit: 'barrier', dose: '15%',
    note: 'Nồng độ thử cao hơn mức thường dùng.',
    refs: [
      { pmid: '37699769', effect: 'yes', found: 'Ở 30 phụ nữ, đo trong 8 giờ: mức 15% giảm mất nước qua da nhiều hơn mức thấp; thêm glycerin thì tốt hơn nữa.' },
    ],
  },
  {
    ing: 'ing_propylene_glycol', benefit: 'dandruff',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '2970946', effect: 'yes', combo: true, found: 'Dung dịch phối ethanol dùng kèm dầu gội: người thử đánh giá có hiệu quả với gàu, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_hydrogen_peroxide', benefit: 'acne', dose: '1% dạng kem ổn định',
    note: 'Không dùng nước oxy già sát trùng để thay thế.',
    refs: [
      { pmid: '12740158', effect: 'yes', found: 'Kem 1% ở 60 người, 8 tuần: nốt mụn viêm giảm 58%, tương đương benzoyl peroxide 4% (61%) và ít gây đỏ hơn.' },
    ],
  },
  {
    ing: 'ing_achillea_millefolium_extract', benefit: 'soothing',
    note: 'Thử chiết xuất trong dầu. Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '28163113', effect: 'yes', found: 'Bôi 7 ngày lên da bị kích ứng bằng chất tẩy rửa: độ đỏ trở lại mức ban đầu.' },
    ],
  },
  {
    ing: 'ing_aesculus_hippocastanum_seed_extract', benefit: 'aging', dose: '3%',
    note: 'Tóm tắt nghiên cứu không nêu bộ phận cây.',
    refs: [
      { pmid: '17111071', effect: 'yes', found: 'Gel 3% quanh mắt ở 40 phụ nữ, 9 tuần: điểm nếp nhăn giảm so với nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_phenoxyethanol', benefit: 'acne',
    note: 'Đây là chất bảo quản; thử chung với octenidine, không có nhóm đối chứng.',
    refs: [
      { pmid: '18853079', effect: 'yes', combo: true, found: 'Phối octenidine ở 30 người bị mụn viêm, 6 tuần: phần lớn giảm hơn một nửa số nốt mụn.' },
    ],
  },
  {
    ing: 'ing_octenidine_hcl', benefit: 'acne',
    note: 'Thử chung với phenoxyethanol, không có nhóm đối chứng.',
    refs: [
      { pmid: '18853079', effect: 'yes', combo: true, found: 'Phối phenoxyethanol ở 30 người bị mụn viêm, 6 tuần: phần lớn giảm hơn một nửa số nốt mụn.' },
    ],
  },
  {
    ing: 'ing_aloe_ferox_leaf_extract', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '24991119', effect: 'yes', found: 'Bôi cẳng tay phụ nữ: da bớt đỏ gần bằng gel hydrocortisone.' },
    ],
  },
  {
    ing: 'ing_aloe_ferox_leaf_extract', benefit: 'hydration',
    refs: [
      { pmid: '24991119', effect: 'no', found: 'Bôi cẳng tay phụ nữ: da khô hơn so với giả dược, khác với lô hội thường.' },
    ],
  },
  {
    ing: 'ing_aloe', benefit: 'soothing',
    refs: [
      { pmid: '24991119', effect: 'yes', found: 'Bôi cẳng tay phụ nữ: da bớt đỏ gần bằng gel hydrocortisone.' },
    ],
  },
  {
    ing: 'ing_althaea_officinalis_root_extract', benefit: 'soothing', dose: '1%',
    note: 'Thử ở trẻ bị chàm. Tóm tắt không nêu số người và bộ phận cây.',
    refs: [
      { pmid: '33034099', effect: 'yes', found: 'Thuốc mỡ 1% ở trẻ bị chàm, 4 tuần: mức viêm giảm nhiều hơn hydrocortisone 1%.' },
    ],
  },
  {
    ing: 'ing_palmitoyl_tripeptide38', benefit: 'aging',
    note: 'Thử trong serum phối nhiều hoạt chất, không có nhóm đối chứng.',
    refs: [
      { pmid: '33103342', effect: 'yes', combo: true, found: 'Serum phối vitamin C và E: độ sần của da giảm 8–9%, da bớt đỏ và đều màu hơn.' },
    ],
  },
  {
    ing: 'ing_coenzyme_q10', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '22515083', effect: 'yes', combo: true, found: 'Hạt nano phối retinyl palmitate và vitamin E, 21 ngày: nếp nhăn giảm so với kem đối chứng.' },
    ],
  },
  {
    ing: 'ing_retinyl_palmitate', benefit: 'aging',
    note: 'Phụ nữ mang thai nên tránh nhóm retinoid.',
    refs: [
      { pmid: '22515083', effect: 'yes', combo: true, found: 'Hạt nano phối coenzyme Q10 và vitamin E, 21 ngày: nếp nhăn giảm so với kem đối chứng.' },
      { pmid: '29363259', effect: 'yes', found: 'Hai kem bán sẵn có retinyl palmitate ở 11 nam giới, 60 ngày: chỉ số nếp nhăn giảm khoảng 7–8%, không có giả dược.' },
    ],
  },
  {
    ing: 'ing_naringenin', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '38831914', effect: 'yes', found: 'Gel thử trên da bị kích thích bằng methyl nicotinate: phản ứng viêm giảm so với gel nền.' },
      { pmid: '43047200', effect: 'yes', found: 'Bôi ngoài da: tác giả ghi nhận da bớt đỏ, tóm tắt không nêu nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_naringenin', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu số người và nhóm đối chứng.',
    refs: [
      { pmid: '43047200', effect: 'yes', found: 'Bôi ngoài da: nếp nhăn, độ đàn hồi và độ ẩm cải thiện.' },
    ],
  },
  {
    ing: 'ing_apigenin', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '27279007', effect: 'yes', found: 'Kem apigenin so với kem không có: da đàn hồi hơn, nếp nhăn nhỏ ngắn lại.' },
    ],
  },
  {
    ing: 'ing_apigenin', benefit: 'soothing',
    refs: [
      { pmid: '38831914', effect: 'no', found: 'Gel thử trên da bị kích thích bằng methyl nicotinate: không giảm rõ phản ứng viêm so với gel nền.' },
    ],
  },
  {
    ing: 'ing_kaempferol', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '38831914', effect: 'mixed', found: 'Gel thử trên da bị kích thích bằng methyl nicotinate: có dấu hiệu giảm viêm nhưng không rõ bằng naringenin.' },
    ],
  },
  {
    ing: 'ing_chlorogenic_acid', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '38831914', effect: 'mixed', found: 'Gel thử trên da bị kích thích bằng methyl nicotinate: có dấu hiệu giảm viêm nhưng không rõ bằng naringenin.' },
    ],
  },
  {
    ing: 'ing_ammonium_glycyrrhizate', benefit: 'soothing',
    note: 'Dùng dạng bọc liposome. Tóm tắt không nêu số người.',
    refs: [
      { pmid: '32535351', effect: 'yes', found: 'Dạng liposome bôi trên người khoẻ mạnh: phản ứng viêm da giảm.' },
    ],
  },
  {
    ing: 'ing_angelica_gigas_root_extract', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '35460310', effect: 'yes', found: 'Lotion thử nửa mặt có giả dược, 8 tuần: vết chân chim giảm rõ hơn bên giả dược.' },
    ],
  },
  {
    ing: 'ing_punica_granatum_extract', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '25610348', effect: 'yes', found: 'Vi nhũ tương thử nửa mặt ở 11 người, 12 tuần: chỉ số sắc tố giảm.' },
    ],
  },
  {
    ing: 'ing_punica_granatum_extract', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '25610348', effect: 'yes', found: 'Vi nhũ tương thử nửa mặt ở 11 người, 12 tuần: chỉ số đỏ da giảm.' },
    ],
  },
  {
    ing: 'ing_punica_granatum_extract', benefit: 'aging',
    note: 'Thử chung với nhiều chiết xuất.',
    refs: [
      { pmid: '26203268', effect: 'yes', combo: true, found: 'Kem 2% phối bạch quả, sung và dâu tằm ở 21 phụ nữ, 56 ngày: nếp nhăn nông và ngắn hơn so với giả dược.' },
    ],
  },
  {
    ing: 'ing_ficus_carica_fruit_extract', benefit: 'aging',
    note: 'Thử chung với nhiều chiết xuất.',
    refs: [
      { pmid: '26203268', effect: 'yes', combo: true, found: 'Kem 2% phối lựu, bạch quả và dâu tằm ở 21 phụ nữ, 56 ngày: nếp nhăn nông và ngắn hơn so với giả dược.' },
    ],
  },
  {
    ing: 'ing_morus_alba_fruit_extract', benefit: 'aging',
    note: 'Thử chung với nhiều chiết xuất.',
    refs: [
      { pmid: '26203268', effect: 'yes', combo: true, found: 'Kem 2% phối lựu, bạch quả và sung ở 21 phụ nữ, 56 ngày: nếp nhăn nông và ngắn hơn so với giả dược.' },
    ],
  },
  {
    ing: 'ing_ginkgo_extract', benefit: 'aging',
    note: 'Thử chung với nhiều chiết xuất.',
    refs: [
      { pmid: '26203268', effect: 'yes', combo: true, found: 'Kem 2% phối lựu, sung và dâu tằm ở 21 phụ nữ, 56 ngày: nếp nhăn nông và ngắn hơn so với giả dược.' },
    ],
  },
  {
    ing: 'ing_ginkgo_extract', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu nhóm đối chứng.',
    refs: [
      { pmid: '25226010', effect: 'yes', combo: true, found: 'Kem có trà xanh và bạch quả ở 48 người, 30 ngày: da ẩm hơn và bề mặt mịn hơn.' },
    ],
  },
  {
    ing: 'ing_green_tea', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu nhóm đối chứng.',
    refs: [
      { pmid: '25226010', effect: 'yes', combo: true, found: 'Kem có trà xanh và bạch quả ở 48 người, 30 ngày: da ẩm hơn và bề mặt mịn hơn.' },
    ],
  },
  {
    ing: 'ing_ficus_carica_fruit_extract', benefit: 'soothing',
    refs: [
      { pmid: '29154073', effect: 'yes', found: 'Ở 45 trẻ bị chàm, 2 tuần: mức viêm và ngứa giảm nhiều hơn hydrocortisone 1% và kem nền.' },
    ],
  },
  {
    ing: 'ing_ficus_carica_fruit_extract', benefit: 'hydration', dose: '4%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '25593393', effect: 'yes', found: 'Kem 4% so với kem nền, 8 tuần: da ẩm hơn và mất nước ít hơn.' },
    ],
  },
  {
    ing: 'ing_ficus_carica_fruit_extract', benefit: 'oil_control', dose: '4%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '25593393', effect: 'yes', found: 'Kem 4% so với kem nền, 8 tuần: lượng dầu trên má giảm.' },
    ],
  },
  {
    ing: 'ing_ficus_carica_fruit_extract', benefit: 'dark_spots', dose: '4%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '25593393', effect: 'yes', found: 'Kem 4% so với kem nền, 8 tuần: chỉ số sắc tố giảm.' },
    ],
  },
  {
    ing: 'ing_arginine', benefit: 'acne',
    note: 'Thử trong sữa rửa mặt, không tách được phần của riêng chất này.',
    refs: [
      { pmid: '31347768', effect: 'yes', combo: true, found: 'Sữa rửa mặt phối tromethamine ở 34 nam giới, 4 tuần: mụn viêm giảm, nhóm đối chứng không giảm rõ.' },
    ],
  },
  {
    ing: 'ing_tromethamine', benefit: 'acne',
    note: 'Thử trong sữa rửa mặt, không tách được phần của riêng chất này.',
    refs: [
      { pmid: '31347768', effect: 'yes', combo: true, found: 'Sữa rửa mặt phối arginine ở 34 nam giới, 4 tuần: mụn viêm giảm, nhóm đối chứng không giảm rõ.' },
    ],
  },
  {
    ing: 'ing_ascorbyl_palmitate', benefit: 'oil_control',
    refs: [
      { pmid: '27756097', effect: 'yes', combo: true, found: 'Nhũ tương phối sodium ascorbyl phosphate, thử nửa mặt ở 11 phụ nữ, 90 ngày: lượng dầu giảm hơn bên giả dược.' },
    ],
  },
  {
    ing: 'ing_ascorbyl_palmitate', benefit: 'soothing',
    note: 'Không dùng thay kem chống nắng.',
    refs: [
      { pmid: '19245494', effect: 'no', found: 'Bôi trước khi chiếu tia UVB: da không bớt đỏ.' },
    ],
  },
  {
    ing: 'ing_sodium_ascorbyl_phosphate', benefit: 'oil_control',
    refs: [
      { pmid: '27756097', effect: 'yes', combo: true, found: 'Nhũ tương phối ascorbyl palmitate, thử nửa mặt ở 11 phụ nữ, 90 ngày: lượng dầu giảm hơn bên giả dược.' },
    ],
  },
  {
    ing: 'ing_asiaticoside', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ và nhóm đối chứng.',
    refs: [
      { pmid: '18452433', effect: 'yes', found: 'Kem quanh mắt ở 27 phụ nữ, 12 tuần: 65% người có vết chân chim cải thiện.' },
    ],
  },
  {
    ing: 'ing_astaxanthin', benefit: 'aging',
    note: 'Có thử nghiệm vừa bôi vừa uống nên không tách được phần của dạng bôi.',
    refs: [
      { pmid: '22428137', effect: 'yes', combo: true, found: 'Vừa uống vừa bôi ở 30 phụ nữ, 8 tuần: nếp nhăn, đốm nâu và độ đàn hồi cải thiện, không có giả dược.' },
      { pmid: '37608511', effect: 'yes', combo: true, found: 'Sản phẩm phối vitamin C ở 32 người, 12 tuần: nếp nhăn nhỏ cải thiện, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_haematococcus_pluvialis_extract', benefit: 'aging',
    note: 'Vừa bôi vừa uống nên không tách được phần của dạng bôi.',
    refs: [
      { pmid: '22428137', effect: 'yes', combo: true, found: 'Astaxanthin từ vi tảo này, vừa uống vừa bôi ở 30 phụ nữ, 8 tuần: nếp nhăn và độ đàn hồi cải thiện.' },
    ],
  },
  {
    ing: 'ing_bentonite', benefit: 'soothing',
    note: 'Thử ở trẻ bị hăm tã. Tóm tắt không nêu nồng độ và số người.',
    refs: [
      { pmid: '26831423', effect: 'yes', found: 'Ở trẻ hăm tã: 88% bắt đầu đỡ trong 6 giờ đầu, nhóm dùng kem cúc kim tiền là 54%.' },
    ],
  },
  {
    ing: 'ing_calendula_officinalis_flower_extract', benefit: 'aging',
    refs: [
      { pmid: '21928714', effect: 'mixed', found: 'Kem so với kem nền ở 21 người, 8 tuần: vài chỉ số săn chắc cải thiện, đa số chỉ số đàn hồi không đổi.' },
    ],
  },
  {
    ing: 'ing_bladderwrack', benefit: 'aging', dose: '1%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '11917251', effect: 'yes', found: 'Gel 1% trên má, 5 tuần: da đàn hồi hơn so với đối chứng.' },
    ],
  },
  {
    ing: 'ing_folic_acid', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '18254806', effect: 'yes', combo: true, found: 'Kem phối creatine: da săn hơn, nếp nhăn nông hơn vùng không bôi.' },
    ],
  },
  {
    ing: 'ing_creatine', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '18254806', effect: 'yes', combo: true, found: 'Kem phối folic acid: da săn hơn, nếp nhăn nông hơn vùng không bôi.' },
    ],
  },
  {
    ing: 'ing_plukenetia_volubilis_seed_oil', benefit: 'hydration',
    refs: [
      { pmid: '31441999', effect: 'yes', found: 'Ở 13 người: da bớt khô và ẩm hơn, tương đương dầu ô liu.' },
    ],
  },
  {
    ing: 'ing_shea', benefit: 'soothing',
    note: 'Thử trong kem phối nhiều chất.',
    refs: [
      { pmid: '41134387', effect: 'yes', combo: true, found: 'Kem phối dầu argan, thử nửa mặt sau laser ở 20 người: da bớt đỏ và ẩm hơn bên giả dược.' },
      { pmid: '25345257', effect: 'yes', combo: true, found: 'Kem phối dầu argan ở người bị chàm nhẹ, 4 tuần: mức viêm giảm, không khác rõ hydrocortisone 1%.' },
    ],
  },
  {
    ing: 'ing_argan', benefit: 'soothing',
    note: 'Thử trong kem phối nhiều chất.',
    refs: [
      { pmid: '41134387', effect: 'yes', combo: true, found: 'Kem phối bơ hạt mỡ, thử nửa mặt sau laser ở 20 người: da bớt đỏ và ẩm hơn bên giả dược.' },
      { pmid: '25345257', effect: 'yes', combo: true, found: 'Kem phối bơ hạt mỡ ở người bị chàm nhẹ, 4 tuần: mức viêm giảm, không khác rõ hydrocortisone 1%.' },
    ],
  },
  {
    ing: 'ing_bis_ethylhexyl_benzylmalonate', benefit: 'oil_control', dose: '2%',
    refs: [
      { pmid: '22956882', effect: 'yes', found: 'Nhũ tương 2% so với giả dược ở 44 người da dầu, 8 tuần: lượng dầu giảm.' },
    ],
  },
  {
    ing: 'ing_bis_ethylhexyl_benzylmalonate', benefit: 'acne', dose: '2%',
    refs: [
      { pmid: '22956882', effect: 'yes', found: 'Nhũ tương 2% so với giả dược ở 44 người da dầu, 8 tuần: nốt mụn đỏ giảm.' },
    ],
  },
  {
    ing: 'ing_benzoyl_peroxide', benefit: 'acne', dose: '4–5%',
    note: 'Đây là thuốc trị mụn, không tự pha vào mỹ phẩm.',
    refs: [
      { pmid: '12740158', effect: 'yes', found: 'Gel 4% ở 60 người, 8 tuần: nốt mụn viêm giảm 61%, hay gây đỏ hơn kem hydrogen peroxide 1%.' },
      { pmid: '10671963', effect: 'yes', found: 'Kem 5% ở 41 người, 8 tuần: hơn kem nền, nhưng hay gây khô và bong da.' },
      { pmid: '14708455', effect: 'yes', found: 'Gel 5% ở 37 người, 12 tuần: mụn viêm giảm 60%, mụn không viêm giảm 54%.' },
      { pmid: '157264', effect: 'yes', found: 'Gel 5% giảm mụn khi so với retinoic acid 0,05%.' },
      { pmid: '6453695', effect: 'yes', found: 'Thử 3%, 5% và 10% ở 50 người bị mụn: số nốt mụn giảm.' },
      { pmid: '17655969', effect: 'yes', combo: true, found: 'Gel phối adapalene ở 517 người: giảm mụn tốt hơn dùng từng chất.' },
      { pmid: '17309451', effect: 'yes', combo: true, found: 'Phối clindamycin, 12 tuần: tổng số nốt mụn giảm khoảng 70%.' },
    ],
  },
  {
    ing: 'ing_isosorbide_dicaprylate', benefit: 'hydration', dose: '2%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '28543784', effect: 'yes', found: 'Lotion 2% so với giả dược và glycerol 2%: da ẩm hơn cả hai.' },
    ],
  },
  {
    ing: 'ing_caprylic_acid', benefit: 'acne',
    note: 'Thử trong hỗn hợp ba chất, tóm tắt không nêu nhóm đối chứng.',
    refs: [
      { pmid: '34771112', effect: 'yes', combo: true, found: 'Hỗn hợp propanediol, caprylic acid và xylitol, 28 ngày: da bớt dầu và ít nốt viêm hơn.' },
    ],
  },
  {
    ing: 'ing_xylitol', benefit: 'acne',
    note: 'Thử trong hỗn hợp ba chất, tóm tắt không nêu nhóm đối chứng.',
    refs: [
      { pmid: '34771112', effect: 'yes', combo: true, found: 'Hỗn hợp propanediol, caprylic acid và xylitol, 28 ngày: da bớt dầu và ít nốt viêm hơn.' },
    ],
  },
  {
    ing: 'ing_propanediol', benefit: 'acne',
    note: 'Thử trong hỗn hợp ba chất, tóm tắt không nêu nhóm đối chứng.',
    refs: [
      { pmid: '34771112', effect: 'yes', combo: true, found: 'Hỗn hợp propanediol, caprylic acid và xylitol, 28 ngày: da bớt dầu và ít nốt viêm hơn.' },
    ],
  },
  {
    ing: 'ing_castanea_sativa_leaf_extract', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '24188328', effect: 'yes', found: 'Kem có chiết xuất lá dẻ: da ẩm hơn, kéo dài ít nhất 4 giờ.' },
      { pmid: '34683927', effect: 'yes', found: 'Nhũ tương thử có giả dược: da ẩm hơn, hàng rào da không bị ảnh hưởng.' },
    ],
  },
  {
    ing: 'ing_castanea_sativa_leaf_extract', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '34683927', effect: 'yes', found: 'Nhũ tương thử có giả dược: da đàn hồi hơn, nếp nhăn giảm.' },
    ],
  },
  {
    ing: 'ing_sodium_salicylate', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '20883290', effect: 'yes', found: 'Bôi hằng ngày so với giả dược: độ sâu nếp nhăn giảm 8,2% sau 4 tuần và 11,4% sau 8 tuần.' },
    ],
  },
  {
    ing: 'ing_centella', benefit: 'dark_spots',
    note: 'Thử chung với nhiều hoạt chất.',
    refs: [
      { pmid: '33938432', effect: 'yes', combo: true, found: 'Serum phối galactomyces và panthenol ở 51 người, 8 tuần: vết sạm mờ hơn giả dược ở một phần người thử.' },
    ],
  },
  {
    ing: 'ing_panthenol', benefit: 'dark_spots',
    note: 'Thử chung với nhiều hoạt chất.',
    refs: [
      { pmid: '33938432', effect: 'yes', combo: true, found: 'Serum phối galactomyces và rau má ở 51 người, 8 tuần: vết sạm mờ hơn giả dược ở một phần người thử.' },
    ],
  },
  {
    ing: 'ing_echinacea_purpurea_extract', benefit: 'soothing',
    note: 'Người dị ứng họ Cúc nên thử trước.',
    refs: [
      { pmid: '28610718', effect: 'yes', found: 'Kem ở người bị chàm: mức viêm tại chỗ giảm nhiều hơn kem so sánh.' },
      { pmid: '30538520', effect: 'yes', found: 'Nhũ tương ở 55 người ngứa da, 2 tuần: da bớt đỏ và bớt khô, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_echinacea_purpurea_extract', benefit: 'hydration',
    note: 'Nhóm nhỏ. Người dị ứng họ Cúc nên thử trước.',
    refs: [
      { pmid: '20384903', effect: 'yes', found: 'Kem và gel ở 10 người, 1 tháng: da ẩm hơn, tóm tắt không nêu nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_echinacea_purpurea_extract', benefit: 'aging',
    note: 'Nhóm nhỏ. Người dị ứng họ Cúc nên thử trước.',
    refs: [
      { pmid: '20384903', effect: 'yes', found: 'Kem và gel ở 10 người, 1 tháng: nếp nhăn giảm 9–15%, tóm tắt không nêu nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_chitin', benefit: 'aging', dose: '0,5–2%',
    note: 'Thử dạng chitin-glucan, không phải chitin thường.',
    refs: [
      { pmid: '19099547', effect: 'yes', found: 'Chitin-glucan ở 20 nam giới, 16 tuần: da săn hơn và bớt sần so với giả dược.' },
    ],
  },
  {
    ing: 'ing_chitin', benefit: 'hydration', dose: '0,5–2%',
    note: 'Thử dạng chitin-glucan, không phải chitin thường.',
    refs: [
      { pmid: '19099547', effect: 'yes', found: 'Chitin-glucan ở 13 người da nhạy cảm, 6 tuần, có giả dược: da ẩm dần lên.' },
    ],
  },
  {
    ing: 'ing_chlorhexidine_digluconate', benefit: 'acne', dose: '4%',
    note: 'Nồng độ thử là chất rửa sát khuẩn, cao hơn mức cho mỹ phẩm. Tránh mắt và tai.',
    refs: [
      { pmid: '2956067', effect: 'yes', found: 'Ba thử nghiệm sữa rửa 4%: số sẩn và mụn mủ giảm rõ.' },
    ],
  },
  {
    ing: 'ing_chloroxylenol', benefit: 'acne', dose: '0,5%',
    note: 'Thử chung với chất khác.',
    refs: [
      { pmid: '14708455', effect: 'yes', combo: true, found: 'Kem phối salicylic acid 2% ở 37 người, 12 tuần: mụn viêm giảm 62%, tương đương benzoyl peroxide 5%.' },
      { pmid: '10671963', effect: 'yes', combo: true, found: 'Kem phối zinc oxide ở 41 người, 8 tuần: hơn kem nền, không khác rõ benzoyl peroxide 5%.' },
    ],
  },
  {
    ing: 'ing_chrysanthellum_indicum_extract', benefit: 'soothing',
    note: 'Thử ở người da rosacea.',
    refs: [
      { pmid: '16164709', effect: 'yes', found: 'Kem so với giả dược ở 246 người da rosacea, 12 tuần: da bớt đỏ rõ hơn.' },
    ],
  },
  {
    ing: 'ing_gardenia_jasminoides_fruit_extract', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu số người và bộ phận cây.',
    refs: [
      { pmid: '36902379', effect: 'yes', found: 'So với giả dược: số nếp nhăn giảm 21%.' },
    ],
  },
  {
    ing: 'ing_ci_75300', benefit: 'soothing', dose: '2%',
    note: 'Thử ở người đang xạ trị; nồng độ cao hơn mức thường dùng. Chất này nhuộm vàng da.',
    refs: [
      { pmid: '40145664', effect: 'yes', found: 'Gel curcumin 2% ở 52 người xạ trị: tuần đầu ít đỏ và ít kích ứng hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_cichorium_intybus_root_extract', benefit: 'barrier',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '27161285', effect: 'yes', found: 'Ở 50 phụ nữ, 28 ngày: da mất nước ít hơn so với vùng bôi nền và vùng không bôi.' },
    ],
  },
  {
    ing: 'ing_ciclopirox_olamine', benefit: 'dandruff', dose: '1,5%',
    note: 'Đây là thuốc kháng nấm; nồng độ thử cao hơn mức cho mỹ phẩm.',
    refs: [
      { pmid: '17520465', effect: 'yes', found: 'Dầu gội 1,5% ở 350 người, 4 tuần: hơn giả dược về ngứa và bong vảy.' },
      { pmid: '14660265', effect: 'yes', found: 'Dầu gội 1,5% ở 64 người có gàu, 4 tuần: tác giả kết luận trị gàu thành công khi so với ketoconazole 2%.' },
      { pmid: '12060502', effect: 'yes', combo: true, found: 'Dầu gội phối salicylic acid 3% ở 154 người: gàu giảm, bớt ngứa hơn ketoconazole 2%.' },
    ],
  },
  {
    ing: 'ing_cinnamomum_tamala_leaf_extract', benefit: 'oil_control',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '31680410', effect: 'yes', found: 'Gel nhũ tương thử nửa mặt có giả dược ở 13 phụ nữ: da bớt dầu, lỗ chân lông nhỏ hơn.' },
    ],
  },
  {
    ing: 'ing_cinnamomum_tamala_leaf_extract', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '31680410', effect: 'yes', found: 'Gel nhũ tương thử nửa mặt có giả dược ở 13 phụ nữ: chỉ số sắc tố giảm.' },
    ],
  },
  {
    ing: 'ing_acetyl_zingerone', benefit: 'aging', dose: '1%',
    refs: [
      { pmid: '32369655', effect: 'yes', found: 'Kem 1% so với kem nền ở 31 người, 8 tuần: nếp nhăn mờ hơn.' },
    ],
  },
  {
    ing: 'ing_acetyl_zingerone', benefit: 'dark_spots', dose: '1%',
    refs: [
      { pmid: '32369655', effect: 'yes', found: 'Kem 1% so với kem nền ở 31 người, 8 tuần: vùng sạm và đỏ mờ hơn.' },
    ],
  },
  {
    ing: 'ing_lycopene', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '33151615', effect: 'yes', combo: true, found: 'Kem phối chiết xuất cám lúa mì ở người bị nám: điểm nám giảm nhiều hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_crithmum_maritimum_extract', benefit: 'barrier', dose: '0,05–0,1%',
    refs: [
      { pmid: '22151937', effect: 'yes', found: 'Bôi 14 ngày ở 12 người: sau khi bị tổn thương, hàng rào da hồi phục nhanh hơn vùng bôi giả dược.' },
    ],
  },
  {
    ing: 'ing_cydonia_oblonga_fruit_extract', benefit: 'hydration', dose: '4%',
    refs: [
      { pmid: '38131920', effect: 'yes', found: 'Gel nhũ tương 4% ở 13 phụ nữ, 3 tháng, có đối chứng: da ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_cyperus_rotundus_root_extract', benefit: 'dark_spots',
    note: 'Thử dạng tinh dầu, không phải chiết xuất thường.',
    refs: [
      { pmid: '34618367', effect: 'yes', found: 'Tinh dầu ở 153 người thâm nách, có nhóm giả dược và hydroquinone: vùng thâm sáng lên, ngang hydroquinone.' },
    ],
  },
  {
    ing: 'ing_cyperus_rotundus_root_extract', benefit: 'soothing',
    note: 'Thử dạng tinh dầu sau triệt lông bằng laser.',
    refs: [
      { pmid: '34132024', effect: 'yes', found: 'Tinh dầu ở 153 người sau triệt lông bằng laser: mức giảm đỏ không khác hydrocortisone.' },
    ],
  },
  {
    ing: 'ing_oxidized_glutathione', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '25378941', effect: 'yes', found: 'So với giả dược ở 30 phụ nữ, 10 tuần: chỉ số sắc tố thấp hơn.' },
    ],
  },
  {
    ing: 'ing_oxidized_glutathione', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '25378941', effect: 'yes', found: 'So với giả dược ở 30 phụ nữ, 10 tuần: da ẩm và mịn hơn, ít nếp nhăn hơn.' },
    ],
  },
  {
    ing: 'ing_decapeptide_12', benefit: 'dark_spots', dose: '0,01%',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '23839199', effect: 'yes', combo: true, found: 'Bộ sản phẩm phối glycolic acid 20% và kem chống nắng ở 33 phụ nữ bị nám, 16 tuần: điểm nám giảm 60%.' },
    ],
  },
  {
    ing: 'ing_decapeptide_12', benefit: 'aging',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '22401652', effect: 'yes', combo: true, found: 'Bộ sản phẩm dưỡng sáng ở 15 phụ nữ, 24 tuần: mức tổn thương do nắng giảm.' },
    ],
  },
  {
    ing: 'ing_dihydromyricetin', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ và nhóm đối chứng.',
    refs: [
      { pmid: '42034839', effect: 'yes', found: 'Serum ở 60 người: da bớt sần, nếp nhăn mờ hơn.' },
    ],
  },
  {
    ing: 'ing_diosmin', benefit: 'soothing', dose: '2%',
    note: 'Chưa tìm được thử nghiệm riêng chất này trên người.',
    refs: [
      { pmid: '30203575', effect: 'yes', found: 'Kem 2% trên mẫu da người nuôi ngoài cơ thể: mạch bớt giãn, tín hiệu viêm giảm so với kem giả dược.' },
    ],
  },
  {
    ing: 'ing_diospyros_kaki_leaf_extract', benefit: 'oil_control',
    refs: [
      { pmid: '26137233', effect: 'yes', combo: true, found: 'Sữa rửa mặt phối hai chiết xuất khác ở 23 người: da bớt dầu, lỗ chân lông nhỏ hơn sữa rửa đối chứng.' },
    ],
  },
  {
    ing: 'ing_equisetum_arvense_extract', benefit: 'aging',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '39731284', effect: 'yes', combo: true, found: 'Kem phối chiết xuất đậu nành ở 15 người, 8 tuần: nếp nhăn trán giảm.' },
    ],
  },
  {
    ing: 'ing_gentiana_lutea_root_extract', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu bộ phận cây.',
    refs: [
      { pmid: '37365865', effect: 'yes', found: 'Kem mắt so với giả dược ở 22 người, 14 ngày: da mi trên bớt sần, quầng mắt bớt đỏ.' },
    ],
  },
  {
    ing: 'ing_glabridin', benefit: 'dark_spots',
    note: 'Không có nhóm giả dược, tác giả đề nghị thử thêm.',
    refs: [
      { pmid: '31541594', effect: 'yes', combo: true, found: 'Gel phối andrographolide và apolactoferrin ở 40 phụ nữ bị nám: vết nám mờ hơn lúc đầu.' },
    ],
  },
  {
    ing: 'ing_glechoma_hederacea_extract', benefit: 'dark_spots', dose: '1%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '21411411', effect: 'yes', found: 'Lotion 1% so với giả dược, 8 tuần: vết sạm do tia UV mờ hơn.' },
    ],
  },
  {
    ing: 'ing_hexamidine_diisethionate', benefit: 'acne', dose: '0,05%',
    refs: [
      { pmid: '21982956', effect: 'yes', combo: true, found: 'Sản phẩm phối retinol 0,03% và chiết xuất hoa hồng ở 97 người: mụn giảm, không khác rõ adapalene 0,1%.' },
    ],
  },
  {
    ing: 'ing_hexapeptide_9', benefit: 'aging',
    note: 'Thử dạng vòng hoá, không phải hexapeptide-9 thường. Tóm tắt không nêu số người.',
    refs: [
      { pmid: '40586182', effect: 'yes', found: 'Dạng vòng hoá so với kem nền và retinol: vết chân chim và nếp nhăn trán giảm nhiều hơn retinol.' },
    ],
  },
  {
    ing: 'ing_hexyldecanol', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '23786619', effect: 'yes', found: 'Thử nửa mặt so với kem nền ở phụ nữ, 8 tuần: đốm sạm mờ hơn.' },
    ],
  },
  {
    ing: 'ing_humulus_lupulus_extract', benefit: 'soothing', dose: '1%',
    note: 'Không thay thế kem chống nắng.',
    refs: [
      { pmid: '35337147', effect: 'mixed', found: 'Ở 40 người bị đỏ da do tia UVB: nền dầu trong nước có tác dụng ngang hydrocortisone 1%, nền nước trong dầu thì không.' },
    ],
  },
  {
    ing: 'ing_hydroxytyrosol', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu số người và nhóm đối chứng.',
    refs: [
      { pmid: '41507660', effect: 'yes', found: 'Serum từ ô liu, 45 ngày: da ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_hydroxytyrosol', benefit: 'barrier',
    note: 'Tóm tắt nghiên cứu không nêu số người và nhóm đối chứng.',
    refs: [
      { pmid: '41507660', effect: 'yes', found: 'Serum từ ô liu, 45 ngày: da mất nước ít hơn.' },
    ],
  },
  {
    ing: 'ing_hydroxytyrosol', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu số người và nhóm đối chứng.',
    refs: [
      { pmid: '41507660', effect: 'yes', found: 'Serum từ ô liu, 45 ngày: vết thâm bớt chênh màu với vùng da quanh.' },
    ],
  },
  {
    ing: 'ing_isoquercitrin', benefit: 'aging',
    note: 'Thử dạng biến đổi bằng enzyme. Tóm tắt không nêu nhóm đối chứng.',
    refs: [
      { pmid: '38185856', effect: 'yes', found: 'Tinh chất ở 30 người, 28 ngày: da bớt sần, đàn hồi hơn, mất nước ít hơn.' },
    ],
  },
  {
    ing: 'ing_isoleucine', benefit: 'soothing',
    note: 'Thử trong kem phối nhiều chất.',
    refs: [
      { pmid: '24750568', effect: 'yes', combo: true, found: 'Kem phối ceramide và rhamnosoft ở 107 trẻ bị chàm mặt, 6 tuần: mức viêm giảm 84%, nhóm kem dưỡng giảm 50%.' },
    ],
  },
  {
    ing: 'ing_opuntia_ficus_indica_stem_extract', benefit: 'hydration', dose: '1%',
    note: 'Tóm tắt nghiên cứu không nêu số người và bộ phận cây.',
    refs: [
      { pmid: '25648593', effect: 'yes', found: 'Nhũ tương 1% trên cẳng tay: lớp sừng ẩm hơn trong 5 giờ sau khi bôi.' },
    ],
  },
  {
    ing: 'ing_hydrolyzed_keratin', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '18412569', effect: 'yes', found: 'Peptide keratin từ len so với vùng đối chứng: da ẩm và đàn hồi hơn.' },
    ],
  },
  {
    ing: 'ing_lactose', benefit: 'aging', dose: '4%',
    refs: [
      { pmid: '27332694', effect: 'yes', combo: true, found: 'Phối melibiose 1%, thử ở 120 phụ nữ chia bốn nhóm: da săn và mịn hơn kem so sánh.' },
      { pmid: '18452434', effect: 'yes', combo: true, found: 'Kem phối retinol và glycolic acid ở 40 phụ nữ: bên bôi cải thiện hơn bên giả dược.' },
    ],
  },
  {
    ing: 'ing_laminaria_japonica_extract', benefit: 'hydration', dose: '5–10%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '23752034', effect: 'yes', found: 'Kem 10% trên cẳng tay: da ẩm hơn giả dược 14,4%.' },
    ],
  },
  {
    ing: 'ing_equol', benefit: 'aging', dose: '0,5%',
    refs: [
      { pmid: '28574180', effect: 'yes', found: 'Nhũ tương 0,5% ở 64 người, so với giả dược: da bớt sần, săn và mịn hơn.' },
    ],
  },
  {
    ing: 'ing_thymus_vulgaris_leaf_extract', benefit: 'aging', dose: '2% dạng phối lecithin',
    note: 'Tóm tắt nghiên cứu không nêu số người và bộ phận cây.',
    refs: [
      { pmid: '33169920', effect: 'yes', found: 'Bôi 2%: vết chân chim và nếp nhăn quanh miệng giảm.' },
    ],
  },
  {
    ing: 'ing_leontopodium_alpinum_extract', benefit: 'aging',
    note: 'Thử chiết xuất nuôi cấy mô, không phải chiết xuất thường. Tóm tắt không nêu số người.',
    refs: [
      { pmid: '32098197', effect: 'yes', found: 'So với giả dược: nếp nhăn quanh mắt và độ đàn hồi cải thiện.' },
    ],
  },
  {
    ing: 'ing_lychee_extract', benefit: 'aging', dose: '0,1%',
    note: 'Tóm tắt nghiên cứu không nêu bộ phận cây.',
    refs: [
      { pmid: '32089252', effect: 'yes', found: 'Serum 0,1% trên cẳng tay 29 người, 112 ngày, có giả dược: da đàn hồi hơn, bớt nhăn.' },
    ],
  },
  {
    ing: 'ing_macadamia_integrifolia_oil', benefit: 'hydration', dose: '15%',
    note: 'Tóm tắt nghiên cứu không nêu số người và nhóm đối chứng.',
    refs: [
      { pmid: '38668218', effect: 'yes', found: 'Nhũ tương 15% dầu: da ẩm hơn, dạng hạt nano rõ hơn dạng thường.' },
    ],
  },
  {
    ing: 'ing_macadamia_integrifolia_oil', benefit: 'aging', dose: '15%',
    note: 'Tóm tắt nghiên cứu không nêu số người và nhóm đối chứng.',
    refs: [
      { pmid: '38668218', effect: 'yes', found: 'Nhũ tương 15% dầu: nếp nhăn giảm.' },
    ],
  },
  {
    ing: 'ing_giant_kelp_extract', benefit: 'hydration',
    note: 'Thử dạng lên men trong serum, không có giả dược.',
    refs: [
      { pmid: '43047310', effect: 'yes', found: 'Serum bôi ngày hai lần: độ ẩm da tăng 14% sau 4 tuần và 16% sau 8 tuần.' },
    ],
  },
  {
    ing: 'ing_giant_kelp_extract', benefit: 'barrier',
    note: 'Thử dạng lên men trong serum, không có giả dược.',
    refs: [
      { pmid: '43047310', effect: 'yes', found: 'Serum bôi ngày hai lần, 8 tuần: mất nước qua da giảm 11%.' },
      { pmid: '39830829', effect: 'yes', found: 'Bôi trước khi peel glycolic 70%: hàng rào da hồi phục tốt hơn vùng không bôi.' },
    ],
  },
  {
    ing: 'ing_giant_kelp_extract', benefit: 'dark_spots',
    note: 'Thử dạng lên men trong serum, không có giả dược.',
    refs: [
      { pmid: '43047310', effect: 'yes', found: 'Ở 52 phụ nữ, 12 tuần: vết đỏ và vết thâm sau viêm giảm gần một nửa độ đậm.' },
    ],
  },
  {
    ing: 'ing_malva_sylvestris_extract', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '33100212', effect: 'yes', found: 'Kem so với giả dược ở 51 trẻ bị chàm, 4 tuần: da bớt đỏ và bớt dày.' },
    ],
  },
  {
    ing: 'ing_tea_tree_oil', benefit: 'aging', dose: '2%',
    note: 'Tinh dầu này có thể gây kích ứng hoặc dị ứng.',
    refs: [
      { pmid: '35668682', effect: 'mixed', found: 'Kem 2% ở 40 nam giới, có giả dược: siêu âm thấy sợi collagen cải thiện, tóm tắt không nêu nếp nhăn.' },
    ],
  },
  {
    ing: 'ing_melissa_officinalis_leaf_extract', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '39888701', effect: 'yes', found: 'Thử nửa mặt có giả dược ở 20 phụ nữ, 8 tuần: nếp nhăn khoé mắt giảm.' },
    ],
  },
  {
    ing: 'ing_mentha_piperita_leaf_extract', benefit: 'aging', dose: '1%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '39049707', effect: 'yes', found: 'Lotion 1% so với giả dược: lớp bì dày hơn, bớt vết chân chim và nếp nhăn cổ.' },
    ],
  },
  {
    ing: 'ing_chrysanthemum_indicum_flower_extract', benefit: 'dark_spots', dose: '0,5%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '26786567', effect: 'yes', found: 'Kem 0,5% so với giả dược, 6 tuần: chỉ số sắc tố giảm dần, nhóm giả dược không đổi.' },
    ],
  },
  {
    ing: 'ing_mimosa_pudica_extract', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '30551540', effect: 'yes', found: 'Gel nhũ tương so với giả dược: chỉ số sắc tố và độ đỏ giảm.' },
    ],
  },
  {
    ing: 'ing_mimosa_pudica_extract', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '30551540', effect: 'yes', found: 'Gel nhũ tương so với giả dược: da ẩm và đàn hồi hơn.' },
    ],
  },
  {
    ing: 'ing_mimosa_pudica_extract', benefit: 'oil_control',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '30551540', effect: 'yes', found: 'Gel nhũ tương so với giả dược: da bớt dầu.' },
    ],
  },
  {
    ing: 'ing_myrtus_communis_leaf_extract', benefit: 'dandruff',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ và bộ phận cây.',
    refs: [
      { pmid: '29885168', effect: 'yes', found: 'Dung dịch bôi ở 90 người có gàu: gàu giảm, không khác rõ dầu gội ketoconazole.' },
    ],
  },
  {
    ing: 'ing_myrtus_communis_leaf_extract', benefit: 'acne',
    note: 'Tóm tắt nghiên cứu không nêu bộ phận cây.',
    refs: [
      { pmid: '33408898', effect: 'yes', found: 'Dung dịch bôi ở 48 người, 12 tuần: mụn viêm giảm nhiều hơn clindamycin.' },
      { pmid: '36729399', effect: 'yes', combo: true, found: 'Sản phẩm phối azelaic acid ở 53 phụ nữ, 16 tuần: ít người tái phát mụn hơn nhóm so sánh.' },
    ],
  },
  {
    ing: 'ing_olea_europaea_leaf_extract', benefit: 'aging',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '32333467', effect: 'yes', found: 'Kem ở 36 người, 2 tháng: nếp nhăn và bề mặt da cải thiện.' },
    ],
  },
  {
    ing: 'ing_olea_europaea_leaf_extract', benefit: 'barrier',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '32333467', effect: 'yes', found: 'Kem ở 36 người, 2 tháng: da mất nước ít hơn, còn giữ được 1 tháng sau khi ngừng.' },
    ],
  },
  {
    ing: 'ing_olea_europaea_leaf_extract', benefit: 'hydration',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '32333467', effect: 'yes', found: 'Kem ở 36 người, 2 tháng: da ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_ophiopogon_extract', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '31120541', effect: 'yes', found: 'Ở 90 trẻ và 144 người lớn bị chàm: da bớt đỏ, bớt ngứa, ít tái phát hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_oryza_sativa_extract', benefit: 'aging', dose: '1%',
    note: 'Thử chiết xuất nếp cẩm bọc niosome, không phải gạo thường.',
    refs: [
      { pmid: '32812663', effect: 'yes', found: 'Kem ở 20 người: độ sần của da giảm 10% so với lúc đầu.' },
    ],
  },
  {
    ing: 'ing_oryza_sativa_extract', benefit: 'dark_spots', dose: '1%',
    note: 'Thử chiết xuất nếp cẩm bọc niosome, không phải gạo thường.',
    refs: [
      { pmid: '32812663', effect: 'yes', found: 'Kem ở 20 người: chỉ số sắc tố giảm 14% so với lúc đầu.' },
    ],
  },
  {
    ing: 'ing_panax_ginseng_root_extract', benefit: 'aging',
    note: 'Thử dạng xử lý bằng enzyme.',
    refs: [
      { pmid: '25867599', effect: 'yes', found: 'Kem so với giả dược ở 23 người: vùng quanh mắt bớt sần, điểm tổn thương do nắng giảm.' },
    ],
  },
  {
    ing: 'ing_glycerin', benefit: 'barrier',
    refs: [
      { pmid: '28271540', effect: 'yes', combo: true, found: 'Kem phối paraffin ở 335 trẻ có cơ địa chàm, 12 tuần: 35% bùng phát lại, nhóm không dùng là 68%.' },
    ],
  },
  {
    ing: 'ing_p_coumaric_acid', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '21198798', effect: 'yes', found: 'Kem so với kem nền ở 21 người sau chiếu tia UV, 70 ngày: vùng sạm nhạt hơn.' },
    ],
  },
  {
    ing: 'ing_p_coumaric_acid', benefit: 'soothing',
    note: 'Không thay thế kem chống nắng.',
    refs: [
      { pmid: '21198798', effect: 'yes', found: 'Bôi 7 ngày trước khi chiếu tia UV ở 21 người: độ đỏ giảm 77%, kem nền giảm 31%.' },
    ],
  },
  {
    ing: 'ing_fullerenes', benefit: 'aging',
    note: 'Thử hoà tan trong squalane.',
    refs: [
      { pmid: '21137794', effect: 'mixed', found: 'Kem ở 23 phụ nữ, 8 tuần: hơn giả dược về nếp nhăn, nhưng độ sần không khác rõ.' },
      { pmid: '31141275', effect: 'yes', found: 'Bôi mỗi ngày: các chỉ số vật lý của da cải thiện hơn nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_phloretin', benefit: 'soothing',
    note: 'Không thay thế kem chống nắng.',
    refs: [
      { pmid: '19146606', effect: 'yes', combo: true, found: 'Phối vitamin C và ferulic acid ở 10 người, bôi 4 ngày: da ít tổn thương hơn khi chiếu tia UV.' },
    ],
  },
  {
    ing: 'ing_ferulic_acid', benefit: 'soothing',
    note: 'Không thay thế kem chống nắng.',
    refs: [
      { pmid: '19146606', effect: 'yes', combo: true, found: 'Phối vitamin C và phloretin ở 10 người, bôi 4 ngày: da ít tổn thương hơn khi chiếu tia UV.' },
    ],
  },
  {
    ing: 'ing_sedum_telephium_extract', benefit: 'soothing',
    note: 'Không thay thế kem chống nắng. Tóm tắt không nêu số người.',
    refs: [
      { pmid: '11092573', effect: 'yes', found: 'Dịch ép lá sấy khô bôi trên người khoẻ mạnh: giảm đỏ da do tia UVB.' },
    ],
  },
  {
    ing: 'ing_corylus_avellana_seed_oil', benefit: 'hydration',
    note: 'Người dị ứng hạt phỉ nên tránh.',
    refs: [
      { pmid: '19291034', effect: 'yes', found: 'Ở 56 người: nhũ tương có dầu hạt phỉ giữ ẩm tốt hơn nhũ tương đối chứng, dầu ép thô rõ hơn dầu tinh luyện.' },
    ],
  },
  {
    ing: 'ing_phytosterols', benefit: 'barrier',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '18528589', effect: 'yes', found: 'Phytosterol đậu nành so với kem nền: ba ngày sau khi bị tổn thương, hàng rào da hồi phục tốt hơn.' },
    ],
  },
  {
    ing: 'ing_portulaca_oleracea_extract', benefit: 'soothing',
    note: 'Thử trong mặt nạ sau trị liệu ánh sáng. Tóm tắt không nêu số người và nồng độ.',
    refs: [
      { pmid: '41182319', effect: 'yes', found: 'Ở người da nhạy cảm: vùng đỏ không tăng sau trị liệu ánh sáng, nhóm đối chứng thì tăng.' },
    ],
  },
  {
    ing: 'ing_portulaca_oleracea_extract', benefit: 'barrier',
    note: 'Thử trong mặt nạ sau trị liệu ánh sáng. Tóm tắt không nêu số người và nồng độ.',
    refs: [
      { pmid: '41182319', effect: 'yes', found: 'Ở người da nhạy cảm: 7 ngày sau trị liệu ánh sáng, da ẩm hơn và mất nước ít hơn nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_procyanidin_b_2', benefit: 'hair_loss', dose: '1%',
    note: 'Người bị rụng tóc nhiều nên khám da liễu.',
    refs: [
      { pmid: '11406858', effect: 'yes', found: 'Nước dưỡng tóc ở 29 nam giới, 4 tháng: tổng số tóc tăng nhiều hơn giả dược.' },
      { pmid: '11194183', effect: 'yes', found: 'Nước dưỡng tóc 1% ở 29 nam giới, 6 tháng: tổng số tóc tăng nhiều hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_pterostilbene', benefit: 'aging', dose: '0,4%',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '32099438', effect: 'yes', found: 'Kem 0,4% ở 38 người, 8 tuần: nếp nhăn giảm, da đàn hồi hơn.' },
    ],
  },
  {
    ing: 'ing_pterostilbene', benefit: 'dark_spots', dose: '0,4%',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '32099438', effect: 'yes', found: 'Kem 0,4% ở 38 người, 8 tuần: da đều màu hơn.' },
    ],
  },
  {
    ing: 'ing_pyrus_communis_fruit_extract', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '30829206', effect: 'yes', found: 'Gel nhũ tương so với giả dược ở 13 người, 3 tháng: chỉ số sắc tố giảm.' },
    ],
  },
  {
    ing: 'ing_pyrus_communis_fruit_extract', benefit: 'oil_control',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '30829206', effect: 'yes', found: 'Gel nhũ tương so với giả dược ở 13 người, 3 tháng: da bớt dầu.' },
    ],
  },
  {
    ing: 'ing_pyrus_communis_fruit_extract', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '30829206', effect: 'yes', found: 'Gel nhũ tương so với giả dược ở 13 người, 3 tháng: da ẩm và đàn hồi hơn.' },
    ],
  },
  {
    ing: 'ing_pyruvic_acid', benefit: 'acne', dose: '40% dạng peel',
    note: 'Peel chỉ làm tại phòng khám, không dùng cho công thức tại nhà.',
    refs: [
      { pmid: '36294402', effect: 'yes', found: 'Peel 40% ở 14 phụ nữ: mụn từ mức vừa xuống mức nhẹ, không có giả dược.' },
    ],
  },
  {
    ing: 'ing_pyruvic_acid', benefit: 'oil_control', dose: '40% dạng peel',
    note: 'Peel chỉ làm tại phòng khám, không dùng cho công thức tại nhà.',
    refs: [
      { pmid: '36294402', effect: 'yes', found: 'Peel 40% ở 14 phụ nữ: lượng dầu trên mặt giảm.' },
    ],
  },
  {
    ing: 'ing_quercetin', benefit: 'soothing', dose: '1% dạng phối phospholipid',
    note: 'Thử dạng phytosome, không phải quercetin thường.',
    refs: [
      { pmid: '27013898', effect: 'yes', found: 'Ở 30 người bị gây kích ứng da: độ đỏ giảm 10%, thuốc kháng histamine giảm 14%.' },
    ],
  },
  {
    ing: 'ing_alpinia_galanga_root_extract', benefit: 'oil_control',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ và bộ phận cây.',
    refs: [
      { pmid: '36718832', effect: 'yes', found: 'Ở 13 nam giới, 12 tuần: da bớt dầu, lỗ chân lông nhỏ hơn.' },
    ],
  },
  {
    ing: 'ing_alpinia_galanga_root_extract', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ và bộ phận cây.',
    refs: [
      { pmid: '36718832', effect: 'yes', found: 'Ở 13 nam giới, 12 tuần: da ẩm và đàn hồi hơn.' },
    ],
  },
  {
    ing: 'ing_retinyl_retinoate', benefit: 'aging', dose: '0,06%',
    note: 'Phụ nữ mang thai nên tránh nhóm retinoid.',
    refs: [
      { pmid: '19849696', effect: 'yes', found: 'Kem 0,06% thử nửa mặt ở 46 phụ nữ: nếp nhăn quanh mắt giảm rõ hơn giả dược và retinol 0,075%.' },
      { pmid: '21435021', effect: 'yes', found: 'Kem 0,06% ở 11 người, 3 tháng: nếp nhăn cải thiện nhiều hơn retinol 0,075%.' },
      { pmid: '21443756', effect: 'yes', found: 'Dạng vi cầu ở 20 người, 12 tuần: nếp nhăn cải thiện hơn dạng thường 0,06%.' },
    ],
  },
  {
    ing: 'ing_rosa_centifolia_flower_extract', benefit: 'dandruff',
    note: 'Thử trong dầu gội phối nhiều chất.',
    refs: [
      { pmid: '25473226', effect: 'yes', combo: true, found: 'Dầu gội công thức mới ở 75 người viêm da tiết bã: hiệu quả ngang ketoconazole 2% và zinc pyrithione 1%.' },
    ],
  },
  {
    ing: 'ing_rosa_gallica_extract', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu số người và nhóm đối chứng.',
    refs: [
      { pmid: '32609563', effect: 'yes', found: 'Bôi mặt: da sáng hơn theo chỉ số L*.' },
    ],
  },
  {
    ing: 'ing_rosmarinic_acid', benefit: 'soothing', dose: '0,3%',
    note: 'Tóm tắt nghiên cứu không nêu nhóm giả dược.',
    refs: [
      { pmid: '19239556', effect: 'yes', found: 'Nhũ tương 0,3% ở 21 người bị chàm nhẹ, 8 tuần: vùng khuỷu tay bớt đỏ, mất nước ít hơn.' },
    ],
  },
  {
    ing: 'ing_royal_jelly', benefit: 'aging',
    note: 'Thử dạng xử lý bằng enzyme. Người dị ứng sản phẩm từ ong nên tránh.',
    refs: [
      { pmid: '41134061', effect: 'yes', found: 'Kem so với giả dược ở 70 phụ nữ: nếp nhăn trên mặt cải thiện.' },
    ],
  },
  {
    ing: 'ing_royal_jelly', benefit: 'hydration',
    note: 'Người dị ứng sản phẩm từ ong nên tránh.',
    refs: [
      { pmid: '35778882', effect: 'yes', found: 'Thử nửa mặt có giả dược ở 35 người da khô, 4 tuần: lớp sừng ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_rutin', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '27220601', effect: 'yes', found: 'Ở 40 người, 4 tuần, có nhóm đối chứng: da đàn hồi hơn, nếp nhăn ít và ngắn hơn.' },
    ],
  },
  {
    ing: 'ing_sanguisorba_officinalis_root_extract', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '30485450', effect: 'yes', found: 'Lotion thử nửa mặt có giả dược ở 21 phụ nữ: da đàn hồi hơn, khoé mắt bớt nhăn.' },
    ],
  },
  {
    ing: 'ing_maris_sal', benefit: 'barrier', dose: '5% dạng nước ngâm',
    note: 'Thử muối Biển Chết giàu magie. Tóm tắt không nêu số người.',
    refs: [
      { pmid: '15689218', effect: 'yes', found: 'Ngâm tay 15 phút trong nước muối 5% ở người da khô: hàng rào da tốt hơn tay ngâm nước máy.' },
    ],
  },
  {
    ing: 'ing_maris_sal', benefit: 'soothing', dose: '5% dạng nước ngâm',
    note: 'Thử muối Biển Chết giàu magie. Tóm tắt không nêu số người.',
    refs: [
      { pmid: '15689218', effect: 'yes', found: 'Ngâm tay 15 phút trong nước muối 5% ở người da khô: da bớt đỏ và bớt sần.' },
    ],
  },
  {
    ing: 'ing_serine', benefit: 'hydration', dose: '3%',
    refs: [
      { pmid: '27778274', effect: 'mixed', found: 'Gel có hạt lipid chứa serine: dùng riêng thì da không ẩm hơn rõ, phối chiết xuất rễ sậy thì ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_phragmites_communis_root_extract', benefit: 'hydration', dose: '0,25%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '27778274', effect: 'yes', found: 'Gel 0,25% trên cẳng tay: da ẩm hơn; tăng nồng độ thì hiệu quả lại giảm.' },
    ],
  },
  {
    ing: 'ing_silybum_marianum_seed_oil', benefit: 'aging',
    note: 'Thử trong kem phối nhiều chất, không có nhóm đối chứng.',
    refs: [
      { pmid: '27446338', effect: 'yes', combo: true, found: 'Kem phối peptide palmitoyl và vitamin E ở 20 người, 4 tuần: vết chân chim giảm 14%.' },
    ],
  },
  {
    ing: 'ing_sophora_flavescens_root_extract', benefit: 'hair_loss',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '26453439', effect: 'yes', found: 'Lotion so với giả dược ở người hói kiểu di truyền, 6 tháng: điểm hói cải thiện.' },
    ],
  },
  {
    ing: 'ing_sophora_flavescens_root_extract', benefit: 'dark_spots', dose: '0,05%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '24106757', effect: 'yes', found: 'Kem 0,05%: da sáng hơn theo máy đo và đánh giá bằng mắt.' },
    ],
  },
  {
    ing: 'ing_sphaeranthus_indicus_flower_extract', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '31444866', effect: 'yes', found: 'Nhũ tương bôi 3 tháng: chỉ số sắc tố và diện tích đốm giảm.' },
    ],
  },
  {
    ing: 'ing_sphaeranthus_indicus_flower_extract', benefit: 'oil_control',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '31444866', effect: 'yes', found: 'Nhũ tương bôi 3 tháng: da bớt dầu, ít lỗ chân lông to hơn.' },
    ],
  },
  {
    ing: 'ing_sphaeranthus_indicus_flower_extract', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '31444866', effect: 'yes', found: 'Nhũ tương bôi 3 tháng: da ẩm và đàn hồi hơn.' },
    ],
  },
  {
    ing: 'ing_sphinganine', benefit: 'hair_loss',
    note: 'Tóm tắt nghiên cứu không nêu số người. Người bị rụng tóc nhiều nên khám da liễu.',
    refs: [
      { pmid: '27660477', effect: 'yes', found: 'Thử có giả dược: nam giới bớt rụng tóc không do bệnh, da đầu cải thiện.' },
    ],
  },
  {
    ing: 'ing_spinacia_oleracea_leaf_extract', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ và bộ phận cây.',
    refs: [
      { pmid: '35478377', effect: 'yes', found: 'Nhũ tương ở 13 phụ nữ, 12 tuần: chỉ số sắc tố và số đốm giảm.' },
    ],
  },
  {
    ing: 'ing_spinacia_oleracea_leaf_extract', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ và bộ phận cây.',
    refs: [
      { pmid: '35478377', effect: 'yes', found: 'Nhũ tương ở 13 phụ nữ, 12 tuần: da ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_terminalia_arjuna_bark_extract', benefit: 'hydration',
    refs: [
      { pmid: '24008587', effect: 'yes', found: 'Kem so với kem nền ở 30 người: da ẩm hơn, bớt bong vảy, mất nước ít hơn.' },
    ],
  },
  {
    ing: 'ing_terminalia_arjuna_bark_extract', benefit: 'aging',
    refs: [
      { pmid: '24008587', effect: 'yes', found: 'Kem so với kem nền ở 30 người: da đàn hồi hơn, vùng hàm bớt chảy xệ.' },
    ],
  },
  {
    ing: 'ing_terminalia_chebula_fruit_extract', benefit: 'dark_spots', dose: '5%',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '40255950', effect: 'yes', found: 'Kem 5% ở người bị nám, 12 tuần: điểm nám giảm sớm hơn nhóm hydroquinone 2%.' },
    ],
  },
  {
    ing: 'ing_terminalia_chebula_fruit_extract', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '22398922', effect: 'yes', found: 'Kem so với kem nền: da ẩm hơn, nhưng mức tăng theo thời gian chưa rõ.' },
    ],
  },
  {
    ing: 'ing_terminalia_chebula_fruit_extract', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '22014267', effect: 'yes', found: 'Gel có hoặc không bọc niosome: da đàn hồi hơn và bớt sần, dạng bọc rõ hơn.' },
      { pmid: '41424674', effect: 'yes', combo: true, found: 'Serum phối bakuchiol ở 34 người da nhạy cảm, 28 ngày: diện tích nếp nhăn giảm 16%.' },
    ],
  },
  {
    ing: 'ing_terminalia_chebula_fruit_extract', benefit: 'soothing',
    refs: [
      { pmid: '41424674', effect: 'yes', combo: true, found: 'Serum phối bakuchiol ở 34 người da nhạy cảm, 28 ngày: vùng đỏ giảm 32%.' },
    ],
  },
  {
    ing: 'ing_bakuchiol', benefit: 'soothing',
    refs: [
      { pmid: '41424674', effect: 'yes', combo: true, found: 'Serum phối chiết xuất chiêu liêu ở 34 người da nhạy cảm, 28 ngày: vùng đỏ giảm 32%.' },
    ],
  },
  {
    ing: 'ing_tetrahydroxypropyl_ethylenediamine', benefit: 'aging', dose: '2,5%',
    note: 'Nồng độ thử cao hơn mức thường dùng một chút.',
    refs: [
      { pmid: '21968659', effect: 'yes', found: 'Kem 2,5% thử nửa mặt có giả dược ở 41 phụ nữ, 8 tuần: da nâng 14%.' },
    ],
  },
  {
    ing: 'ing_triethyl_citrate', benefit: 'acne',
    note: 'Thử chung với ethyl linoleate.',
    refs: [
      { pmid: '17635508', effect: 'yes', combo: true, found: 'Lotion phối ethyl linoleate so với giả dược ở 40 người: số nốt mụn giảm rõ sau 4 tuần.' },
      { pmid: '23627892', effect: 'yes', combo: true, found: 'Dùng trong phác đồ peel salicylic acid ở 53 người: điểm mụn giảm 49%, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_ethyl_linoleate', benefit: 'acne',
    note: 'Thử chung với triethyl citrate.',
    refs: [
      { pmid: '17635508', effect: 'yes', combo: true, found: 'Lotion phối triethyl citrate so với giả dược ở 40 người: số nốt mụn giảm rõ sau 4 tuần.' },
      { pmid: '23627892', effect: 'yes', combo: true, found: 'Dùng trong phác đồ peel salicylic acid ở 53 người: điểm mụn giảm 49%, không có nhóm đối chứng.' },
    ],
  },
  {
    ing: 'ing_triethyl_citrate', benefit: 'oil_control',
    note: 'Thử chung với ethyl linoleate.',
    refs: [
      { pmid: '17635508', effect: 'yes', combo: true, found: 'Lotion phối ethyl linoleate ở 40 người: lượng dầu giảm 53% so với lúc đầu.' },
    ],
  },
  {
    ing: 'ing_ethyl_linoleate', benefit: 'oil_control',
    note: 'Thử chung với triethyl citrate.',
    refs: [
      { pmid: '17635508', effect: 'yes', combo: true, found: 'Lotion phối triethyl citrate ở 40 người: lượng dầu giảm 53% so với lúc đầu.' },
    ],
  },
  {
    ing: 'ing_troxerutin', benefit: 'soothing',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '41222137', effect: 'yes', found: 'Ở 20 người, 8 tuần: da bớt nhạy cảm, má và mũi bớt đỏ.' },
    ],
  },
  {
    ing: 'ing_troxerutin', benefit: 'barrier',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '41222137', effect: 'yes', found: 'Ở 20 người, 4 tuần: da mất nước ít hơn và ẩm hơn.' },
    ],
  },
  {
    ing: 'ing_ursolic_acid', benefit: 'dark_spots',
    note: 'Thử dầu táo giàu ursolic acid, không phải chất tinh khiết.',
    refs: [
      { pmid: '41387498', effect: 'yes', combo: true, found: 'Kem chứa 2,5% dầu táo so với giả dược ở 42 người, 28 ngày: chỉ số sắc tố giảm 10%.' },
    ],
  },
  {
    ing: 'ing_vinegar', benefit: 'barrier', dose: '0,5% dạng nước ngâm',
    note: 'Gây kích ứng cho đa số người thử.',
    refs: [
      { pmid: '31328306', effect: 'no', found: 'Ngâm giấm táo pha loãng ở 22 người: hàng rào da không cải thiện, khoảng 73% bị tác dụng phụ nhẹ.' },
    ],
  },
  {
    ing: 'ing_vitis_vinifera_seed_oil', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '35713012', effect: 'yes', found: 'Gel nano so với giả dược ở 15 người, 12 tuần: da ẩm và đàn hồi hơn.' },
    ],
  },
  {
    ing: 'ing_vitis_vinifera_seed_oil', benefit: 'oil_control',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '35713012', effect: 'yes', found: 'Gel nano so với giả dược ở 15 người, 12 tuần: da bớt dầu, lỗ chân lông nhỏ hơn.' },
    ],
  },
  {
    ing: 'ing_vitis_vinifera_seed_oil', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '35713012', effect: 'yes', found: 'Gel nano so với giả dược ở 15 người, 12 tuần: chỉ số sắc tố giảm.' },
    ],
  },
  {
    ing: 'ing_withania_somnifera_root_extract', benefit: 'aging',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ và bộ phận cây.',
    refs: [
      { pmid: '36937128', effect: 'yes', found: 'Lotion so với giả dược ở 56 người, 60 ngày: điểm đánh giá da giảm 75%, nhóm giả dược giảm 49%.' },
    ],
  },
  {
    ing: 'ing_withania_somnifera_root_extract', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ và bộ phận cây.',
    refs: [
      { pmid: '36937128', effect: 'yes', found: 'Lotion so với giả dược ở 56 người, 60 ngày: độ ẩm da tăng 21%, nhóm giả dược tăng 9,5%.' },
    ],
  },
  {
    ing: 'ing_withania_somnifera_root_extract', benefit: 'hair_loss',
    note: 'Người bị rụng tóc nhiều nên khám da liễu.',
    refs: [
      { pmid: '38006746', effect: 'yes', found: 'Serum so với giả dược ở 61 người, 75 ngày: bớt rụng, tóc dày và nhiều hơn.' },
    ],
  },
  {
    ing: 'ing_zanthoxylum_bungeanum_fruit_extract', benefit: 'aging', dose: '2%',
    note: 'Tóm tắt nghiên cứu không nêu bộ phận cây.',
    refs: [
      { pmid: '31482633', effect: 'yes', found: 'Thử nửa mặt so với kem nền ở 20 phụ nữ, 30 ngày: vết chân chim mờ hơn, tác dụng ngắn hạn.' },
    ],
  },
  {
    ing: 'ing_zinc_sulfate', benefit: 'dark_spots', dose: '10%',
    note: 'Nồng độ thử cao hơn mức thường dùng.',
    refs: [
      { pmid: '23326770', effect: 'mixed', found: 'Dung dịch 10% ở phụ nữ bị nám: điểm nám giảm ít, kém hydroquinone 4% nhiều.' },
    ],
  },
  {
    ing: 'ing_ziziphus_spina_christi_leaf_extract', benefit: 'acne',
    note: 'Tóm tắt nghiên cứu không nêu bộ phận cây.',
    refs: [
      { pmid: '31760846', effect: 'yes', combo: true, found: 'Bôi thêm bên cạnh clindamycin ở 68 người: số nốt mụn thấp hơn nhóm giả dược cộng clindamycin.' },
    ],
  },
  {
    ing: 'ing_santalum_album', benefit: 'acne',
    note: 'Thử trong bộ sản phẩm salicylic acid, không có nhóm đối chứng.',
    refs: [
      { pmid: '23377508', effect: 'yes', combo: true, found: 'Bộ sản phẩm phối salicylic acid 0,5% ở 47 người, 8 tuần: khoảng 89% người có mụn cải thiện.' },
    ],
  },
  {
    ing: 'ing_aluminum_chloride', benefit: 'acne', dose: '6,25%',
    note: 'Dung dịch trong cồn, dễ gây rát.',
    refs: [
      { pmid: '3159552', effect: 'mixed', found: 'Dung dịch 6,25% so với cồn ở 25 người, 8 tuần: kết quả nghiêng về nhôm chloride nhưng chưa đủ rõ.' },
      { pmid: '152694', effect: 'yes', found: 'Dung dịch 6,25% ở 141 người: tác giả ghi nhận mụn cải thiện.' },
    ],
  },
  {
    ing: 'ing_camellia_oil', benefit: 'barrier',
    note: 'Tóm tắt nghiên cứu không nêu nhóm đối chứng.',
    refs: [
      { pmid: '17386986', effect: 'yes', found: 'Dầu hoa trà bôi trên da người: da mất nước ít hơn.' },
    ],
  },
  {
    ing: 'ing_zinc_acetate', benefit: 'acne', dose: '1,2%',
    note: 'Thử chung với kháng sinh erythromycin; đây là thuốc, không phải mỹ phẩm.',
    refs: [
      { pmid: '30998422', effect: 'yes', combo: true, found: 'Gel erythromycin có thêm zinc acetate ở 102 người, 3 tuần: giảm mụn nhiều hơn erythromycin đơn thuần.' },
      { pmid: '17309451', effect: 'yes', combo: true, found: 'Phối erythromycin, 12 tuần: tổng số nốt mụn giảm khoảng 65%, chậm hơn nhóm benzoyl peroxide phối clindamycin.' },
    ],
  },
  {
    ing: 'ing_arginine', benefit: 'hydration',
    note: 'Thử chung với urea và carnosine ở da chân người tiểu đường.',
    refs: [
      { pmid: '25851453', effect: 'yes', combo: true, found: 'Kem phối urea và carnosine ở 50 người, 32 tuần: da chân bớt khô.' },
      { pmid: '23009311', effect: 'yes', combo: true, found: 'Kem phối urea 5% và carnosine ở 40 người, 28 ngày: da chân bớt khô hơn kem glycerol.' },
    ],
  },
  {
    ing: 'ing_carnosine', benefit: 'hydration',
    note: 'Thử chung với urea và arginine ở da chân người tiểu đường.',
    refs: [
      { pmid: '25851453', effect: 'yes', combo: true, found: 'Kem phối urea và arginine ở 50 người, 32 tuần: da chân bớt khô.' },
      { pmid: '23009311', effect: 'yes', combo: true, found: 'Kem phối urea 5% và arginine ở 40 người, 28 ngày: da chân bớt khô hơn kem glycerol.' },
    ],
  },
  {
    ing: 'ing_arginine_hcl', benefit: 'hydration', dose: '2,5%',
    note: 'Thử ở người bị viêm da cơ địa. Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '14749863', effect: 'yes', found: 'Thuốc mỡ 2,5%, 4 tuần: lượng urea trong lớp sừng và độ ẩm da tăng.' },
    ],
  },
  {
    ing: 'ing_chitosan', benefit: 'hair_loss', dose: '2%',
    note: 'Thử chung với lăn kim, nên chưa rõ phần tác dụng của riêng chitosan.',
    refs: [
      { pmid: '41044024', effect: 'yes', combo: true, found: 'Loại 2% kèm lăn kim ở 30 người: kết quả gần bằng minoxidil 5%.' },
    ],
  },
  {
    ing: 'ing_green_tea', benefit: 'dark_spots',
    refs: [
      { pmid: '34965006', effect: 'yes', found: 'Dạng vi hạt chitosan ở 29 phụ nữ, 4–6 tuần: sắc tố giảm hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_lactic_acid', benefit: 'oil_control', dose: '5%',
    note: 'Đưa vào da bằng máy siêu âm, phối thêm trà xanh và chiết xuất tre.',
    refs: [
      { pmid: '35455861', effect: 'yes', combo: true, found: 'Điện di siêu âm phối trà xanh và chiết xuất tre ở 60 phụ nữ, 5 lần: bã nhờn giảm.' },
    ],
  },
  {
    ing: 'ing_zinc_oxide', benefit: 'barrier',
    note: 'Phần lớn thử ở vùng da quấn tã của trẻ nhỏ.',
    refs: [
      { pmid: '11720074', effect: 'yes', combo: true, found: 'Tã phủ zinc oxide và petrolatum ở 268 trẻ: hăm tã và đỏ da ít hơn tã thường.' },
      { pmid: '17128840', effect: 'mixed', combo: true, found: 'Thuốc mỡ phối dexpanthenol ở 46 trẻ: mất nước qua da ít hơn ở ngày 3, mức độ hăm không khác.' },
    ],
  },
  {
    ing: 'ing_zinc_oxide', benefit: 'soothing',
    refs: [
      { pmid: '40778007', effect: 'yes', found: 'Dạng nano kim cương và zinc oxide ở 35 người bị trứng cá đỏ, 8 tuần: da bớt đỏ, không có nhóm đối chứng.' },
      { pmid: '29181960', effect: 'yes', combo: true, found: 'Kem phối glycyrrhetinic acid và bisabolol ở 30 trẻ bị viêm da cơ địa, 6 tuần: điểm triệu chứng giảm 74%.' },
    ],
  },
  {
    ing: 'ing_glycyrrhetinic_acid', benefit: 'soothing',
    note: 'Thử ở trẻ bị viêm da cơ địa, phối nhiều chất và không có nhóm đối chứng.',
    refs: [
      { pmid: '29181960', effect: 'yes', combo: true, found: 'Kem phối zinc oxide và bisabolol ở 30 trẻ, 6 tuần: điểm triệu chứng giảm 74%.' },
    ],
  },
  {
    ing: 'ing_bisabolol', benefit: 'soothing',
    note: 'Thử ở trẻ bị viêm da cơ địa, phối nhiều chất và không có nhóm đối chứng.',
    refs: [
      { pmid: '29181960', effect: 'yes', combo: true, found: 'Kem phối zinc oxide và glycyrrhetinic acid ở 30 trẻ, 6 tuần: điểm triệu chứng giảm 74%.' },
    ],
  },
  {
    ing: 'ing_sodium_hyaluronate', benefit: 'soothing', dose: '0,2%',
    note: 'Không có nhóm đối chứng.',
    refs: [
      { pmid: '23839183', effect: 'yes', found: 'Gel 0,2% ở 15 người bị trứng cá đỏ: 14 người cải thiện.' },
    ],
  },
  {
    ing: 'ing_sodium_ascorbyl_phosphate', benefit: 'dark_spots',
    refs: [
      { pmid: '30778667', effect: 'mixed', found: 'Thử ở 27 phụ nữ Nhật: chỉ số melanin giảm nhưng điểm chấm bằng mắt không khác biệt.' },
    ],
  },
  {
    ing: 'ing_retinal', benefit: 'acne', dose: '0,1%',
    note: 'Thử chung với glycolic acid 6%.',
    refs: [
      { pmid: '17377389', effect: 'yes', combo: true, found: 'Phối glycolic acid 6% ở 145 người, 3 tháng: nốt mụn viêm và sẹo mụn giảm.' },
    ],
  },
  {
    ing: 'ing_hexylresorcinol', benefit: 'aging',
    note: 'Thử chung với niacinamide và retinyl propionate.',
    refs: [
      { pmid: '38685700', effect: 'yes', combo: true, found: 'Kem phối niacinamide và retinyl propionate: nếp nhăn cải thiện gần bằng tretinoin 0,02%.' },
    ],
  },
  {
    ing: 'ing_resveratrol', benefit: 'dark_spots',
    note: 'Thử chung với butylresorcinol, không có nhóm đối chứng.',
    refs: [
      { pmid: '31347777', effect: 'yes', combo: true, found: 'Phối butylresorcinol ở 21 phụ nữ: vết thâm nám mờ hơn trước khi dùng.' },
    ],
  },
  {
    ing: 'ing_phosphatidylcholine', benefit: 'acne',
    note: 'Thử chung với niacinamide 4%. Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '21668835', effect: 'yes', combo: true, found: 'Phối niacinamide 4%: nốt mụn giảm.' },
    ],
  },
  {
    ing: 'ing_gallic_acid', benefit: 'acne', dose: '1%',
    note: 'Thử chung với niacinamide 4% và lauric acid 1%.',
    refs: [
      { pmid: '32390309', effect: 'yes', combo: true, found: 'Phối niacinamide và lauric acid ở 90 người, 8 tuần: mụn giảm, không có nhóm giả dược.' },
    ],
  },
  {
    ing: 'ing_lauric_acid', benefit: 'acne', dose: '1%',
    note: 'Thử chung với niacinamide 4% và gallic acid 1%.',
    refs: [
      { pmid: '32390309', effect: 'yes', combo: true, found: 'Phối niacinamide và gallic acid ở 90 người, 8 tuần: mụn giảm, không có nhóm giả dược.' },
    ],
  },
  {
    ing: 'ing_emu_oil', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu nồng độ.',
    refs: [
      { pmid: '26080458', effect: 'yes', found: 'Kem bôi quầng vú ở 70 phụ nữ cho con bú: độ ẩm lớp sừng tăng từ 56,9 lên 65,0 đơn vị.' },
    ],
  },
  {
    ing: 'ing_beeswax', benefit: 'soothing',
    note: 'Thử chung với mật ong và dầu ô liu ở người bị viêm da cơ địa.',
    refs: [
      { pmid: '15022655', effect: 'yes', combo: true, found: 'Hỗn hợp mật ong, sáp ong và dầu ô liu, 2 tuần: 8/10 người viêm da đỡ rõ.' },
    ],
  },
  {
    ing: 'ing_honey', benefit: 'soothing',
    note: 'Thử chung với sáp ong và dầu ô liu ở người bị viêm da cơ địa.',
    refs: [
      { pmid: '15022655', effect: 'yes', combo: true, found: 'Hỗn hợp mật ong, sáp ong và dầu ô liu, 2 tuần: 8/10 người viêm da đỡ rõ.' },
    ],
  },
  {
    ing: 'ing_allium_cepa_bulb_extract', benefit: 'hair_loss',
    note: 'Thử nước ép hành tây ở người rụng tóc từng mảng, không phải rụng tóc thông thường.',
    refs: [
      { pmid: '12126069', effect: 'yes', found: 'Nước ép bôi da đầu ở 23 người, 6 tuần: 20 người mọc lại tóc; nhóm bôi nước chỉ 2/15 người.' },
    ],
  },
  {
    ing: 'ing_diacetyl_boldine', benefit: 'dark_spots',
    note: 'Thử chung với oligopeptide-68 và chất làm sáng khác.',
    refs: [
      { pmid: '26833454', effect: 'yes', combo: true, found: 'Phối oligopeptide-68 ở 38 phụ nữ bị nám, 12 tuần: vết nám mờ hơn trước khi dùng.' },
    ],
  },
  {
    ing: 'ing_oligopeptide_68', benefit: 'dark_spots',
    note: 'Thử chung với diacetyl boldine và chất làm sáng khác.',
    refs: [
      { pmid: '26833454', effect: 'yes', combo: true, found: 'Phối diacetyl boldine ở 38 phụ nữ bị nám, 12 tuần: vết nám mờ hơn trước khi dùng.' },
    ],
  },
  {
    ing: 'ing_diethylene_glycol_dimer_dilinoleic_acid_copolymer', benefit: 'hydration', dose: '10–20%',
    note: 'Nồng độ thử cao hơn nhiều so với liều thường dùng.',
    refs: [
      { pmid: '28371078', effect: 'yes', found: 'Kem 10% và 20% ở 50 người da khô, 4 tuần: da bớt khô và ít vết gãi hơn nhóm không bôi.' },
    ],
  },
  {
    ing: 'ing_turmeric_extract', benefit: 'soothing',
    note: 'Tổng quan gộp cả loại uống và loại bôi.',
    refs: [
      { pmid: '27213821', effect: 'mixed', found: 'Tổng quan: 10 nghiên cứu thấy bệnh da nhẹ đi so với đối chứng, còn lại chưa rõ.' },
    ],
  },
  {
    ing: 'ing_humulus_lupulus_extract', benefit: 'oil_control',
    note: 'Thử trong sữa rửa mặt phối nhiều chất.',
    refs: [
      { pmid: '30022595', effect: 'yes', combo: true, found: 'Sữa rửa mặt phối vỏ liễu và disodium cocoyl glutamate ở 21 người: bã nhờn giảm vào ngày 17.' },
    ],
  },
  {
    ing: 'ing_salix_alba_bark_extract', benefit: 'oil_control',
    note: 'Thử trong sữa rửa mặt phối nhiều chất.',
    refs: [
      { pmid: '30022595', effect: 'yes', combo: true, found: 'Sữa rửa mặt phối hoa bia và disodium cocoyl glutamate ở 21 người: bã nhờn giảm vào ngày 17.' },
    ],
  },
  {
    ing: 'ing_annona_muricata_leaf_extract', benefit: 'dark_spots',
    note: 'Tóm tắt nghiên cứu không nêu bộ phận cây và nồng độ.',
    refs: [
      { pmid: '30587480', effect: 'yes', found: 'Gel ở 26 phụ nữ, 12 tuần: chỉ số melanin và độ đỏ giảm so với đối chứng.' },
    ],
  },
  {
    ing: 'ing_hyssopus_officinalis_extract', benefit: 'barrier', dose: '0,5%',
    note: 'Thử chiết xuất từ tế bào nuôi cấy.',
    refs: [
      { pmid: '42505409', effect: 'yes', found: 'Loại 0,5% ở 10 người: mất nước qua da giảm 15%, trong khi nhóm giả dược tăng 25%.' },
    ],
  },
  {
    ing: 'ing_oleuropein', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '18377620', effect: 'yes', found: 'Bôi sau khi chiếu UVB: độ đỏ giảm khoảng 22%, mất nước qua da giảm khoảng 35%.' },
    ],
  },
  {
    ing: 'ing_lutein', benefit: 'hydration',
    note: 'Thử chung với zeaxanthin, cả uống và bôi.',
    refs: [
      { pmid: '17446716', effect: 'yes', combo: true, found: 'Phối zeaxanthin: nhóm chỉ bôi có cải thiện, nhóm vừa uống vừa bôi tốt nhất.' },
    ],
  },
  {
    ing: 'ing_zeaxanthin', benefit: 'hydration',
    note: 'Thử chung với lutein hoặc kèm viên uống.',
    refs: [
      { pmid: '17446716', effect: 'yes', combo: true, found: 'Phối lutein: nhóm chỉ bôi có cải thiện, nhóm vừa uống vừa bôi tốt nhất.' },
      { pmid: '27312122', effect: 'yes', combo: true, found: 'Serum kèm viên uống ở phụ nữ, 12 tuần: da ẩm hơn nhóm giả dược.' },
    ],
  },
  {
    ing: 'ing_zeaxanthin', benefit: 'aging',
    note: 'Serum chỉ được thử kèm viên uống.',
    refs: [
      { pmid: '27312122', effect: 'mixed', combo: true, found: 'Serum kèm viên uống, 12 tuần: nếp nhăn ít hơn giả dược, nhưng chỉ uống viên lại giảm nhiều nhất.' },
    ],
  },
  {
    ing: 'ing_betulin', benefit: 'aging', dose: '3%',
    refs: [
      { pmid: '42175889', effect: 'yes', found: 'Kem 3% ở 12 người, 2 tuần: độ đàn hồi tăng và sắc tố giảm hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_anethum_graveolens_seed_oil', benefit: 'soothing',
    note: 'Thử ở người chạy thận nhân tạo bị ngứa.',
    refs: [
      { pmid: '38264189', effect: 'yes', found: 'Dầu thì là bôi da ở 106 người, 1 tháng: ngứa giảm nhiều hơn giả dược.' },
    ],
  },
  {
    ing: 'ing_saccharomyces_cerevisiae_extract', benefit: 'texture',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '18804142', effect: 'yes', found: 'Kem có chiết xuất, 30 ngày: bề mặt da mịn hơn kem nền.' },
    ],
  },
  {
    ing: 'ing_raspberry_ketone', benefit: 'hair_loss', dose: '0,01%',
    note: 'Nghiên cứu rất nhỏ, không có nhóm đối chứng ở người.',
    refs: [
      { pmid: '18321745', effect: 'mixed', found: 'Loại 0,01% ở 10 người rụng tóc, 5 tháng: tóc mọc thêm ở một nửa số người.' },
    ],
  },
  {
    ing: 'ing_hydrolyzed_jojoba_esters', benefit: 'barrier', dose: '1,25%',
    note: 'Thử chung với glycerol 3,75%.',
    refs: [
      { pmid: '19146603', effect: 'yes', combo: true, found: 'Kem có thêm 1,25%: mất nước qua da ít hơn kem chỉ có glycerol, đo sau 8 và 24 giờ.' },
    ],
  },
  {
    ing: 'ing_resveratrol', benefit: 'aging', dose: '1%',
    note: 'Thử chung với baicalin và vitamin E, không có nhóm đối chứng.',
    refs: [
      { pmid: '25607790', effect: 'yes', combo: true, found: 'Phối baicalin 0,5% và vitamin E 1%, 12 tuần: nếp nhăn nhỏ và độ săn chắc cải thiện so với ban đầu.' },
    ],
  },
  {
    ing: 'ing_baicalin', benefit: 'aging', dose: '0,5%',
    note: 'Thử chung với resveratrol và vitamin E, không có nhóm đối chứng.',
    refs: [
      { pmid: '25607790', effect: 'yes', combo: true, found: 'Phối resveratrol 1% và vitamin E 1%, 12 tuần: nếp nhăn nhỏ và độ săn chắc cải thiện so với ban đầu.' },
    ],
  },
  {
    ing: 'ing_isatis_tinctoria_root_extract', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu bộ phận cây.',
    refs: [
      { pmid: '15124080', effect: 'mixed', found: 'Thử ở 20 người: bôi trong lúc bị kích ứng thì da bớt đỏ, bôi sau đó hoặc sau UVB thì không khác.' },
    ],
  },
  {
    ing: 'ing_potentilla_erecta_root_extract', benefit: 'soothing',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '28400287', effect: 'yes', found: 'Bôi lên da người: mạch máu co lại làm da nhạt màu, gần bằng hydrocortisone.' },
    ],
  },
  {
    ing: 'ing_artemisia_absinthium_extract', benefit: 'dark_spots',
    note: 'Thử trong kem mắt cho quầng thâm.',
    refs: [
      { pmid: '38774851', effect: 'mixed', found: 'Kem mắt ở 60 người: quầng thâm giảm so với ban đầu, nhưng cuối nghiên cứu không khác giả dược.' },
    ],
  },
  {
    ing: 'ing_anacyclus_pyrethrum_root_extract', benefit: 'dark_spots',
    refs: [
      { pmid: '36136047', effect: 'yes', found: 'Gel ở 13 người, 12 tuần: các dấu hiệu da hại do nắng giảm so với gel nền.' },
    ],
  },
  {
    ing: 'ing_croton_lechleri_resin_extract', benefit: 'hydration',
    note: 'Thử chung với dầu hạt lựu trên vùng da rạn.',
    refs: [
      { pmid: '28280300', effect: 'yes', combo: true, found: 'Kem phối dầu hạt lựu, 6 tuần: độ ẩm và độ đàn hồi của da tăng.' },
    ],
  },
  {
    ing: 'ing_punica_granatum_seed_oil', benefit: 'hydration',
    note: 'Thử chung với nhựa máu rồng trên vùng da rạn.',
    refs: [
      { pmid: '28280300', effect: 'yes', combo: true, found: 'Kem phối nhựa máu rồng, 6 tuần: độ ẩm và độ đàn hồi của da tăng.' },
    ],
  },
  {
    ing: 'ing_asparagus_racemosus_root_extract', benefit: 'oil_control',
    note: 'Tóm tắt nghiên cứu không nêu số người.',
    refs: [
      { pmid: '35268636', effect: 'yes', found: 'Bôi mặt ở nam giới, 15 và 30 ngày: bã nhờn và diện tích lỗ chân lông giảm.' },
    ],
  },
  {
    ing: 'ing_lactoferrin', benefit: 'soothing',
    note: 'Thử trên phản ứng dị ứng gây ra trong phòng nghiên cứu.',
    refs: [
      { pmid: '11298528', effect: 'mixed', found: 'Bôi trước khi tiếp xúc chất gây dị ứng: phản ứng nhẹ hơn ở khoảng một nửa số người.' },
    ],
  },
  {
    ing: 'ing_evodia_rutaecarpa_fruit_extract', benefit: 'soothing', dose: '0,1–1%',
    note: 'Thử hỗn hợp mô phỏng hoạt chất của chiết xuất, không phải chính chiết xuất.',
    refs: [
      { pmid: '16423507', effect: 'yes', found: 'Loại 0,1–1%, bôi 2 tuần: da ít đỏ hơn khi bị kích ứng, tốt hơn bisabolol.' },
    ],
  },
  {
    ing: 'ing_calcium_ascorbate', benefit: 'hydration',
    note: 'Tóm tắt nghiên cứu không nêu số người và nồng độ.',
    refs: [
      { pmid: '17256076', effect: 'yes', found: 'Bôi cẳng tay: độ ẩm da tăng nhiều hơn vitamin C thường, gần bằng vitamin E.' },
    ],
  },
  {
    ing: 'ing_tocotrienols', benefit: 'soothing', dose: '0,3%',
    note: 'Thử chung với tocopherol 10% ở người da nhạy cảm với nắng.',
    refs: [
      { pmid: '21917024', effect: 'yes', combo: true, found: 'Bôi trước khi chiếu UVB ở 30 người: da ít đỏ và ít ngứa hơn kem nền.' },
    ],
  },
  {
    ing: 'ing_acmella_oleracea_extract', benefit: 'aging',
    note: 'Không có nhóm đối chứng. Tóm tắt không nêu số người.',
    refs: [
      { pmid: '34297422', effect: 'yes', found: 'Serum bôi quanh mắt và miệng, 2 tuần: các chỉ số nếp nhăn giảm.' },
    ],
  },
  {
    ing: 'ing_quaternium_18_bentonite', benefit: 'barrier', dose: '5%',
    note: 'Thử với nhựa cây thường xuân độc.',
    refs: [
      { pmid: '7622647', effect: 'yes', found: 'Bôi trước ở 211 người: da không phản ứng hoặc phản ứng nhẹ hơn vùng không bôi.' },
    ],
  },
  {
    ing: 'ing_hypochlorous_acid', benefit: 'soothing',
    note: 'Thử trên da đầu sau cấy tóc, đánh giá qua khảo sát.',
    refs: [
      { pmid: '38051837', effect: 'mixed', found: 'Dạng xịt ở 35 người, 10 ngày: 56% bớt đỏ, 54% bớt ngứa.' },
    ],
  },
  {
    ing: 'ing_farnesol', benefit: 'hydration', dose: '0,02%',
    note: 'Thử chung với xylitol 5% ở người bị viêm da cơ địa.',
    refs: [
      { pmid: '15927814', effect: 'yes', combo: true, found: 'Kem phối xylitol 5% ở 17 người, 1 tuần: da ẩm hơn vùng bôi giả dược.' },
    ],
  },
  {
    ing: 'ing_sansho_extract', benefit: 'hydration',
    note: 'Thử chiết xuất từ tế bào nuôi cấy. Tóm tắt không nêu số người.',
    refs: [
      { pmid: '39861784', effect: 'yes', found: 'Bôi 6 tuần ở phụ nữ: độ ẩm, độ đàn hồi và độ mịn của da cải thiện.' },
    ],
  },
  {
    ing: 'ing_lactobacillus_ferment', benefit: 'soothing',
    note: 'Thử chung với men Saccharomyces trên da đầu nhạy cảm.',
    refs: [
      { pmid: '37767337', effect: 'yes', combo: true, found: 'Bôi da đầu 2 lần mỗi ngày, 28 ngày: người dùng tự đánh giá là bớt khó chịu.' },
    ],
  },
  {
    ing: 'ing_sweet_orange_oil', benefit: 'acne',
    note: 'Thử chung với tinh dầu húng quế trên nhóm rất nhỏ.',
    refs: [
      { pmid: '23235794', effect: 'yes', combo: true, found: 'Gel phối tinh dầu húng quế ở 28 người: số nốt mụn giảm 43–75% tuỳ công thức.' },
    ],
  },
  {
    ing: 'ing_ocimum_basilicum_oil', benefit: 'acne',
    note: 'Thử chung với tinh dầu cam trên nhóm rất nhỏ.',
    refs: [
      { pmid: '23235794', effect: 'yes', combo: true, found: 'Gel phối tinh dầu cam ở 28 người: số nốt mụn giảm 43–75% tuỳ công thức.' },
    ],
  },
  {
    ing: 'ing_cordyceps_sinensis_extract', benefit: 'dark_spots',
    note: 'Người tham gia đều uống thêm tranexamic acid, nên chưa rõ phần tác dụng của riêng chiết xuất.',
    refs: [
      { pmid: '40590148', effect: 'mixed', combo: true, found: 'Bôi kèm uống tranexamic acid ở 62 phụ nữ bị nám, 12 tuần: vết nám mờ hơn trước khi dùng.' },
    ],
  },
]
