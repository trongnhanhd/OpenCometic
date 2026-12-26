import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { onCloudflare } from './bot-guard'

/** Nền ảnh chia sẻ theo nhóm sản phẩm, trùng với nền thẻ công thức (--cat-* trong app/globals.css) */
const CAT_BG: Record<string, string> = { face_care: '#FDE0EA', skin_care: '#E0F1E3', body_care: '#EAE2F9', hair_care: '#FDEEC4', lip_care: '#FFDFD1' }
export const catBg = (c?: string | null) => CAT_BG[c ?? ''] ?? '#DCEDF7'

/** Màu chữ và nút của ảnh chia sẻ, thẻ phân tích và email: những nơi không đọc được biến CSS của trang */
export const BRAND = { canh: '#FCD7E4', ink: '#2A0F1E', man: '#4B1030', muted: '#6B4F5E', accent: '#B31E66', line: '#E3BFCF' }

/** Cloudflare Workers không có thư mục public trên đĩa: đọc qua kho tệp tĩnh đi kèm bản dựng */
async function plantSprite() {
  if (!onCloudflare) return readFile(join(process.cwd(), 'public/hoa.svg'), 'utf8')
  const { getCloudflareContext } = await import('@opennextjs/cloudflare')
  const res = await getCloudflareContext().env.ASSETS!.fetch('https://assets.local/hoa.svg')
  if (!res.ok) throw new Error(`hoa.svg: ${res.status}`)
  return res.text()
}

/** Hình cây trong public/hoa.svg ở dạng ảnh nhúng, để vẽ vào ảnh chia sẻ. Không đọc được tệp thì trả về rỗng, ảnh vẫn vẽ được phần chữ. */
export async function ogPlants(ids: string[]): Promise<string[]> {
  try {
    const sprite = await plantSprite()
    return ids.flatMap((id) => {
      const from = sprite.indexOf('>', sprite.indexOf(`<symbol id="${id}"`)) + 1
      const body = sprite.includes(`<symbol id="${id}"`) ? sprite.slice(from, sprite.indexOf('</symbol>', from)) : ''
      return body ? [`data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 0 124 140" width="372" height="420">${body}</svg>`).toString('base64')}`] : []
    })
  } catch (e) {
    console.error(e)
    return []
  }
}
