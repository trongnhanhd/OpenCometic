/**
 * Đọc chữ trong ảnh nhãn ngay trên trình duyệt bằng Tesseract: ảnh không rời khỏi máy người dùng.
 * Bộ đọc nằm ở /ocr, chép từ node_modules khi dựng trang (scripts/copy-ocr.mjs) và chỉ tải khi bấm quét.
 */
import { OCR_DIR } from './ocr-dir'

export const MAX_PHOTO = 15 * 1024 * 1024
export class ScanError extends Error {}

/** Cỡ đọc đúng nhiều nhất khi thử với nhãn chữ nhỏ; lớn hơn thì chậm mà không đúng thêm */
const LONG_SIDE = 2600
/** Ảnh quá lớn làm chậm, quá nhỏ làm máy đọc sai: đưa cạnh dài về khoảng vừa đủ và chuyển sang ảnh xám */
async function prepare(file: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode().catch(() => { throw new ScanError('Không mở được ảnh này. Hãy thử ảnh JPG hoặc PNG.') })
    const long = Math.max(img.naturalWidth, img.naturalHeight)
    const scale = Math.min(2.5, LONG_SIDE / long)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new ScanError('Trình duyệt này không xử lý được ảnh.')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const px = data.data
    for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114
    ctx.putImageData(data, 0, 0)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Trả về chữ thô trong ảnh. onStep nhận tên việc đang làm và phần đã xong (0 tới 1). */
export async function scanPhoto(file: Blob, onStep: (text: string, done: number) => void, signal: AbortSignal): Promise<string> {
  const stop = () => { if (signal.aborted) throw new DOMException('Đã dừng', 'AbortError') }
  onStep('Đang chuẩn bị ảnh', 0)
  const canvas = await prepare(file)
  stop()
  const { createWorker } = await import('tesseract.js')
  stop()
  onStep('Đang tải bộ đọc chữ', 0)
  const worker = await createWorker('eng', 1, {
    workerPath: `${OCR_DIR}/worker.min.js`, corePath: OCR_DIR, langPath: OCR_DIR, workerBlobURL: false,
    logger: (m) => { if (!signal.aborted && m.status === 'recognizing text') onStep('Đang đọc chữ', m.progress) },
  })
  const kill = () => void worker.terminate()
  signal.addEventListener('abort', kill)
  try {
    stop()
    const job = worker.recognize(canvas, { rotateAuto: true })
    // Dừng giữa chừng thì bộ đọc không trả lời nữa, nên phải tự kết thúc việc chờ
    const cancelled = new Promise<never>((_, no) => signal.addEventListener('abort', () => no(new DOMException('Đã dừng', 'AbortError'))))
    return (await Promise.race([job, cancelled])).data.text
  } finally {
    signal.removeEventListener('abort', kill)
    kill()
  }
}
