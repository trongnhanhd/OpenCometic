/**
 * Tự tìm liên kết nguồn cho bài đăng ở Cộng đồng. Chỉ lấy từ những địa chỉ trang đã dùng và đối chiếu: văn bản luật, nghiên cứu ở
 * trang nguyên liệu, nguồn của bài blog và khoá học, trang của OpenCosmetic. Không đoán địa chỉ: không khớp thì trả về rỗng.
 * Chỉ chạy ở máy chủ vì kéo theo mọi bài viết. Kiểm thử: scripts/check-post-sources.mts
 */
import { POSTS, postHref } from './blog/index.ts'
import { COURSE_PATH, LESSONS, lessonHref } from './course/index.ts'
import { ARTICLE_SOURCES, ingredientArticle } from './ingredient-articles.ts'
import { foldVi } from './search.ts'

export type SourceHit = { url: string; title: string; /** khớp rõ với tiêu đề: được tự điền */ sure: boolean }
export type SourceQuery = { category: string; title: string; body: string; ingredientId?: string | null }
export type NamedIngredient = { id: string; name_vi: string; name_en: string | null; inci_name: string }

/** Điểm từ mức này trở lên thì tự điền, thấp hơn chỉ gợi ý */
const SURE = 7
/** Dưới mức này thì bỏ hẳn */
const WEAK = 3
const MAX_HITS = 4

// ---------------------------------------------------------------------------
// Văn bản, tin tức và trang tìm theo từ khoá
// ---------------------------------------------------------------------------
/** Mẫu chữ và độ sát: 3 gọi đúng tên, 2 đúng chủ đề, 1 chỉ cùng lĩnh vực. Chữ đã bỏ dấu; "mỹ" và "Mỹ" trùng nhau nên không dùng riêng chữ "my". */
type Rule = [title: string, url: string, ...keys: [RegExp, number][]]

