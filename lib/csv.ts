const cell = (v: string | number | null | undefined) => {
  const s = v == null ? '' : String(v)
  // Chặn công thức bảng tính (CSV injection) và bọc ô có dấu phẩy, ngoặc kép, xuống dòng
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return /[",\n\r;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export type CsvRow = (string | number | null | undefined)[]

/** Nội dung tệp CSV, có BOM để Excel đọc đúng tiếng Việt */
export const toCsv = (rows: CsvRow[]) => '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'

export const csvHeaders = (filename: string) => ({
  'Content-Type': 'text/csv; charset=utf-8',
  'Content-Disposition': `attachment; filename="${filename}"`,
  'Cache-Control': 'private, no-store',
})
