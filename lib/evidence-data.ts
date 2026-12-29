/**
 * Nghiên cứu theo công dụng của nguyên liệu. Quy tắc nhập:
 * - Chỉ ghi nghiên cứu có thật trên PubMed và đã đọc ít nhất phần tóm tắt; `found` viết theo tóm tắt đó, không suy thêm.
 * - Nghiên cứu không thấy tác dụng cũng phải ghi (effect 'no'), đừng chỉ chọn bài khen.
 * - Thử chung nhiều hoạt chất thì đánh dấu `combo`. Tóm tắt không nêu số người thì bỏ trống `n`. Không viết lời hứa chữa bệnh.
 */
import type { Claim, Study } from './evidence.ts'

export const STUDIES: Record<string, Study> = {
  '1303072': { title: 'A comparative study of gluconolactone versus benzoyl peroxide in the treatment of acne', year: 1992, kind: 'rct', n: 150, journal: 'Australas J Dermatol', doi: '10.1111/j.1440-0960.1992.tb00100.x' },
  '2528260': { title: 'Double-blind comparison of azelaic acid and hydroquinone in the treatment of melasma', year: 1989, kind: 'rct', n: 155, journal: 'Acta Derm Venereol Suppl (Stockh)', doi: '10.2340/000155551435861' },
  '3301220': { title: 'Effects of sulfur and salicylic acid in a shampoo base in the treatment of dandruff: a double-blind study using corneocyte counts and clinical grading', year: 1987, kind: 'rct', n: 48, journal: 'Cutis' },
  '7657446': { title: 'Topical nicotinamide compared with clindamycin gel in the treatment of inflammatory acne vulgaris', year: 1995, kind: 'rct', n: 76, journal: 'Int J Dermatol' },
  '8582464': { title: 'Comparative efficacy of hamamelis distillate and hydrocortisone cream in atopic eczema', year: 1995, kind: 'rct', n: 72, journal: 'Eur J Clin Pharmacol', doi: '10.1007/BF00194335' },
  '8634809': { title: 'Clinical improvement of photoaged skin with 50% glycolic acid. A double-blind vehicle-controlled study', year: 1996, kind: 'controlled', n: 41, journal: 'Dermatol Surg', doi: '10.1111/j.1524-4725.1996.tb00347.x' },
  '9680769': { title: 'Comparison of salicylic acid and urea versus ammonium lactate for the treatment of foot xerosis. A randomized, double-blind, clinical study', year: 1998, kind: 'rct', n: 70, journal: 'J Am Podiatr Med Assoc', doi: '10.7547/87507315-88-7-332' },
  '9692305': { title: 'Digital image analysis of the effect of topically applied linoleic acid on acne microcomedones', year: 1998, kind: 'rct', journal: 'Clin Exp Dermatol', doi: '10.1046/j.1365-2230.1998.00315.x' },
  '9894360': { title: 'A clinicopathological study of the effects of topical retinyl propionate cream in skin photoageing', year: 1998, kind: 'rct', n: 80, journal: 'Clin Exp Dermatol', doi: '10.1046/j.1365-2230.1998.00331.x' },
  '10799352': { title: 'Proof of efficacy of Kamillosan(R) cream in atopic eczema', year: 2000, kind: 'rct', journal: 'Eur J Med Res' },
  '10965426': { title: 'Effect of topically applied dexpanthenol on epidermal barrier function and stratum corneum hydration. Results of a human in vivo study', year: 2000, kind: 'rct', journal: 'Arzneimittelforschung', doi: '10.1055/s-0031-1300268' },
  '10971324': { title: 'Nicotinamide increases biosynthesis of ceramides as well as other stratum corneum lipids to improve the epidermal permeability barrier', year: 2000, kind: 'open', journal: 'Br J Dermatol', doi: '10.1111/j.1365-2133.2000.03705.x' },
  '11534318': { title: 'Clinical effectiveness and tolerance of climbazole containing dandruff shampoo in patients with seborrheic scalp eczema', year: 2001, kind: 'open', n: 30, journal: 'Praxis (Bern 1994)' },
  '11867970': { title: 'Anti-inflammatory efficacy of topical preparations with 10% hamamelis distillate in a UV erythema test', year: 2002, kind: 'controlled', n: 40, journal: 'Skin Pharmacol Appl Skin Physiol', doi: '10.1159/000049400' },
  '11978141': { title: 'Clinical evaluation of 40% urea and 12% ammonium lactate in the treatment of xerosis', year: 2002, kind: 'rct', n: 25, journal: 'Am J Clin Dermatol', doi: '10.2165/00128071-200203030-00007' },
  '12013198': { title: 'A double-blind study comparing the effect of glycerin and urea on dry, eczematous skin in atopic patients', year: 2002, kind: 'rct', n: 197, journal: 'Acta Derm Venereol', doi: '10.1080/000155502753600885' },
  '12100180': { title: 'The effect of niacinamide on reducing cutaneous pigmentation and suppression of melanosome transfer', year: 2002, kind: 'rct', n: 138, journal: 'Br J Dermatol', doi: '10.1046/j.1365-2133.2002.04834.x' },
  '12451368': { title: 'Treatment of dandruff with 5% tea tree oil shampoo', year: 2002, kind: 'rct', n: 126, journal: 'J Am Acad Dermatol', doi: '10.1067/mjd.2002.122734' },
  '12535285': { title: 'The ability of betaine to reduce the irritating effects of detergents assessed visually, histologically and by bioengineering methods', year: 2003, kind: 'controlled', n: 21, journal: 'Skin Res Technol', doi: '10.1034/j.1600-0846.2003.00367.x' },
  '12553635': { title: 'A double-blind clinical trial comparing the efficacy and safety of pure lanolin versus ammonium lactate 12% cream for the treatment of moderate to severe foot xerosis', year: 2003, kind: 'rct', n: 92, journal: 'Cutis' },
  '12823436': { title: 'Topical ascorbic acid on photoaged skin. Clinical, topographical and ultrastructural evaluation: double-blind study vs. placebo', year: 2003, kind: 'rct', journal: 'Exp Dermatol', doi: '10.1034/j.1600-0625.2003.00008.x' },
  '14522625': { title: 'The treatment of atopic dermatitis with licorice gel', year: 2003, kind: 'rct', journal: 'J Dermatolog Treat', doi: '10.1080/09546630310014369' },
  '14616378': { title: 'Randomized, placebo-controlled, double blind study on the clinical efficacy of a cream containing 5% alpha-lipoic acid related to photoageing of facial skin', year: 2003, kind: 'rct', n: 33, journal: 'Br J Dermatol', doi: '10.1046/j.1365-2133.2003.05597.x' },
  '15002657': { title: 'A polyhydroxy acid skin care regimen provides antiaging effects comparable to an alpha-hydroxyacid regimen', year: 2004, kind: 'controlled', journal: 'Cutis' },
  '15304189': { title: 'A double-blind randomized trial of 5% ascorbic acid vs. 4% hydroquinone in melasma', year: 2004, kind: 'rct', n: 16, journal: 'Int J Dermatol', doi: '10.1111/j.1365-4632.2004.02134.x' },
  '15724344': { title: 'A randomized double-blind controlled trial comparing extra virgin coconut oil with mineral oil as a moisturizer for mild to moderate xerosis', year: 2004, kind: 'rct', journal: 'Dermatitis', doi: '10.2310/6620.2004.04006' },
  '15908760': { title: 'Protective effects of different marigold (Calendula officinalis L.) and rosemary cream preparations against sodium-lauryl-sulfate-induced irritant contact dermatitis', year: 2005, kind: 'controlled', journal: 'Skin Pharmacol Physiol', doi: '10.1159/000085865' },
  '16029678': { title: 'Double-blinded, placebo-controlled trial of green tea extracts in the clinical and histologic appearance of photoaging skin', year: 2005, kind: 'rct', n: 40, journal: 'Dermatol Surg', doi: '10.1111/j.1524-4725.2005.31731' },
  '16029679': { title: 'Niacinamide: A B vitamin that improves aging facial skin appearance', year: 2005, kind: 'rct', n: 50, journal: 'Dermatol Surg', doi: '10.1111/j.1524-4725.2005.31732' },
  '16209160': { title: 'Niacinamide-containing facial moisturizer improves skin barrier and benefits subjects with rosacea', year: 2005, kind: 'rct', n: 50, journal: 'Cutis' },
  '16552540': { title: 'Anti-inflammatory efficacy of Licochalcone A: correlation of clinical potency and in vitro effects', year: 2006, kind: 'rct', journal: 'Arch Dermatol Res', doi: '10.1007/s00403-006-0654-4' },
  '16766489': { title: 'The effect of 2% niacinamide on facial sebum production', year: 2006, kind: 'rct', n: 130, journal: 'J Cosmet Laser Ther', doi: '10.1080/14764170600717704' },
  '17026654': { title: 'Moisturizing effect of cosmetic formulations containing Aloe vera extract in different concentrations assessed by skin bioengineering techniques', year: 2006, kind: 'controlled', n: 20, journal: 'Skin Res Technol', doi: '10.1111/j.0909-752X.2006.00155.x' },
  '17129261': { title: 'Clinical efficacy assessment in photodamaged skin of 0.5% and 1.0% idebenone', year: 2005, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2005.00305.x' },
  '17168872': { title: 'Silk sericin as a moisturizer: an in vivo study', year: 2005, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2005.00200.x' },
  '17314442': { title: 'The efficacy of 5% topical tea tree oil gel in mild to moderate acne vulgaris: a randomized, double-blind placebo-controlled study', year: 2007, kind: 'rct', n: 60, journal: 'Indian J Dermatol Venereol Leprol', doi: '10.4103/0378-6323.30646' },
  '17348991': { title: 'Reduction in the appearance of facial hyperpigmentation by topical N-acetyl glucosamine', year: 2007, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2007.00295.x' },
  '17388924': { title: 'Evaluation of efficacy and safety of rucinol serum in patients with melasma: a randomized controlled trial', year: 2007, kind: 'rct', n: 32, journal: 'Br J Dermatol', doi: '10.1111/j.1365-2133.2007.07814.x' },
  '18025807': { title: 'Placebo-controlled, double-blind, randomized, prospective study of a glycerol-based emollient on eczematous skin in atopic dermatitis: biophysical and clinical evaluation', year: 2008, kind: 'rct', journal: 'Skin Pharmacol Physiol', doi: '10.1159/000111134' },
  '18452434': { title: 'Combined retinol-lactose-glycolic acid effects on photoaged skin: a double-blind placebo-controlled study', year: 2008, kind: 'rct', n: 40, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2008.00441.x' },
  '18489289': { title: 'Evaluation of anti-wrinkle efficacy of adenosine-containing products using the FOITS technique', year: 2006, kind: 'rct', n: 126, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1467-2494.2006.00349.x' },
  '18489348': { title: 'Anti-microbial and -inflammatory activity and efficacy of phytosphingosine: an in vitro and in vivo study addressing acne vulgaris', year: 2007, kind: 'open', journal: 'Int J Cosmet Sci', doi: '10.1111/j.1467-2494.2007.00378.x' },
  '18492182': { title: 'Topical palmitoyl pentapeptide provides improvement in photoaged human facial skin', year: 2005, kind: 'rct', n: 93, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1467-2494.2005.00261.x' },
  '18498517': { title: 'Nudging hair shedding by antidandruff shampoos. A comparison of 1% ketoconazole, 1% piroctone olamine and 1% zinc pyrithione formulations', year: 2002, kind: 'rct', n: 150, journal: 'Int J Cosmet Sci', doi: '10.1046/j.1467-2494.2002.00145.x' },
  '18503415': { title: 'The antidandruff efficacy of a shampoo containing piroctone olamine and salicylic acid in comparison to that of a zinc pyrithione shampoo', year: 2000, kind: 'rct', n: 19, journal: 'Int J Cosmet Sci', doi: '10.1046/j.1467-2494.2000.00024.x' },
  '18503551': { title: 'Clinical, biometric and structural evaluation of the long-term effects of a topical treatment with ascorbic acid and madecassoside in photoaged human skin', year: 2008, kind: 'rct', n: 20, journal: 'Exp Dermatol', doi: '10.1111/j.1600-0625.2008.00732.x' },
  '18837701': { title: 'Efficiency of ellagic acid and arbutin in melasma: a randomized, prospective, open-label study', year: 2008, kind: 'rct', journal: 'J Dermatol', doi: '10.1111/j.1346-8138.2008.00522.x' },
  '19134126': { title: 'Comparison of clinical efficacies of sodium ascorbyl phosphate, retinol and their combination in acne treatment', year: 2009, kind: 'rct', journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2008.00479.x' },
  '19250161': { title: 'Randomized study comparing the efficacy and tolerance of a lipophillic hydroxy acid derivative of salicylic acid and 5% benzoyl peroxide in the treatment of facial acne vulgaris', year: 2009, kind: 'rct', n: 80, journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2009.00418.x' },
  '19450919': { title: 'The effects of topical isoflavones on postmenopausal skin: double-blind and randomized clinical trial of efficacy', year: 2009, kind: 'rct', n: 36, journal: 'Eur J Obstet Gynecol Reprod Biol', doi: '10.1016/j.ejogrb.2009.04.007' },
  '19624730': { title: 'Bifidobacterium longum lysate, a new ingredient for reactive skin', year: 2010, kind: 'rct', n: 66, journal: 'Exp Dermatol', doi: '10.1111/j.1600-0625.2009.00932.x' },
  '19753737': { title: 'Dexpanthenol enhances skin barrier repair and reduces inflammation after sodium lauryl sulphate-induced irritation', year: 2002, kind: 'rct', journal: 'J Dermatolog Treat', doi: '10.1080/09546630212345674' },
  '19874316': { title: 'A randomized, double-blind, vehicle-controlled study of a preparation containing undecylenoyl phenylalanine 2% in the treatment of solar lentigines', year: 2010, kind: 'rct', journal: 'Clin Exp Dermatol', doi: '10.1111/j.1365-2230.2009.03605.x' },
  '20367669': { title: 'Sodium L-ascorbyl-2-phosphate 5% lotion for the treatment of acne vulgaris: a randomized, double-blind, controlled trial', year: 2010, kind: 'rct', n: 50, journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2010.00480.x' },
  '20374604': { title: 'A randomized, controlled comparative study of the wrinkle reduction benefits of a cosmetic niacinamide/peptide/retinyl propionate product regimen vs. a prescription 0.02% tretinoin product regimen', year: 2010, kind: 'rct', n: 196, journal: 'Br J Dermatol', doi: '10.1111/j.1365-2133.2009.09436.x' },
  '20548876': { title: 'The Efficacy and Safety of 4-n-butylresorcinol 0.1% Cream for the Treatment of Melasma: A Randomized Controlled Split-face Trial', year: 2010, kind: 'rct', n: 20, journal: 'Ann Dermatol', doi: '10.5021/ad.2010.22.1.21' },
  '20642768': { title: 'Whitening effect of alpha-bisabolol in Asian women subjects', year: 2010, kind: 'rct', n: 28, journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2010.00560.x' },
  '20877959': { title: 'Profile of wound healing process induced by allantoin', year: 2010, kind: 'lab', journal: 'Acta Cir Bras' },
  '21087067': { title: 'Botanical extracts as anti-aging preparations for the skin: a systematic review', year: 2010, kind: 'review', journal: 'Drugs Aging', doi: '10.2165/11584420-000000000-00000' },
  '21272039': { title: 'Efficacy of a piroctone olamine/climbazol shampoo in comparison with a zinc pyrithione shampoo in subjects with moderate to severe dandruff', year: 2011, kind: 'rct', journal: 'Int J Cosmet Sci', doi: '10.1111/j.1468-2494.2010.00623.x' },
  '21896132': { title: 'A 10% glycolic acid containing oil-in-water emulsion improves mild acne: a randomized double-blind placebo-controlled trial', year: 2011, kind: 'rct', n: 120, journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2011.00572.x' },
  '21928714': { title: 'Calendula extract: effects on mechanical parameters of human skin', year: 2011, kind: 'rct', n: 21, journal: 'Acta Pol Pharm' },
  '21982351': { title: 'Skin moisturizing effects of panthenol-based formulations', year: 2011, kind: 'controlled', journal: 'J Cosmet Sci' },
  '22052267': { title: 'Efficacy of cream-based novel formulations of hyaluronic acid of different molecular weights in anti-wrinkle treatment', year: 2011, kind: 'rct', n: 76, journal: 'J Drugs Dermatol' },
  '22360332': { title: 'Topically applied L-carnitine effectively reduces sebum secretion in human skin', year: 2012, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2011.00597.x' },
  '22360333': { title: 'Clinical and instrumental assessment of the effects of a new product based on hydroxypropyl chitosan and potassium azeloyl diglycinate in the management of rosacea', year: 2012, kind: 'rct', n: 42, journal: 'J Cosmet Dermatol', doi: '10.1111/j.1473-2165.2011.00598.x' },
  '22369176': { title: 'Randomized controlled study of a cosmetic treatment for mild acne', year: 2012, kind: 'rct', n: 60, journal: 'Clin Exp Dermatol', doi: '10.1111/j.1365-2230.2011.04317.x' },
  '22506692': { title: 'Topical 5% tranexamic acid for the treatment of melasma in Asians: a double-blind randomized controlled clinical trial', year: 2012, kind: 'rct', n: 23, journal: 'J Cosmet Laser Ther', doi: '10.3109/14764172.2012.685478' },
  '22584263': { title: 'Effects of glyceryl glucoside on AQP3 expression, barrier function and hydration of human skin', year: 2012, kind: 'rct', journal: 'Skin Pharmacol Physiol', doi: '10.1159/000338190' },
  '22585103': { title: 'Clay jojoba oil facial mask for lesioned skin and mild acne--results of a prospective, observational pilot study', year: 2012, kind: 'open', n: 194, journal: 'Forsch Komplementmed', doi: '10.1159/000338076' },
  '22916312': { title: 'Treatment of xerosis with a topical formulation containing glyceryl glucoside, natural moisturizing factors, and ceramide', year: 2012, kind: 'rct', n: 169, journal: 'J Clin Aesthet Dermatol' },
  '22995032': { title: 'Effect of olive and sunflower seed oil on the adult skin barrier: implications for neonatal skin care', year: 2013, kind: 'rct', n: 19, journal: 'Pediatr Dermatol', doi: '10.1111/j.1525-1470.2012.01865.x' },
  '23031632': { title: 'The treatment of melasma by silymarin cream', year: 2012, kind: 'rct', n: 96, journal: 'BMC Dermatol', doi: '10.1186/1471-5945-12-18' },
  '23417317': { title: 'The anti-wrinkle efficacy of argireline, a synthetic hexapeptide, in Chinese subjects: a randomized, placebo-controlled study', year: 2013, kind: 'rct', n: 60, journal: 'Am J Clin Dermatol', doi: '10.1007/s40257-013-0009-9' },
  '23652894': { title: 'The Effects of Filtrate of the Secretion of the Cryptomphalus Aspersa on Photoaged Skin', year: 2013, kind: 'rct', n: 25, journal: 'J Drugs Dermatol' },
  '23914212': { title: 'Comparison of topical 5% nicotinamid gel versus 2% clindamycin gel in the treatment of the mild-moderate acne vulgaris: A double-blinded randomized clinical trial', year: 2013, kind: 'rct', n: 60, journal: 'J Res Med Sci' },
  '23918998': { title: 'Kojic Acid vis-a-vis its Combinations with Hydroquinone and Betamethasone Valerate in Melasma: A Randomized, Single Blind, Comparative Study of Efficacy and Safety', year: 2013, kind: 'rct', n: 80, journal: 'Indian J Dermatol', doi: '10.4103/0019-5154.113940' },
  '24688154': { title: 'Effects of trans-4-(aminomethyl) cyclohexanecarboxylic acid/potassium azeloyl diglycinate/niacinamide topical emulsion in Thai adults with melasma: a single-center, randomized, double-blind, controlled study', year: 2010, kind: 'rct', n: 67, journal: 'Curr Ther Res Clin Exp', doi: '10.1016/S0011-393X(10)80001-3' },
  '24910270': { title: 'A double-blind vehicle-controlled study of a preparation containing undecylenoyl phenylalanine 2% in the treatment of melasma in females', year: 2014, kind: 'rct', n: 40, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12089' },
  '25607563': { title: 'A randomized controlled clinical study to evaluate the effectiveness of an active moisturizing lotion with colloidal oatmeal skin protectant versus its vehicle for the relief of xerosis', year: 2014, kind: 'rct', journal: 'J Drugs Dermatol' },
  '25673976': { title: 'The effect of dietary and/or cosmetic argan oil on postmenopausal skin elasticity', year: 2015, kind: 'open', n: 60, journal: 'Clin Interv Aging', doi: '10.2147/CIA.S71684' },
  '25802513': { title: 'Epidermal permeability barrier in the treatment of keratosis pilaris', year: 2015, kind: 'rct', journal: 'Dermatol Res Pract', doi: '10.1155/2015/205012' },
  '25842469': { title: 'Rosemary oil vs minoxidil 2% for the treatment of androgenetic alopecia: a randomized comparative trial', year: 2015, kind: 'rct', journal: 'Skinmed' },
  '25914553': { title: 'A dermocosmetic containing bakuchiol, Ginkgo biloba extract and mannitol improves the efficacy of adapalene in patients with acne vulgaris: result from a controlled randomized trial', year: 2015, kind: 'rct', n: 111, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S81691' },
  '26654776': { title: 'β-Glucan-based cream (containing pleuran isolated from pleurotus ostreatus) in supportive treatment of mild-to-moderate atopic dermatitis', year: 2016, kind: 'open', n: 105, journal: 'J Dermatolog Treat', doi: '10.3109/09546634.2015.1117565' },
  '26832428': { title: 'Randomised controlled trial of topical kanuka honey for the treatment of acne', year: 2016, kind: 'rct', n: 136, journal: 'BMJ Open', doi: '10.1136/bmjopen-2015-009448' },
  '28686779': { title: 'Efficacy and Tolerability of a Cosmetic Skin Care Product With Trans-4-t-butylcyclohexanol and Licochalcone A in Subjects With Sensitive Skin Prone to Redness and Rosacea', year: 2017, kind: 'open', n: 1221, journal: 'J Drugs Dermatol' },
  '29055953': { title: 'An Open-Label Randomized Multicenter Study Assessing the Noninferiority of a Caffeine-Based Topical Liquid 0.2% versus Minoxidil 5% Solution in Male Androgenetic Alopecia', year: 2017, kind: 'rct', n: 210, journal: 'Skin Pharmacol Physiol', doi: '10.1159/000481141' },
  '29282180': { title: 'Safety and Antipruritic Efficacy of a Menthol-Containing Moisturizing Cream', year: 2017, kind: 'open', n: 60, journal: 'Skinmed' },
  '29947134': { title: 'Prospective, randomized, double-blind assessment of topical bakuchiol and retinol for facial photoageing', year: 2019, kind: 'rct', n: 44, journal: 'Br J Dermatol', doi: '10.1111/bjd.16918' },
  '30027612': { title: 'Antiaging efficacy of a retinaldehyde-based cream compared with glycolic acid peel sessions: A randomized controlled study', year: 2018, kind: 'rct', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12511' },
  '30588129': { title: 'Treatment of acne with a combination of propolis, tea tree oil, and Aloe vera compared to erythromycin cream: two double-blind investigations', year: 2018, kind: 'rct', n: 60, journal: 'Clin Pharmacol', doi: '10.2147/CPAA.S180474' },
  '30825454': { title: 'Effective Tyrosinase Inhibition by Thiamidol Results in Significant Improvement of Mild to Moderate Melasma', year: 2019, kind: 'rct', journal: 'J Invest Dermatol', doi: '10.1016/j.jid.2019.02.013' },
  '30945430': { title: 'Efficacy and safety of moisturizer containing 5% panthenol, madecassoside, and copper-zinc-manganese versus 0.02% triamcinolone acetonide cream in decreasing adverse reaction and downtime after ablative fractional carbon dioxide laser resurfacing: A split-face, double-blinded, randomized, controlled trial', year: 2019, kind: 'rct', n: 20, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.12951' },
  '30987568': { title: 'Testing an Ectoin Containing Emollient for Atopic Dermatitis', year: 2019, kind: 'open', n: 30, journal: 'Curr Pediatr Rev', doi: '10.2174/1573396315666190415144244' },
  '31518087': { title: 'In vivo studies of resveratrol contained in cosmetic emulsions', year: 2019, kind: 'controlled', journal: 'Acta Biochim Pol', doi: '10.18388/abp.2019_2838' },
  '31532576': { title: 'Combined effects of glycerol and petrolatum in an emollient cream: A randomized, double-blind, crossover study in healthy volunteers with dry skin', year: 2020, kind: 'rct', n: 51, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13163' },
  '31957954': { title: 'Preparation and evaluation of anti-wrinkle cream containing saffron extract and avocado oil', year: 2020, kind: 'open', n: 20, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13284' },
  '31975502': { title: 'Anti-aging and brightening effects of a topical treatment containing vitamin C, vitamin E, and raspberry leaf cell culture extract: A split-face, randomized controlled trial', year: 2020, kind: 'controlled', n: 50, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13305' },
  '32484623': { title: 'Effects of Colloidal Oatmeal Topical Atopic Dermatitis Cream on Skin Microbiome and Skin Barrier Properties', year: 2020, kind: 'rct', n: 61, journal: 'J Drugs Dermatol' },
  '32697476': { title: 'The Effect of Sunflower Seed and Almond Oil on Preterm Infant Skin: A Randomized Controlled Trial', year: 2020, kind: 'rct', n: 90, journal: 'Adv Skin Wound Care', doi: '10.1097/01.ASW.0000672500.18525.2e' },
  '32812270': { title: 'The effects of green tea on acne vulgaris: A systematic review and meta-analysis of randomized clinical trials', year: 2021, kind: 'review', n: 247, journal: 'Phytother Res', doi: '10.1002/ptr.6809' },
  '32983333': { title: 'Efficacy and Tolerability of Topical Nicotinamide Plus Antibacterial Adhesive Agents and Zinc-Pyrrolidone Carboxylic Acid Versus Placebo as an Adjuvant Treatment for Moderate Acne Vulgaris in Indonesia: A Multicenter, Double-blind, Randomized, Controlled Trial', year: 2020, kind: 'rct', n: 140, journal: 'J Clin Aesthet Dermatol' },
  '32985076': { title: 'A novel skin brightening topical technology', year: 2020, kind: 'open', n: 42, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13741' },
  '33034949': { title: 'Evidence-based topical treatments (azelaic acid, salicylic acid, nicotinamide, sulfur, zinc, and fruit acid) for acne: an abridged version of a Cochrane systematic review', year: 2020, kind: 'review', n: 3880, journal: 'J Evid Based Med', doi: '10.1111/jebm.12411' },
  '33413787': { title: 'Efficacy and Safety of Centella Asiatica (L.) Urb. on Wrinkles: A Systematic Review of Published Data and Network Meta-Analysis', year: 2020, kind: 'review', n: 172, journal: 'J Cosmet Sci' },
  '33544448': { title: 'Pumpkin seed oil vs. minoxidil 5% topical foam for the treatment of female pattern hair loss: A randomized comparative trial', year: 2021, kind: 'rct', n: 60, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13976' },
  '33569865': { title: 'The efficacy and safety of multilamellar vesicle containing retinaldehyde: A double-blinded, randomized, split-face controlled study', year: 2021, kind: 'rct', n: 23, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.13993' },
  '33984185': { title: 'A daily regimen of a ceramide-dominant moisturizing cream and cleanser restores the skin permeability barrier in adults with moderate eczema: A randomized trial', year: 2021, kind: 'rct', journal: 'Dermatol Ther', doi: '10.1111/dth.14970' },
  '33988887': { title: 'Efficacy and safety of topical isobutylamido thiazolyl resorcinol (Thiamidol) vs. 4% hydroquinone cream for facial melasma: an evaluator-blinded, randomized controlled trial', year: 2021, kind: 'rct', n: 50, journal: 'J Eur Acad Dermatol Venereol', doi: '10.1111/jdv.17344' },
  '34214362': { title: 'Role of Centella asiatica and ceramide in skin barrier improvement: a double blind clinical trial of Indonesian batik workers', year: 2021, kind: 'rct', n: 30, journal: 'J Basic Clin Physiol Pharmacol', doi: '10.1515/jbcpp-2020-0510' },
  '34644769': { title: 'Effects of dipotassium glycyrrhizinate on wound healing', year: 2021, kind: 'lab', journal: 'Acta Cir Bras', doi: '10.1590/ACB360801' },
  '34910367': { title: 'Evaluation of the anti-wrinkle effect of a lipophilic pro-vitamin C derivative, tetra-isopalmitoyl ascorbic acid', year: 2022, kind: 'rct', n: 69, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.14604' },
  '34980969': { title: 'Evidence for the Efficacy of Over-the-counter Vitamin A Cosmetic Products in the Improvement of Facial Skin Aging: A Systematic Review', year: 2021, kind: 'review', journal: 'J Clin Aesthet Dermatol' },
  '35486440': { title: 'Ferulic acid - A novel topical agent in reducing signs of photoaging', year: 2022, kind: 'open', n: 20, journal: 'Dermatol Ther', doi: '10.1111/dth.15543' },
  '36502500': { title: 'Prospective, randomized, double-blind clinical study of split-body comparison of topical hydroquinone and hexylresorcinol for skin pigment appearance', year: 2023, kind: 'rct', n: 32, journal: 'Arch Dermatol Res', doi: '10.1007/s00403-022-02514-0' },
  '36762391': { title: 'The synergistic effect of retinyl propionate and hydroxypinacolone retinoate on skin aging', year: 2023, kind: 'open', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15662' },
  '36769815': { title: 'Significant Reversal of Facial Wrinkle, Pigmented Spot and Roughness by Daily Application of Galactomyces Ferment Filtrate-Containing Skin Products for 12 Months-An 11-Year Longitudinal Skin Aging Rejuvenation Study', year: 2023, kind: 'open', n: 86, journal: 'J Clin Med', doi: '10.3390/jcm12031168' },
  '37098775': { title: 'Selenium Disulfide-based shampoo applied for 4 weeks significantly improves dandruff and seborrheic dermatitis', year: 2023, kind: 'open', journal: 'Eur J Dermatol', doi: '10.1684/ejd.2023.4402' },
  '37128827': { title: 'Efficacy of topical vitamin C in melasma and photoaging: A systematic review', year: 2023, kind: 'review', n: 139, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15748' },
  '37194909': { title: 'Efficacy of anti-sebum moisturizing cream containing 2% l-carnitine and 5% epigallocatechin gallate in seborrhea: A randomized clinical trial', year: 2023, kind: 'rct', n: 90, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15816' },
  '37235713': { title: 'The effect of Salix alba L. bark extract on dark circles in vitro and in vivo', year: 2023, kind: 'open', n: 29, journal: 'Int J Cosmet Sci', doi: '10.1111/ics.12873' },
  '37550898': { title: 'A systematic review to evaluate the efficacy of azelaic acid in the management of acne, rosacea, melasma and skin aging', year: 2023, kind: 'review', journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.15923' },
  '37792331': { title: 'Topical Ectoin Versus Topical Dexpanthenol for Managing Acute Radiodermatitis Associated With Breast Cancer Radiotherapy: A Randomized Double-Blind Study', year: 2023, kind: 'rct', n: 50, journal: 'Dermatitis', doi: '10.1089/derm.2023.0055' },
  '37927123': { title: 'Efficacy of castor oil cream in treating infraorbital hyperpigmentation: An exploratory single-arm clinical trial', year: 2024, kind: 'open', n: 25, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.16056' },
  '38021422': { title: 'Oral and Topical Administration of a Standardized Saw Palmetto Oil Reduces Hair Fall and Improves the Hair Growth in Androgenetic Alopecia Subjects - A 16-Week Randomized, Placebo-Controlled Study', year: 2023, kind: 'rct', n: 80, journal: 'Clin Cosmet Investig Dermatol', doi: '10.2147/CCID.S435795' },
  '38283017': { title: 'Efficacy of Oral, Topical, and Intradermal Tranexamic Acid in Patients with Melasma - A Meta-Analysis', year: 2024, kind: 'review', journal: 'Indian Dermatol Online J', doi: '10.4103/idoj.idoj_495_22' },
  '38564380': { title: 'Efficacy and Tolerability of Topical 0.1% Stabilized Bioactive Retinol for Photoaging: A Vehicle-Controlled Integrated Analysis', year: 2024, kind: 'controlled', n: 471, journal: 'J Drugs Dermatol', doi: '10.36849/JDD.8124' },
  '38564402': { title: 'Human Clinical Trials Using Topical Bakuchiol Formulations for the Treatment of Skin Disorders: A Systematic Review', year: 2024, kind: 'review', journal: 'J Drugs Dermatol', doi: '10.36849/JDD.7763' },
  '38829483': { title: 'Effectiveness of topical hyaluronic acid of different molecular weights in xerosis cutis treatment in elderly: a double-blind, randomized controlled trial', year: 2024, kind: 'rct', n: 36, journal: 'Arch Dermatol Res', doi: '10.1007/s00403-024-03003-2' },
  '38918942': { title: 'The effectiveness and safety of 3% tranexamic acid cream vs. 4% hydroquinone cream for mixed-type melasma in skin of color: a double-blind, split-face, randomized controlled trial', year: 2024, kind: 'rct', n: 20, journal: 'Acta Dermatovenerol Alp Pannonica Adriat' },
  '39107974': { title: 'Holistic investigation of the anti-wrinkle and repair efficacy of a facial cream enriched with C-xyloside', year: 2024, kind: 'open', n: 49, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.16489' },
  '39444151': { title: 'Glutathione as a skin-lightening agent and in melasma: a systematic review', year: 2025, kind: 'review', journal: 'Int J Dermatol', doi: '10.1111/ijd.17535' },
  '39555866': { title: 'The Efficacy of Topical Cosmetic Containing Alpha-Arbutin 5% and Kojic Acid 2% Compared With Triple Combination Cream for the Treatment of Melasma: A Split-Face, Evaluator-Blinded Randomized Pilot Study', year: 2025, kind: 'rct', n: 30, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.16562' },
  '39769217': { title: 'Treatment with Ascorbyl Glucoside-Arginine Complex Ameliorates Solar Lentigos', year: 2024, kind: 'controlled', n: 27, journal: 'Int J Mol Sci', doi: '10.3390/ijms252413453' },
  '40109645': { title: 'Effect of topical treatment with urea in ichthyosis, atopic dermatitis, psoriasis, and other skin conditions-a systematic review', year: 2025, kind: 'review', journal: 'Ann Med Surg (Lond)', doi: '10.1097/MS9.0000000000002797' },
  '40538529': { title: 'Ferulic Acid Use for Skin Applications: A Systematic Review', year: 2025, kind: 'review', journal: 'J Clin Aesthet Dermatol' },
  '40656290': { title: 'Rosmagain™ as a Natural Therapeutic for Hair Regrowth and Scalp Health: A Double-Blind, Randomized, Three-Armed, Placebo-Controlled Clinical Trial', year: 2025, kind: 'rct', n: 90, journal: 'Cureus', doi: '10.7759/cureus.85906' },
  '40682399': { title: 'The Effectiveness and Safety of a Skin Care Product With Centella asiatica Leaf Extract, Ceramide NP, and Panthenol in Subjects With Sensitive Skin: A Prospective, Observational Study', year: 2025, kind: 'open', n: 88, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70324' },
  '41037526': { title: '1% Colloidal Oatmeal Cream/Baby Wash Regimen Improved Atopic Dermatitis in Pediatric Patients From First Use', year: 2025, kind: 'open', n: 31, journal: 'J Drugs Dermatol', doi: '10.36849/JDD.9095' },
  '41187241': { title: 'Caffeine Supplementation and Hair: A Systematic Review', year: 2025, kind: 'review', journal: 'J Drugs Dermatol', doi: '10.36849/JDD.8902' },
  '41277649': { title: 'Keratosis pilaris: a systematic review of the literature and strategies for optimal treatment', year: 2025, kind: 'review', journal: 'Eur J Dermatol', doi: '10.1684/ejd.2025.4951' },
  '41312593': { title: 'Enhancing Facial Rejuvenation Outcomes With a Novel Retinaldehyde-Based Cream: A Comparative Randomized Intra-Individual Study', year: 2025, kind: 'rct', n: 66, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.70555' },
  '41562471': { title: 'A Randomized Controlled Trial of the Genistein Plus Bakuchiol and Vitamins (GEN+) Product for Male Facial Skin: Effects on Skin Appearance and Properties', year: 2026, kind: 'rct', n: 80, journal: 'Skin Res Technol', doi: '10.1111/srt.70310' },
  '41566113': { title: 'Efficacy and Tolerability of 0.2% Thiamidol Cream for Facial Hyperpigmentation: A Randomized, Double-Blind, and Vehicle-Controlled Study', year: 2026, kind: 'rct', n: 200, journal: 'Dermatol Ther (Heidelb)', doi: '10.1007/s13555-025-01649-y' },
  '41729119': { title: 'Comparative Evaluation of Topical Stabilized Retinaldehyde 0.1% vs. 0.05% on Skin Biophysical and Biomechanical Parameters', year: 2026, kind: 'open', n: 56, journal: 'Skin Res Technol', doi: '10.1111/srt.70326' },
  '41931685': { title: 'Beyond Efficacy: 0.6% Selenium Disulfide Shampoo Matches 2% Ketoconazole for Seborrheic Dermatitis with Superior Cosmesis', year: 2026, kind: 'rct', n: 87, journal: 'J Drugs Dermatol', doi: '10.36849/jdd.9476' },
  '42868105': { title: 'Effect of a Ceramide NP-Containing Moisturizer on Skin Barrier Function in Adults with Atopic Dermatitis: A Randomized, Double-Blind, Placebo-Controlled Study', year: 2026, kind: 'rct', n: 60, journal: 'Skin Pharmacol Physiol', doi: '10.1159/spp/aetag011' },
  '42876425': { title: 'Effectiveness and Safety of a Moisturizer Containing Centella Asiatica Extract, Ceramide NP, and Panthenol for Erythema and Skin Barrier in Erythematotelangiectatic Rosacea: A Randomized Controlled Trial Study', year: 2026, kind: 'rct', n: 75, journal: 'Skin Res Technol', doi: '10.1111/srt.70396' },
  '43047307': { title: 'Prospective, Double-Blinded, Randomized Study of Topical Almond Oil and Tretinoin on the Appearance of Facial Wrinkles', year: 2026, kind: 'rct', n: 79, journal: 'J Cosmet Dermatol', doi: '10.1111/jocd.71279' },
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
    ],
  },
  {
    ing: 'ing_green_tea', benefit: 'aging',
    refs: [
      { pmid: '16029678', effect: 'no', found: 'Kem 10% kèm viên uống ở 40 phụ nữ: không khác biệt lâm sàng so với giả dược.' },
      { pmid: '21087067', effect: 'no', found: 'Tổng quan các chiết xuất thực vật: trà xanh không giảm nếp nhăn rõ rệt.' },
    ],
  },
  {
    ing: 'ing_soybean_extract', benefit: 'aging',
    refs: [
      { pmid: '21087067', effect: 'mixed', found: 'Tổng quan các chiết xuất thực vật: có dấu hiệu tốt nhưng bằng chứng còn yếu.' },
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
    ],
  },
  {
    ing: 'ing_salicylic_acid', benefit: 'acne',
    refs: [
      { pmid: '33034949', effect: 'mixed', found: 'Tổng quan Cochrane: ít hoặc không khác tretinoin, độ chắc của bằng chứng thấp.' },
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
    ],
  },
  {
    ing: 'ing_tea_tree_oil', benefit: 'acne', dose: '5%',
    note: 'Nồng độ thử cao hơn mức khuyến nghị trên trang này; tinh dầu dễ gây dị ứng.',
    refs: [
      { pmid: '17314442', effect: 'yes', found: 'Gel 5% ở 60 người: giảm số nốt mụn gấp 3,55 lần so với giả dược.' },
      { pmid: '30588129', effect: 'yes', combo: true, found: 'Kem có keo ong 20%, tinh dầu tràm trà 3% và lô hội 10%: số nốt mụn giảm hơn giả dược.' },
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
    ],
  },
  {
    ing: 'ing_glycerin', benefit: 'hydration', dose: '20%',
    refs: [
      { pmid: '12013198', effect: 'yes', found: 'Kem 20% ở 197 người da khô: tương đương kem urea 4%, ít châm chích hơn.' },
      { pmid: '18025807', effect: 'yes', found: 'Kem có glycerin tăng độ ẩm da hơn giả dược.' },
      { pmid: '31532576', effect: 'yes', found: 'Thử chéo ở 51 người: glycerin tăng độ ẩm lớp sừng.' },
    ],
  },
  {
    ing: 'ing_urea', benefit: 'hydration',
    note: 'Nồng độ cao như 40% dùng cho da chân dày sừng, không dùng cho mặt.',
    refs: [
      { pmid: '40109645', effect: 'yes', found: 'Tổng quan 31 nghiên cứu: giảm khô da và mất nước qua da.' },
      { pmid: '11978141', effect: 'yes', found: 'Kem 40% ở 25 người: da khô ở chân cải thiện nhanh hơn ammonium lactate 12%.' },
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
    ],
  },
  {
    ing: 'ing_ceramide_np', benefit: 'barrier',
    note: 'Lợi ích rõ hơn khi phối trong nền kem giàu lipid. Các nghiên cứu trái chiều.',
    refs: [
      { pmid: '42868105', effect: 'no', found: 'Ở 60 người có cơ địa chàm đang điều trị: hàng rào da không khác biệt rõ so với giả dược.' },
      { pmid: '33984185', effect: 'yes', combo: true, found: 'Bộ kem và sữa rửa giàu ceramide: giảm mất nước qua da và tăng độ ẩm hơn giả dược.' },
      { pmid: '34214362', effect: 'yes', found: 'Dùng 4 tuần ở 30 thợ nhuộm: mất nước qua mu bàn tay giảm.' },
    ],
  },
  {
    ing: 'ing_panthenol', benefit: 'barrier', dose: '1–5%',
    refs: [
      { pmid: '10965426', effect: 'yes', found: 'Mất nước qua da giảm hơn nền kem.' },
      { pmid: '19753737', effect: 'yes', found: 'Hàng rào da hồi phục nhanh hơn sau khi bị kích ứng do xà phòng.' },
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
    ],
  },
  {
    ing: 'ing_colloidal_oatmeal', benefit: 'barrier', dose: '1%',
    refs: [
      { pmid: '32484623', effect: 'yes', found: 'Kem 1% dùng 14 ngày ở 61 người có cơ địa chàm: hàng rào da và pH cải thiện.' },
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
    ],
  },
  {
    ing: 'ing_colloidal_oatmeal', benefit: 'soothing', dose: '1%',
    refs: [
      { pmid: '32484623', effect: 'yes', found: 'Kem 1% ở 61 người có cơ địa chàm: điểm mức độ chàm giảm 51%.' },
      { pmid: '41037526', effect: 'yes', found: 'Kem 1% ở 31 người: triệu chứng giảm, không có nhóm đối chứng.' },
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
    ],
  },
  {
    ing: 'ing_ceramide_np', benefit: 'soothing',
    refs: [
      { pmid: '42876425', effect: 'yes', combo: true, found: 'Kem phối rau má và panthenol ở 75 người da rosacea: vùng đỏ giảm hơn nhóm đối chứng sau 28 ngày.' },
      { pmid: '40682399', effect: 'yes', combo: true, found: 'Kem phối rau má và panthenol ở 88 phụ nữ da nhạy cảm: bớt đỏ và ngứa, không có nhóm đối chứng.' },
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
]