const EU = String.raw`\b(eu|chau au|uy ban chau au)\b`
const LAW: Rule[] = [
  ['Thông tư 06/2011/TT-BYT về quản lý mỹ phẩm', 'https://thuvienphapluat.vn/van-ban/Thuong-mai/Thong-tu-06-2011-TT-BYT-quan-ly-my-pham-118432.aspx',
    [/thong tu (so )?0?6\b|0?6\/2011/, 3], [/(phieu |so )?cong bo (san pham )?my pham|quan ly my pham|quy dinh (ve )?my pham( o)? (viet nam|vn)/, 2], [/\b(luat|quy dinh|thong tu)\b/, 1]],
  ['Nội dung bắt buộc phải ghi trên nhãn mỹ phẩm, Điều 18 Thông tư 06/2011', 'https://luathoanganh.vn/y-te-duoc/noi-dung-bat-buoc-phai-ghi-tren-nhan-lha11234.html',
    [/(ghi|noi dung|bat buoc|quy dinh).{0,25}\bnhan\b(?! duoc)/, 3]],
  ['Nghị định 93/2016/NĐ-CP về điều kiện sản xuất mỹ phẩm', 'https://luatvietnam.vn/y-te/nghi-dinh-93-2016-nd-cp-chinh-phu-106876-d1.html',
    [/nghi dinh (so )?93|93\/2016/, 3], [/dieu kien san xuat|giay (chung nhan|phep).{0,20}san xuat/, 2]],
  ['Công văn 1456/QLD-MP năm 2025 về mỹ phẩm tự chế', 'https://thuvienphapluat.vn/cong-van/The-thao-Y-te/Cong-van-1456-QLD-MP-2025-tang-cuong-quan-ly-my-pham-tu-che-659358.aspx',
    [/cong van (so )?1456|1456\/qld/, 3], [/my pham (tu che|handmade)|(ban|kinh doanh).{0,25}(handmade|tu lam|tu pha|tu che)/, 2]],
  ['Lộ trình đề xuất trong dự thảo nghị định quản lý mỹ phẩm, 29/5/2026', 'https://thuvienphapluat.vn/hoi-dap-phap-luat/bo-y-te-de-xuat-lo-trinh-thuc-hien-quan-ly-my-pham-moi-nhat-ra-sao-138092415.html',
    [/du thao.{0,30}(nghi dinh|my pham)|lo trinh.{0,30}my pham/, 3]],
  ['Công văn 647/QLD-MP của Cục Quản lý Dược, 25/2/2026', 'https://dav.gov.vn/upload_images/files/647_QLD_MP_signed.pdf',
    [/cong van (so )?647|647\/qld/, 3], [/chat (bi )?cam|cam (dung|su dung).{0,30}my pham/, 2], [/cuc quan ly duoc/, 1]],
  ['Thanh Niên: thêm 4 chất cấm dùng trong mỹ phẩm', 'https://thanhnien.vn/them-4-chat-cam-dung-trong-my-pham-185260606144655269.htm',
    [/(them|4|bon|moi).{0,12}chat (bi )?cam/, 3], [/chat (bi )?cam/, 1]],
  ['Cập nhật chất dùng trong mỹ phẩm sau kỳ họp ACC 43, ACSB 43', 'https://viraf.vn/cap-nhat-quy-dinh-ve-cac-chat-su-dung-trong-my-pham-sau-ky-hop-acc43-acsb43',
    [/acc ?43|acsb ?43/, 3], [/chat (bi )?(cam|gioi han)/, 1]],
  ['Cập nhật chất dùng trong mỹ phẩm sau kỳ họp ACC 42, ACSB 42', 'https://viraf.vn/cap-nhat-quy-dinh-ve-cac-chat-su-dung-trong-my-pham-sau-ky-hop-acc-42-acsb-42', [/acc ?42|acsb ?42/, 3]],
  ['CIRS: thay đổi các phụ lục của Hiệp định mỹ phẩm ASEAN, 7/2026', 'https://www.cirs-group.com/en/cosmetics/asean-cosmetic-directive-updated-involving-annexes-ii-iii-iv-and-vi',
    [/asean.{0,40}(cap nhat|thay doi|sua doi|moi)|(cap nhat|thay doi|sua doi).{0,40}asean/, 2], [/\basean\b/, 1]],
  ['ASEAN: Phụ lục III, chất bị giới hạn, bản 22/6/2026', 'https://asean.org/wp-content/uploads/2026/07/Annex-III_Release_22nd-June-2026-clean.pdf',
    [/(phu luc|annex) (iii|3)\b/, 3], [/asean.{0,40}(gioi han|han che)|(gioi han|han che).{0,40}asean/, 2], [/\basean\b/, 1]],
  ['ASEAN: Phụ lục VI, chất bảo quản được phép, bản 22/6/2026', 'https://asean.org/wp-content/uploads/2026/07/Annex-VI_Release_22nd-June-2026-clean.pdf',
    [/(phu luc|annex) (vi|6)\b/, 3], [/(asean|quy dinh|cho phep).{0,40}chat bao quan|chat bao quan.{0,40}(asean|quy dinh|cho phep)/, 2]],
  ['ASEAN: Phụ lục VII, chất chống nắng được phép, 12/12/2025', 'https://asean.org/wp-content/uploads/2026/04/Annex-VII_Release_12th-December-2025-clean.pdf',
    [/(phu luc|annex) (vii|7)\b/, 3], [/(asean|quy dinh|cho phep).{0,40}(chong nang|tia uv|mang loc)|(chong nang|tia uv|mang loc).{0,40}(asean|quy dinh|cho phep)/, 2]],
  ['Quy định (EU) 2023/1545: ghi nhãn chất gây dị ứng trong hương liệu', 'https://eur-lex.europa.eu/eli/reg/2023/1545/oj',
    [/2023\/1545/, 3], [/di ung.{0,40}(huong lieu|tinh dau|ghi nhan)|(huong lieu|tinh dau).{0,40}di ung/, 2]],
  ['Quy định (EU) 2024/996: vitamin A, arbutin và một số chất khác', 'https://eur-lex.europa.eu/eli/reg/2024/996/oj',
    [/2024\/996/, 3], [new RegExp(`${EU}.{0,60}(retinol|retinyl|vitamin a\\b|arbutin)|(retinol|retinyl|vitamin a\\b|arbutin).{0,60}${EU}`), 3], [/gioi han.{0,20}(retinol|arbutin)|(retinol|arbutin).{0,20}gioi han/, 2]],
  ['Quy định (EC) 1223/2009 về mỹ phẩm của EU', 'https://eur-lex.europa.eu/eli/reg/2009/1223/oj',
    [/1223\/2009/, 3], [new RegExp(`${EU}.{0,40}(quy dinh|luat|my pham|cam|gioi han)|(quy dinh|luat|my pham).{0,40}${EU}`), 2]],
  ['Uỷ ban châu Âu: hỏi đáp về TPO trong sản phẩm móng', 'https://single-market-economy.ec.europa.eu/sectors/cosmetics/tpo-nail-products-questions-answers_en', [/\btpo\b/, 3], [/(son gel|gel).{0,12}mong/, 2]],
  ['FDA: luật hiện đại hoá quản lý mỹ phẩm Hoa Kỳ, MoCRA 2022', 'https://www.fda.gov/cosmetics/cosmetics-laws-regulations/modernization-cosmetics-regulation-act-2022-mocra',
    [/\bmocra\b/, 3], [/(hoa ky|\bfda\b|nuoc my\b(?! pham)).{0,40}(luat|quy dinh|my pham)|(luat|quy dinh).{0,40}(hoa ky|\bfda\b|nuoc my\b(?! pham))/, 2]],
  ['FDA: đăng ký cơ sở và liệt kê sản phẩm mỹ phẩm', 'https://www.fda.gov/cosmetics/registration-listing-cosmetic-product-facilities-and-products', [/(hoa ky|\bfda\b).{0,40}(dang ky|liet ke)|(dang ky|xuat khau).{0,40}(hoa ky|\bfda\b)/, 3]],
  ['CIRS: FDA cho phép bemotrizinol trong kem chống nắng', 'https://www.cirs-group.com/en/cosmetics/us-fda-approves-bemotrizinol-as-new-sunscreen-active-ingredient', [/bemotrizinol|tinosorb s\b/, 3]],
  ['NMPA: quy chuẩn kỹ thuật an toàn mỹ phẩm Trung Quốc', 'https://www.nmpa.gov.cn/directory/web/nmpa/images/MjAxNcTqtdoyNji6xbmruOa4vbz+LnBkZg==.pdf', [/\bnmpa\b/, 3], [/trung quoc.{0,40}(quy dinh|luat|gioi han|cam)|(quy dinh|luat).{0,40}trung quoc/, 2]],
  ['Hàn Quốc: quy định chất dùng trong mỹ phẩm', 'https://www.easylaw.go.kr/CSA/template/hwp/csm/1301/3-1-1-17/parsed/content.view.html', [/\bmfds\b/, 3], [/han quoc.{0,40}(quy dinh|luat|gioi han|cam)|(quy dinh|luat).{0,40}han quoc/, 2]],
  ['Khoản 12 Điều 40 Nghị định 96/2023 về dịch vụ thẩm mỹ, Sức khoẻ và Đời sống', 'https://suckhoedoisong.vn/tang-cuong-kiem-tra-de-ngan-chan-viec-thuc-hien-ky-thuat-can-thiep-tham-my-o-co-so-khong-duoc-cap-phep-169240808165902926.htm',
    [/nghi dinh (so )?96|96\/2023/, 3], [/\bspa\b.{0,40}(cap phep|giay phep|duoc lam|quy dinh)|dich vu tham my/, 2]],
  ['Tuổi Trẻ: chưa cấp phép làm đẹp bằng tế bào gốc từ người, 8/2026', 'https://tuoitre.vn/bo-y-te-chua-cap-phep-cho-san-pham-lam-dep-tu-te-bao-goc-nguoi-100260807090859011.htm', [/te bao goc/, 3]],
]

