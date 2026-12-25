/**
 * Chép bộ đọc chữ từ ảnh (Tesseract, Apache 2.0) từ node_modules vào public/ocr để trang tự phục vụ, không phụ thuộc máy chủ khác.
 * Chạy tự động trước npm run dev và npm run build. Tệp chép ra không đưa vào git.
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const dir = readFileSync(new URL('lib/ocr-dir.ts', root), 'utf8').match(/OCR_DIR = '\/(ocr\/[\d.]+)'/)[1]
rmSync(new URL('public/ocr', root), { recursive: true, force: true })
const out = new URL(`public/${dir}/`, root)
mkdirSync(out, { recursive: true })
const from = (path) => new URL(`node_modules/${path}`, root)
copyFileSync(from('tesseract.js/dist/worker.min.js'), new URL('worker.min.js', out))
// Trình duyệt chọn một trong ba bản tuỳ máy
for (const kind of ['', '-simd', '-relaxedsimd']) copyFileSync(from(`tesseract.js-core/tesseract-core${kind}-lstm.wasm.js`), new URL(`tesseract-core${kind}-lstm.wasm.js`, out))
copyFileSync(from('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'), new URL('eng.traineddata.gz', out))
copyFileSync(from('tesseract.js-core/LICENSE'), new URL('LICENSE.txt', out))
