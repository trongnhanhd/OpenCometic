/** Khu vực pháp lý, theo thứ tự hiển thị */
export const REGIONS: { code: string; name: string }[] = [
  { code: 'VN', name: 'Việt Nam' },
  { code: 'ASEAN', name: 'ASEAN' },
  { code: 'EU', name: 'EU' },
  { code: 'US', name: 'Hoa Kỳ' },
  { code: 'CN', name: 'Trung Quốc' },
  { code: 'KR', name: 'Hàn Quốc' },
]
export const REGION_CODES = REGIONS.map((r) => r.code)
export const regionName = (code: string) => REGIONS.find((r) => r.code === code)?.name ?? code

export type LegalRegion = {
  code: string
  name_vi: string
  position: number
  framework_vi: string
  authority_vi: string
  market_entry_vi: string
  labeling_vi: string
  ingredient_rules_vi: string
  limit_jurisdictions: string[]
  limits_status: 'verified' | 'partial' | 'pending' | 'no_positive_list'
  limits_note_vi: string | null
  source_urls: string[]
  reviewed_on: string
}

export type LegalRow = {
  region_code: string
  ingredient_id: string
  ingredient_name: string
  inci_name: string
  percentage: number
  effective_pct: number | null
  max_pct: number | null
  basis: string | null
  ref: string | null
  status: 'ok' | 'exceeds' | 'not_listed' | 'unverified' | 'no_limit' | 'label'
  message_vi: string
}

export const LEGAL_STATUS: Record<LegalRow['status'], string> = {
  ok: 'Đạt',
  exceeds: 'Vượt giới hạn',
  not_listed: 'Không có trong danh mục',
  unverified: 'Cần đối chiếu',
  no_limit: 'Không có giới hạn',
  label: 'Lưu ý ghi nhãn',
}

export const LIMITS_STATUS: Record<LegalRegion['limits_status'], string> = {
  verified: 'Giới hạn đã đối chiếu',
  partial: 'Đối chiếu một phần',
  pending: 'Chưa có dữ liệu giới hạn đã đối chiếu',
  no_positive_list: 'Không có danh mục chất bảo quản',
}

/** Kết luận cho một khu vực: nặng nhất trong các dòng */
export function regionVerdict(rows: LegalRow[]): { cls: 'pass' | 'fail' | 'warn'; text: string } {
  if (rows.some((r) => r.status === 'exceeds' || r.status === 'not_listed')) return { cls: 'fail', text: 'Không đạt' }
  if (rows.some((r) => r.status === 'unverified')) return { cls: 'warn', text: 'Cần đối chiếu' }
  if (rows.some((r) => r.status === 'label')) return { cls: 'warn', text: 'Đạt, lưu ý ghi nhãn' }
  return { cls: 'pass', text: 'Đạt về giới hạn thành phần' }
}

export const LEGAL_DISCLAIMER =
  'Thông tin tham khảo do OpenCosmetic tổng hợp từ văn bản công khai, không phải tư vấn pháp lý. Quy định thay đổi thường xuyên; ' +
  'trước khi bán sản phẩm, hãy đối chiếu văn bản gốc hoặc hỏi đơn vị tư vấn pháp lý mỹ phẩm tại thị trường đó.'