/** Trang của OpenCosmetic, cho bài nói về cách dùng trang và thao tác tự pha */
const PAGES: Rule[] = [
  ['Bắt đầu từ đây: hướng dẫn dùng OpenCosmetic', '/guide', [/(cach (su )?dung|huong dan|lam quen).{0,24}\b(trang|web|website|opencosmetic|opencometic)\b/, 3], [/\bopencos?metic\b/, 1]],
  ['Phân tích nhãn: dán bảng thành phần, xem tự pha được không', '/giai-ma-nhan', [/(phan tich|giai ma|doc|tra) (bang )?(thanh phan|nhan)\b/, 3], [/cop+y.{0,24}(cong thuc|my pham|san pham)|sao chep.{0,12}cong thuc|\bdupe\b|ban tuong tu/, 2]],
  ['Phòng pha chế: thử tỷ lệ và xem cảnh báo', '/lab', [/phong pha che/, 3], [/(tinh|chinh|sua) (ty le|cong thuc)/, 2]],
  ['Quy định pháp lý 6 khu vực', '/legal', [/(so sanh|tra).{0,12}quy dinh/, 2]],
  ['Dụng cụ và thao tác', '/equipment', [/\bdung cu\b.{0,20}\b(pha|lam|can)\b|\b(mua|can|chon|bo) dung cu\b/, 3], [/\bdung cu\b/, 1]],
  ['Dạng nền: chọn nền trước khi chọn hoạt chất', '/nen', [/(dang|chon) nen\b/, 2]],
  ['Dầu nền: độ bền và cảm giác của từng dầu', '/dau-nen', [/dau nen/, 2]],
  ['Chất làm đặc: gel nào chịu muối, gel nào cần pH nào', '/lam-dac', [/(chat )?(lam|tao) (dac|gel)/, 2]],
  ['Chất tẩy rửa: độ dịu và cách phối', '/chat-tay-rua', [/chat (tay rua|hoat dong be mat)/, 2]],
  ['Hệ nhũ hoá: vì sao kem tách lớp', '/nhu-hoa', [/nhu hoa|tach (lop|nuoc)/, 2]],
  ['Tinh dầu: mức an toàn và chất phải ghi nhãn', '/tinh-dau', [/tinh dau/, 2]],
  ['Chống oxy hoá: giữ dầu khỏi ôi', '/chong-oxy-hoa', [/(chong )?oxy hoa|dau (bi )?oi/, 2]],
  ['Giữ ẩm: độ dính và pH bền của từng chất', '/giu-am', [/chat (giu|cap|hut) am/, 2]],
  ['Chỉnh pH: acid, kiềm và cặp đệm', '/chinh-ph', [/(chinh|do|dem) (do )?ph\b/, 2]],
  ['Sáp và bơ: độ cứng, điểm chảy', '/sap-va-bo', [/\b(chon|cac loai) sap\b|sap va bo|bo (bi )?ket hat/, 2]],
]

