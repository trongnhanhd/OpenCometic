/**
 * Soát bài đăng, lời thoại quảng cáo mỹ phẩm: tìm mọi câu dễ bị hiểu là thuốc hoặc cần bằng chứng, chỉ đúng chỗ trong bài.
 * Dùng bộ quy tắc claim_rules như phần in nhãn (lib/claims.ts), nhưng không cần bảng thành phần nên chỉ lấy hai loại drug và needs_evidence.
 * Chạy ngay trên máy người dùng, bài không gửi đi đâu. File này không import gì lúc chạy để kiểm thử thẳng bằng Node.
 */
import type { ClaimRule } from './claims.ts'

export const AD_PATH = '/giai-ma-nhan/loi-quang-cao'
export const MAX_AD = 5000
export type AdRule = Pick<ClaimRule, 'id' | 'kind' | 'pattern' | 'severity' | 'message_vi' | 'fix_vi'>
export type AdHit = { id: string; level: 'error' | 'warn'; phrase: string; start: number; end: number }
export type AdNote = { id: string; level: 'error' | 'warn'; phrases: string[]; text: string; fix: string | null }
export type AdReport = { text: string; hits: AdHit[]; notes: AdNote[]; /** bài đã nói đây là quảng cáo */ disclosed: boolean }

/** Quy tắc riêng cho bài quảng cáo, không có ở phần in nhãn */
const OWN: AdRule[] = [
  {
    id: 'ad_doctor', kind: 'needs_evidence', severity: 'warn', pattern: '(bác (sĩ|sỹ)|dược (sĩ|sỹ)|bệnh viện|phòng khám|viện da liễu|nhân viên y tế)',
    message_vi: 'Quảng cáo mỹ phẩm không được dùng hình ảnh, trang phục, tên, thư từ hay bài viết của cơ sở y tế, bác sĩ, dược sĩ, nhân viên y tế.',
    fix_vi: 'Bỏ phần này. Câu khuyên người xem đi khám thì giữ được.',
  },
  {
    id: 'ad_promise', kind: 'needs_evidence', severity: 'warn', pattern: '(cam kết|đảm bảo|bảo đảm) (hiệu quả|có hiệu quả|khỏi|hết|sạch|trắng|sáng|đẹp|100 ?%|sau)',
    message_vi: 'Da mỗi người đáp ứng khác nhau, nên lời cam kết kết quả cần bằng chứng đi kèm.',
    fix_vi: 'Kể đúng trải nghiệm của bạn: dùng bao lâu, dùng thế nào, da bạn thuộc loại gì.',
  },
]
/** Lời nhắc viết cho bài đăng. Lời gốc trong bộ quy tắc viết cho người tự pha in nhãn, đọc ở đây sẽ sai ý. */
const FOR_AD: Record<string, Partial<Pick<AdRule, 'severity' | 'message_vi' | 'fix_vi'>>> = {
  sunscreen: {
    severity: 'warn', message_vi: 'Chỉ số SPF, PA và lời chống nắng phải đúng với số ghi trên vỏ và trong phiếu công bố của sản phẩm.',
    fix_vi: 'Chép đúng số trên vỏ. Sản phẩm không ghi chỉ số thì không nói là chống nắng.',
  },
  absolute: { message_vi: 'Không sản phẩm nào hợp với mọi người, và lời khẳng định tuyệt đối cần thử nghiệm đi kèm.', fix_vi: 'Nói rõ da của bạn thuộc loại gì, và khuyên người xem thử ở vùng da nhỏ trước.' },
  natural: { message_vi: 'Lời “thiên nhiên, hữu cơ, thuần chay” cần chứng nhận hoặc tỷ lệ cụ thể.', fix_vi: 'Hỏi nhãn hàng số chứng nhận hoặc tỷ lệ, rồi ghi rõ. Chưa có thì bỏ.' },
  no_chemical: { fix_vi: 'Nói cụ thể thứ không có, ví dụ “không hương liệu”, sau khi đã xem bảng thành phần.' },
  superlative: { message_vi: 'Lời so sánh, cam kết thời gian hoặc viện dẫn chuyên gia, thử nghiệm phải có tài liệu chứng minh.', fix_vi: 'Xin nhãn hàng tài liệu và ghi nguồn, hoặc bỏ đi.' },
}
/** Câu phủ định đứng ngay trước thì không phải lời quảng cáo: “không phải là thuốc, không thay thế thuốc chữa bệnh” */
const DENY = /(không phải|không thay thế|không thay được|không dùng để|không nhằm|không có (tác|công) dụng|không giúp|không thể|đừng tin|đừng nghĩ)[^.,;:!?\n]{0,30}$/iu
/** Cụm từ quen tai không phải lời quảng cáo về thành phần, theo từng quy tắc */
const SKIP: Record<string, RegExp> = {
  natural: /(trông|vẻ|nét|màu|nền|lớp|nhìn|makeup|trang điểm|sáng|bóng|cách|khá|rất|đẹp|khô) $/iu,
  ad_doctor: /(hỏi|gặp|khám|đi|tới|đến|tham khảo|ý kiến|tư vấn|kiến của|chỉ định của)( (ý kiến|của|các|một))? $/iu,
}
/** Câu báo cho người xem biết đây là quảng cáo */
const DISCLOSE = /(quảng cáo|tài trợ|được trả (phí|tiền)|hợp tác (trả phí|có trả phí|cùng|với)|được (nhãn hàng |hãng |thương hiệu )?(tặng|gửi tặng)|#\s?(ad|ads|sponsored|quangcao|taitro)(?![\p{L}\p{N}]))/iu

const compile = (p: string) => { try { return new RegExp(p, 'giu') } catch { return null } }

/** Mọi chỗ cần xem lại trong bài, theo thứ tự xuất hiện; chỗ trùng nhau chỉ giữ lỗi nặng hơn, rồi cụm dài hơn */
export function checkAd(input: string, rules: AdRule[]): AdReport {
  const text = input.normalize('NFC').slice(0, MAX_AD)
  const used = [...rules.filter((r) => r.kind === 'drug' || r.kind === 'needs_evidence').map((r) => ({ ...r, ...FOR_AD[r.id] })), ...OWN]
  const found: AdHit[] = []
  for (const r of used) {
    const re = r.pattern ? compile(r.pattern) : null
    if (!re) continue
    for (const m of text.matchAll(re)) {
      if (!m[0]) continue
      const before = text.slice(Math.max(0, m.index - 60), m.index)
      if (DENY.test(before) || SKIP[r.id]?.test(before)) continue
      found.push({ id: r.id, level: r.severity, phrase: m[0], start: m.index, end: m.index + m[0].length })
    }
  }
  const weight = (h: AdHit) => (h.level === 'error' ? 1000 : 0) + h.end - h.start
  const hits: AdHit[] = []
  for (const h of found.sort((a, b) => weight(b) - weight(a) || a.start - b.start)) if (!hits.some((x) => x.start < h.end && h.start < x.end)) hits.push(h)
  hits.sort((a, b) => a.start - b.start)
  const notes = used.flatMap((r): AdNote[] => {
    const mine = hits.filter((h) => h.id === r.id)
    return mine.length ? [{ id: r.id, level: r.severity, phrases: [...new Set(mine.map((h) => h.phrase.toLowerCase()))], text: r.message_vi, fix: r.fix_vi }] : []
  }).sort((a, b) => Number(b.level === 'error') - Number(a.level === 'error'))
  return { text, hits, notes, disclosed: DISCLOSE.test(text) }
}

/** Cắt bài thành các đoạn thường và đoạn cần đánh dấu */
export function adPieces({ text, hits }: Pick<AdReport, 'text' | 'hits'>): { text: string; hit: AdHit | null }[] {
  const out: { text: string; hit: AdHit | null }[] = []
  let at = 0
  for (const h of hits) {
    if (h.start > at) out.push({ text: text.slice(at, h.start), hit: null })
    out.push({ text: text.slice(h.start, h.end), hit: h })
    at = h.end
  }
  if (at < text.length) out.push({ text: text.slice(at), hit: null })
  return out
}

/** Một dòng kết quả, khách chưa đăng nhập cũng thấy */
export function adSummary({ hits }: Pick<AdReport, 'hits'>): string {
  const bad = hits.filter((h) => h.level === 'error').length
  const look = hits.length - bad
  if (!hits.length) return 'Không thấy câu nào viết như thuốc hoặc cần bằng chứng.'
  return `Thấy ${[bad && `${bad} chỗ cần sửa`, look && `${look} chỗ nên xem lại`].filter(Boolean).join(' và ')}.`
}

export const AD_SAMPLE = `Serum này trị mụn cực nhanh nha cả nhà, sau 7 ngày là hết sạch thâm luôn!
Thành phần 100% thiên nhiên nên an toàn cho mọi loại da, không kích ứng.
Mình dùng buổi tối, thoa hai giọt sau toner, thấy da ẩm và mịn hơn.`

/** Bốn việc luật yêu cầu người có ảnh hưởng, và những gì bài quảng cáo mỹ phẩm phải có. Số liệu kiểm tra ở scripts/check-ad.mts. */
export const AD_DUTIES = [
  'Xác minh người thuê quảng cáo có đáng tin không, và xem giấy tờ của sản phẩm.',
  'Chưa dùng hoặc chưa hiểu rõ sản phẩm thì không giới thiệu.',
  'Báo cho người xem biết đây là quảng cáo, ngay trước và trong lúc giới thiệu.',
  'Nói sai công dụng thì người giới thiệu cũng chịu trách nhiệm.',
] as const
export const AD_MUST = [
  'Tên sản phẩm, công dụng đúng như đã công bố, tên và địa chỉ của đơn vị công bố, cùng các cảnh báo bắt buộc.',
  'Không để người xem hiểu nhầm mỹ phẩm là thuốc.',
  'Không dùng hình ảnh, trang phục, tên hay bài viết của bác sĩ, dược sĩ, cơ sở y tế.',
] as const
export const AD_SOURCES = [
  { label: 'Tạp chí Luật sư Việt Nam: người có ảnh hưởng không được quảng cáo khi chưa hiểu rõ sản phẩm, Luật Quảng cáo sửa đổi, hiệu lực 1/1/2026', url: 'https://lsvn.vn/tu-2026-nguoi-co-anh-huong-khong-duoc-quang-cao-khi-chua-hieu-ro-san-pham-a159875.html' },
  { label: 'Nghị định 342/2025/NĐ-CP, Điều 4: nội dung quảng cáo mỹ phẩm, hiệu lực 15/2/2026', url: 'https://hethongphapluat.com/nghi-dinh-342-2025-nd-cp-huong-dan-luat-quang-cao/dieu-4' },
] as const
