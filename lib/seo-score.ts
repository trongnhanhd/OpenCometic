/**
 * Chấm nhanh một bài viết theo những gì công cụ tìm kiếm và người đọc cần.
 *
 * Không có mẹo đánh lừa máy tìm kiếm ở đây: tất cả đều là những việc giúp bài dễ hiểu hơn
 * với người đọc (tiêu đề đúng độ dài, mô tả tóm tắt, bài đủ dài, có tiểu mục, có nguồn).
 * Chạy ngay trong trình duyệt khi người dùng gõ, không gửi gì ra ngoài.
 */
export type SeoLevel = 'good' | 'warn' | 'todo'
export type SeoCheck = { id: string; level: SeoLevel; text: string; fix?: string }

const STOP = new Set([
  'và', 'là', 'của', 'có', 'cho', 'khi', 'thì', 'mà', 'với', 'này', 'kia', 'được', 'không', 'những', 'các', 'một', 'người',
  'nhưng', 'nên', 'đã', 'sẽ', 'đang', 'rất', 'cũng', 'như', 'ở', 'trong', 'ra', 'vào', 'lên', 'xuống', 'nếu', 'vì', 'do',
  'mình', 'bạn', 'tôi', 'em', 'anh', 'chị', 'nó', 'họ', 'ai', 'gì', 'sao', 'bao', 'nhiêu', 'hơn', 'nữa', 'lại', 'đi', 'về',
  'theo', 'bằng', 'trên', 'dưới', 'sau', 'trước', 'rồi', 'còn', 'chỉ', 'thêm', 'nhiều', 'ít', 'dùng', 'làm', 'thấy',
])

export const words = (t: string) => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

/** Từ khoá hay gặp trong bài, bỏ từ nối; ghép hai từ liền nhau vì tiếng Việt phần lớn là từ ghép */
export function keywords(body: string, max = 6): string[] {
  const ws = words(body).filter((w) => w.length > 1 && !STOP.has(w))
  const count = new Map<string, number>()
  for (let i = 0; i < ws.length; i++) {
    count.set(ws[i], (count.get(ws[i]) ?? 0) + 1)
    if (i + 1 < ws.length) {
      const pair = `${ws[i]} ${ws[i + 1]}`
      count.set(pair, (count.get(pair) ?? 0) + 1.6)
    }
  }
  return [...count.entries()]
    .filter(([w, n]) => n >= 2 && w.length >= 4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([w]) => w)
}

/** Dòng trông như tiểu mục: ngắn và kết thúc bằng dấu hai chấm, hoặc bắt đầu bằng # */
const headingLines = (body: string) =>
  body.split('\n').filter((l) => {
    const t = l.trim()
    return (t.startsWith('#') && t.length > 2) || (t.length > 3 && t.length <= 80 && t.endsWith(':'))
  }).length

export type SeoInput = { title: string; body: string; description: string; sourceUrl?: string | null; category?: string }

export function seoChecks(inp: SeoInput): { score: number; checks: SeoCheck[]; keys: string[]; wordCount: number } {
  const title = inp.title.trim()
  const body = inp.body.trim()
  const desc = inp.description.trim()
  const keys = keywords(body)
  const wordCount = words(body).length
  const checks: SeoCheck[] = []
  const foldLower = (s: string) => s.toLowerCase()

  checks.push(
    title.length === 0
      ? { id: 'title', level: 'todo', text: 'Chưa có tiêu đề.', fix: 'Viết tiêu đề 40–65 ký tự, nói rõ bài trả lời điều gì.' }
      : title.length < 30
        ? { id: 'title', level: 'warn', text: `Tiêu đề ${title.length} ký tự, hơi ngắn.`, fix: 'Thêm chi tiết như nồng độ, loại da hay kết quả để người tìm biết bài nói gì.' }
        : title.length > 70
          ? { id: 'title', level: 'warn', text: `Tiêu đề ${title.length} ký tự, kết quả tìm kiếm sẽ cắt bớt.`, fix: 'Rút còn khoảng 60 ký tự, giữ ý chính ở đầu.' }
          : { id: 'title', level: 'good', text: `Tiêu đề ${title.length} ký tự, vừa đẹp.` },
  )

  checks.push(
    desc.length === 0
      ? { id: 'desc', level: 'todo', text: 'Chưa có mô tả tìm kiếm.', fix: 'Viết 1–2 câu (120–160 ký tự) tóm tắt bài; đây là đoạn hiện dưới tiêu đề trên Google.' }
      : desc.length < 90
        ? { id: 'desc', level: 'warn', text: `Mô tả ${desc.length} ký tự, hơi ngắn.`, fix: 'Thêm một ý nữa cho đủ khoảng 150 ký tự.' }
        : desc.length > 170
          ? { id: 'desc', level: 'warn', text: `Mô tả ${desc.length} ký tự, sẽ bị cắt.`, fix: 'Rút còn khoảng 160 ký tự.' }
          : { id: 'desc', level: 'good', text: `Mô tả ${desc.length} ký tự, vừa đẹp.` },
  )

  const main = keys[0]
  if (main) {
    const inTitle = foldLower(title).includes(main)
    checks.push(
      inTitle
        ? { id: 'kw', level: 'good', text: `Từ khoá chính “${main}” có trong tiêu đề.` }
        : { id: 'kw', level: 'warn', text: `Bài nhắc nhiều tới “${main}” nhưng tiêu đề không có từ này.`, fix: 'Đưa từ khoá chính vào tiêu đề để người tìm đúng chủ đề gặp được bài.' },
    )
  }

  checks.push(
    wordCount < 80
      ? { id: 'len', level: 'todo', text: `Bài mới ${wordCount} từ.`, fix: 'Bài từ 150 từ trở lên thường đủ ý và dễ được đọc hết.' }
      : wordCount < 150
        ? { id: 'len', level: 'warn', text: `Bài ${wordCount} từ, còn mỏng.`, fix: 'Thêm bối cảnh, con số cụ thể hoặc kết quả bạn quan sát được.' }
        : { id: 'len', level: 'good', text: `Bài ${wordCount} từ.` },
  )

  const heads = headingLines(body)
  checks.push(
    heads >= 2
      ? { id: 'heads', level: 'good', text: `Có ${heads} tiểu mục, bài dễ lướt.` }
      : { id: 'heads', level: 'warn', text: 'Bài chưa chia tiểu mục.', fix: 'Tách các phần bằng dòng ngắn kết thúc bằng dấu hai chấm, ví dụ “Kết quả sau 4 tuần:”.' },
  )

  if (inp.sourceUrl) checks.push({ id: 'src', level: 'good', text: 'Có liên kết nguồn.' })
  else checks.push({ id: 'src', level: 'warn', text: 'Chưa có liên kết nguồn.', fix: 'Dẫn nghiên cứu, trang nhà sản xuất hay văn bản luật để bài đáng tin hơn.' })

  const score = Math.round((checks.filter((c) => c.level === 'good').length / checks.length) * 100)
  return { score, checks, keys, wordCount }
}

/** Mô tả tìm kiếm gợi ý khi người dùng để trống: hai câu đầu của bài */
export function suggestDescription(body: string): string {
  const one = body.replace(/\s+/g, ' ').trim()
  if (one.length <= 160) return one
  const cut = one.slice(0, 160)
  const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '))
  return (dot > 80 ? cut.slice(0, dot + 1) : cut.replace(/\s+\S*$/, '')).trim()
}