// ---------------------------------------------------------------------------
// Tìm nguyên liệu được nhắc
// ---------------------------------------------------------------------------
const clean = (s: string) => ` ${s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}%+./-]+/gu, ' ').replace(/[./-]+(?= |$)/g, '').trim()} `
const ALIAS: Record<string, string> = {
  bha: 'ing_salicylic_acid', aha: 'ing_glycolic_acid', ha: 'ing_sodium_hyaluronate', b3: 'ing_niacinamide', b5: 'ing_panthenol', 'vitamin b5': 'ing_panthenol',
  'rau má': 'ing_centella', ceramide: 'ing_ceramide_np', arbutin: 'ing_alpha_arbutin',
}
/** Tên viết thường → nguyên liệu */
export type NameIndex = Map<string, { id: string; name: string }>

/** Bảng tên → mã. Tên tiếng Việt giữ dấu và từ hai chữ trở lên, vì "đường", "cồn", "nước" đứng một mình thường không phải là nhắc tới nguyên liệu. */
export function nameIndex(list: NamedIngredient[]): NameIndex {
  const out: NameIndex = new Map()
  const byId = new Map(list.map((i) => [i.id, i.name_vi]))
  const add = (name: string | null | undefined, id: string, vi = false) => {
    const n = clean(name ?? '').trim()
    if (n.length < 5 || (vi && !n.includes(' ')) || /^(water|alcohol|parfum|fragrance|sugar|honey|cream|serum|toner)$/.test(n)) return
    // Hai chất trùng tên gọi: giữ chất có bài viết
    const old = out.get(n)
    if (!old || (!ingredientArticle(old.id) && ingredientArticle(id))) out.set(n, { id, name: byId.get(id)! })
  }
  for (const i of list) {
    add(i.inci_name, i.id)
    add(i.name_en, i.id)
    add(i.name_vi, i.id, true)
    add(i.name_vi.replace(/\(.*?\)/g, ' '), i.id, true)
    for (const m of i.name_vi.matchAll(/\(([^)]+)\)/g)) add(m[1], i.id, true)
  }
  for (const [name, id] of Object.entries(ALIAS)) if (byId.has(id)) out.set(name, { id, name: byId.get(id)! })
  return out
}

