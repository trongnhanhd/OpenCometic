/** Gọi tên một phần tử trên trang bằng chữ người đọc hiểu, không lấy theo dữ liệu người dùng đã nhập. */
import { headingName, isPrivate, plainWords } from './ux-events.ts'

const CLICKABLE = 'button, a[href], summary, [role="button"], [role="tab"], [role="option"], [role="menuitem"]'
export const clickable = (el: Element) => el.closest<HTMLElement>(CLICKABLE)
/** Thứ trông như bấm được: ảnh, nhãn nhỏ, tiêu đề, đầu cột, hoặc con trỏ chuột đổi thành bàn tay */
export function looksClickable(el: Element): HTMLElement | null {
  const x = el.closest<HTMLElement>('main img, main figure, main .chip, main .badge, main th, main h2, main h3, main .icon')
  if (x) return x
  return el instanceof HTMLElement && el.closest('main') && getComputedStyle(el).cursor === 'pointer' ? el : null
}

/** Chữ của phần tử, bỏ phần chỉ dành cho trình đọc màn hình và phần đang ẩn */
const textOf = (el: HTMLElement) => el.getAttribute('aria-label') || el.innerText || el.textContent || ''
const KIND: [string, string][] = [['th', 'Đầu cột'], ['h2, h3', 'Tiêu đề'], ['.chip, .badge', 'Nhãn'], ['img, figure', 'Ảnh'], ['.icon', 'Biểu tượng']]

/** Tên mục gần nhất phía trên phần tử */
export function sectionOf(el: Element, page: string): string {
  const h = [...document.querySelectorAll<HTMLElement>('main h2')].filter((x) => x.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1)
  return h ? headingName(h.innerText, page) : ''
}

export function labelOf(el: HTMLElement, page: string): string {
  if (el.matches(CLICKABLE)) {
    // Nút tài khoản trên đầu trang mang tên hiển thị của người dùng
    if (el.closest('.nav-account > summary')) return 'Nút tài khoản'
    const link = el.matches('a[href]')
    // Thẻ công thức, thẻ nguyên liệu là liên kết chứa nhiều dòng: chỉ cần biết là thẻ
    if (link && el.childElementCount > 2) return 'Thẻ liên kết'
    return `${link ? 'Liên kết' : 'Nút'} “${plainWords(textOf(el)) || 'không có chữ'}”`
  }
  const kind = KIND.find(([sel]) => el.matches(sel))?.[1] ?? 'Phần tử'
  const text = isPrivate(page) || kind === 'Ảnh' || kind === 'Biểu tượng' ? '' : plainWords(textOf(el))
  const at = sectionOf(el, page)
  return `${kind}${text ? ` “${text}”` : ''}${at && !at.startsWith(text || '-') ? ` ở mục ${at}` : ''}`
}

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
export const isField = (el: EventTarget | null): el is Field => el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement

/** Tên ô nhập: chữ của nhãn, không bao giờ đọc nội dung ô */
export function fieldLabel(el: Field): string {
  const box = el.labels?.[0]
  let text = el.getAttribute('aria-label') ?? ''
  if (!text && box) {
    // Nhãn bọc cả ô chọn: bỏ chữ nằm trong ô
    const copy = box.cloneNode(true) as HTMLElement
    copy.querySelectorAll('input, select, textarea, option, .muted, .small.muted').forEach((x) => x.remove())
    text = copy.textContent ?? ''
  }
  return plainWords(text) || plainWords(el.getAttribute('placeholder') ?? '') || (/^[a-z_-]{2,30}$/.test(el.name) ? el.name : '') || 'ô không tên'
}

/** Tên biểu mẫu theo chữ trên nút gửi */
export function formLabel(form: HTMLFormElement): string {
  const b = form.querySelector<HTMLElement>('button[type="submit"], button:not([type])')
  return plainWords(form.getAttribute('aria-label') ?? '') || plainWords(b?.getAttribute('aria-label') || b?.textContent || '') || 'Biểu mẫu'
}
