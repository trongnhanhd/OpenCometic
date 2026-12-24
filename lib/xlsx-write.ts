/** Ghi một trang tính .xlsx. Dùng .xlsx thay CSV vì Excel tiếng Việt đọc "0.5" trong CSV thành chữ hoặc ngày. Chỉ chạy trên máy chủ. */
import { crc32, deflateRawSync } from 'node:zlib'

const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function zip(files: [string, string][]): Buffer {
  const parts: Buffer[] = []
  const index: Buffer[] = []
  let offset = 0
  for (const [name, text] of files) {
    const raw = Buffer.from(text)
    const data = deflateRawSync(raw)
    const id = Buffer.from(name)
    // Các trường chung của đầu mục và mục lục: phiên bản, cờ UTF-8, kiểu nén, ngày 01/01/1980, mã kiểm, cỡ
    const meta = Buffer.alloc(26)
    meta.writeUInt16LE(20, 0)
    meta.writeUInt16LE(0x800, 2)
    meta.writeUInt16LE(8, 4)
    meta.writeUInt16LE(0x21, 8)
    meta.writeUInt32LE(crc32(raw), 10)
    meta.writeUInt32LE(data.length, 14)
    meta.writeUInt32LE(raw.length, 18)
    meta.writeUInt16LE(id.length, 22)
    // Riêng mục lục: ghi chú, số đĩa, thuộc tính (đều 0) rồi vị trí tệp
    const at = Buffer.alloc(14)
    at.writeUInt32LE(offset, 10)
    index.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), meta, at, id)
    parts.push(Buffer.from([0x50, 0x4b, 3, 4]), meta, id, data)
    offset += 30 + id.length + data.length
  }
  const dir = Buffer.concat(index)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(dir.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...parts, dir, end])
}

/** Dòng đầu là tiêu đề, được ghim lại khi cuộn. widths: bề rộng từng cột theo số ký tự */
export function writeXlsx(sheet: string, rows: (string | number | null)[][], widths: number[]): Buffer {
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
  const pack = 'http://schemas.openxmlformats.org/package/2006'
  const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const cells = (row: (string | number | null)[]) => row.map((c) => (
    c == null || c === '' ? '<c/>' : typeof c === 'number' ? `<c><v>${c}</v></c>` : `<c t="inlineStr"><is><t xml:space="preserve">${esc(c)}</t></is></c>`)).join('')
  return zip([
    ['[Content_Types].xml', `${xml}<Types xmlns="${pack}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`],
    ['_rels/.rels', `${xml}<Relationships xmlns="${pack}/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${xml}<workbook xmlns="${main}" xmlns:r="${office}"><sheets><sheet name="${esc(sheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${xml}<Relationships xmlns="${pack}/relationships"><Relationship Id="rId1" Type="${office}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
    ['xl/worksheets/sheet1.xml', `${xml}<worksheet xmlns="${main}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r) => `<row>${cells(r)}</row>`).join('')}</sheetData></worksheet>`],
  ])
}