/** Mã các nguyên liệu có tên trong đoạn chữ, tên dài thắng tên ngắn nằm trong nó */
function mentioned(text: string, names: NameIndex): string[] {
  const w = clean(text).trim().split(' ')
  const out: string[] = []
  for (let i = 0; i < w.length; i++) {
    for (let n = Math.min(6, w.length - i); n > 0; n--) {
      const hit = names.get(w.slice(i, i + n).join(' '))
      if (!hit) continue
      if (!out.includes(hit.id)) out.push(hit.id)
      i += n - 1
      break
    }
  }
  return out
}

// ---------------------------------------------------------------------------
// Bài blog và khoá học: so tiêu đề
// ---------------------------------------------------------------------------
const STOP = new Set('la gi va co khong cho cua cac nhung mot nao nhu the thi khi tu de duoc bi o trong voi hay ra sao bao nhieu cach lam dung nen can tai nha minh toi ban moi nguoi my pham san pham da viet nam an toan pha thay doi them hon hay het'.split(' '))
const tokens = (s: string) => {
  const w = (foldVi(s).match(/[a-z0-9+]+/g) ?? [])
  return new Set([...w.filter((x) => x.length > 1 && !STOP.has(x)), ...w.slice(1).flatMap((x, i) => (STOP.has(x) && STOP.has(w[i]) ? [] : [`${w[i]} ${x}`]))])
}
type Doc = { url: string; title: string; own: boolean; words: Set<string> }
let corpus: { docs: Doc[]; idf: Map<string, number> } | null = null
function library() {
  if (corpus) return corpus
  const seen = new Set([...LAW, ...PAGES].map((r) => r[1]))
  const docs: Doc[] = []
  const put = (url: string, title: string, own: boolean) => { if (!seen.has(url)) { seen.add(url); docs.push({ url, title, own, words: tokens(title) }) } }
  for (const p of POSTS) put(postHref(p), p.title, true)
  for (const l of LESSONS) put(lessonHref(l.slug), l.title, true)
  put(COURSE_PATH, 'Khoá học miễn phí: đọc nhãn và tự pha mỹ phẩm', true)
  for (const x of [...POSTS, ...LESSONS]) for (const [title, url] of x.links ?? []) put(url, title, false)
  const df = new Map<string, number>()
  for (const d of docs) for (const t of d.words) df.set(t, (df.get(t) ?? 0) + 1)
  corpus = { docs, idf: new Map([...df].map(([t, n]) => [t, Math.log(1 + docs.length / n)])) }
  return corpus
}

