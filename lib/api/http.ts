/** Phần dùng chung của các API JSON: lỗi có mã, câu trả lời, ghi nhật ký. */

export type FieldError = { field: string; message: string }

/** Lỗi báo được cho người gọi. Mọi lỗi khác chỉ trả câu chung, chi tiết nằm trong nhật ký máy chủ. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields?: FieldError[]
  constructor(status: number, code: string, message: string, fields?: FieldError[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

// no-store: proxy có thể gắn cookie phiên vào câu trả lời nên không để bộ đệm trung gian giữ lại
const HEADERS = { 'Cache-Control': 'no-store' }

export const ok = (body: unknown) => Response.json(body, { headers: HEADERS })

/** Dùng trong catch của controller */
export function fail(error: unknown, where: string): Response {
  if (error instanceof ApiError) {
    return Response.json({ error: { code: error.code, message: error.message, ...(error.fields && { fields: error.fields }) } }, { status: error.status, headers: HEADERS })
  }
  console.error(`[api] ${where}:`, error)
  return Response.json({ error: { code: 'INTERNAL', message: 'Máy chủ gặp lỗi. Hãy thử lại sau ít phút.' } }, { status: 500, headers: HEADERS })
}