// ---------------------------------------------------------------------------
const NEEDS_OUTSIDE = ['law', 'news']
const firstLink = (s: string) => s.match(/https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]]/g)?.find((u) => u.length <= 1000 && URL.canParse(u))

export function findSources(q: SourceQuery, names: NameIndex, site: string): SourceHit[] {
  const outside = NEEDS_OUTSIDE.includes(q.category)
  const best = new Map<string, SourceHit & { score: number }>()
  const put = (path: string, title: string, score: number) => {
    const own = path.startsWith('/')
    if (score <= 0 || (own && outside)) return
    const url = own ? site + path : path
    const key = url.toLowerCase()
    if ((best.get(key)?.score ?? 0) < score) best.set(key, { url, title, sure: score >= SURE, score })
  }

  // Người viết đã dán liên kết trong bài thì đó là nguồn
  const typed = firstLink(q.body)
  if (typed) put(typed, `Liên kết có sẵn trong bài, ${new URL(typed).hostname.replace(/^www\./, '')}`, 100)

  const title = foldVi(q.title), body = foldVi(q.body)
  const byRules = (rules: Rule[], add: number) => {
    for (const [name, url, ...keys] of rules) {
      let score = 0
      for (const [re, weight] of keys) score += re.test(title) ? weight * 4 : re.test(body) ? weight * 1.5 : 0
      if (score) put(url, name, score + add)
    }
  }
  byRules(LAW, q.category === 'law' ? 2 : 0)
  if (!outside) byRules(PAGES, 0)

  // Nghiên cứu của nguyên liệu gắn vào bài, rồi tới chất nhắc ở tiêu đề và nội dung
  const inTitle = mentioned(q.title, names)
  const ids = [...new Set([...(q.ingredientId ? [q.ingredientId] : []), ...inTitle, ...mentioned(q.body, names).slice(0, 2)])].slice(0, 4)
  // Bài kể chuyện mua bán không cần nghiên cứu; nghiên cứu cũng không phải là nguồn của một tin luật hay tin tức
  const shop = /\b(shop|cua hang|nguoi ban|giao hang)\b/.test(title)
  if (!shop) ids.forEach((id, k) => {
    const main = id === q.ingredientId || inTitle.includes(id)
    const known = [...names].filter(([, x]) => x.id === id)
    const studies = (ingredientArticle(id)?.src ?? []).map((s) => ARTICLE_SOURCES[s])
    for (const [name, url] of studies) {
      const about = known.some(([n]) => foldVi(name).includes(foldVi(n)))
      put(url, name, (main ? (about ? 10 : 7) : about ? 5 : 3) - k * 0.5 - (outside ? 4 : 0))
    }
    if (known.length) put(`/ingredients/${id}`, `Trang nguyên liệu: ${known[0][1].name}`, (main ? (studies.length ? 6 : 8.5) : 3) - k * 0.5)
  })

  // Bài viết và nguồn của bài viết có tiêu đề gần giống
  const { docs, idf } = library()
  const want = tokens(q.title)
  const all = [...want].reduce((s, t) => s + (idf.get(t) ?? 1.5), 0)
  if (want.size > 1) for (const d of docs) {
    const hit = [...want].filter((t) => d.words.has(t))
    const cover = hit.reduce((s, t) => s + idf.get(t)!, 0) / all
    if (hit.length > 1 && cover > 0.3) put(d.url, d.title, outside ? Math.min(3 + cover * 9, SURE - 1) : 3 + cover * 9)
  }

  return [...best.values()].filter((x) => x.score >= WEAK).sort((a, b) => b.score - a.score).slice(0, MAX_HITS)
}
