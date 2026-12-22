/**
 * Hồ sơ PIF (Product Information File) theo ASEAN: kiểm tra mức sẵn sàng của một hồ sơ nháp.
 *
 * Bốn phần theo hướng dẫn PIF ASEAN: I hành chính và tóm tắt sản phẩm, II chất lượng nguyên liệu,
 * III chất lượng thành phẩm, IV an toàn và hiệu quả. Mỗi quy tắc trả về đạt / thiếu / không đạt, kèm trang để sửa.
 * Giới hạn kim loại nặng và vi sinh theo hướng dẫn giới hạn tạp nhiễm mỹ phẩm ASEAN.
 * Hồ sơ chỉ "sẵn sàng" khi mọi quy tắc đạt, trong đó có báo cáo đánh giá an toàn đã ký (CSDL cũng chặn điều này).
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-pif.mts).
 */

export type PifPart = 'I' | 'II' | 'III' | 'IV'
export const PART_VI: Record<PifPart, string> = {
  I: 'Hành chính và tóm tắt sản phẩm',
  II: 'Chất lượng nguyên liệu',
  III: 'Chất lượng thành phẩm',
  IV: 'An toàn và hiệu quả',
}

export type SnapItem = {
  ingredient_id: string
  name_vi: string
  inci_name: string | null
  functions: string[]
  allergens: string[]
  phase_code: string
  percentage: number
  is_qs: boolean
}
export type Snapshot = {
  recipe: {
    id: string; slug: string; title_vi: string; product_type: string; category: string; version: number
    ph_min: number | null; ph_max: number | null; shelf_life_months: number | null; storage_vi: string | null
    benefits_vi: string | null; usage_vi: string | null; contraindications_vi: string | null
    license: string; author_name: string | null; contains_water: boolean; label_claim_vi: string | null
  }
  items: SnapItem[]
  phases: { code: string; name_vi: string; temp_min: number | null; temp_max: number | null }[]
  steps: { step_no: number; text_vi: string }[]
}
export type Dossier = {
  product_name: string | null
  net_content: string | null
  batch_code_rule: string | null
  shelf_life_months: number | null
  notification_no: string | null
  sensitive_use: boolean
  /** công dụng, cách dùng ghi riêng cho nhãn của hồ sơ; trống thì lấy theo bản chụp công thức */
  benefits_vi?: string | null
  usage_vi?: string | null
  claim_evidence: Record<string, string>
  responsible: { name?: string; address?: string; representative?: string }
  manufacturer: { name?: string; address?: string }
  gmp_path: string | null
  stability_make_id: number | null
  safety_report_path: string | null
  assessor_name: string | null
  assessor_cv_path: string | null
  safety_signed_on: string | null
}
export type Material = { ingredient_id: string; coa_path: string | null; sds_path: string | null; ifra_path: string | null }
export type TestKind = 'micro' | 'heavy_metal' | 'ph' | 'stability' | 'challenge'
export type PifTest = { kind: TestKind; tested_on: string | null; report_path: string | null; results: Record<string, number | boolean | null> }
export type Limit = { ingredient_id: string; product_type: string; max_pct: number; acid_factor: number }
export type ClaimLine = { phrase: string; level: 'error' | 'warn' | 'ok' }

export type Status = 'ok' | 'missing' | 'fail'
export type Rule = { no: number; part: PifPart; title: string; status: Status; detail: string; fix?: { href: string; label: string } }

/** Hướng dẫn giới hạn tạp nhiễm mỹ phẩm ASEAN (mg/kg) */
export const HEAVY_METALS = [
  { key: 'hg', name: 'Thuỷ ngân (Hg)', max: 1 },
  { key: 'pb', name: 'Chì (Pb)', max: 20 },
  { key: 'as', name: 'Asen (As)', max: 5 },
  { key: 'cd', name: 'Cadimi (Cd)', max: 5 },
] as const
/** Vi sinh: tổng vi sinh vật hiếu khí (cfu/g) và ba vi khuẩn, nấm không được có trong 0,1 g */
export const MICRO_TAMC = { normal: 1000, sensitive: 500 }
export const PATHOGENS = [
  { key: 'pa', name: 'Pseudomonas aeruginosa' },
  { key: 'sa', name: 'Staphylococcus aureus' },
  { key: 'ca', name: 'Candida albicans' },
] as const
/** Hạn dùng từ 30 tháng trở lên thì PIF ASEAN không bắt buộc báo cáo ổn định */
export const STABILITY_REQUIRED_BELOW = 30

const vn = (x: number) => (Math.round(x * 1000) / 1000).toLocaleString('vi-VN')
const has = (s: string | null | undefined) => !!s && s.trim() !== ''
const latest = (tests: PifTest[], kind: TestKind) =>
  tests.filter((t) => t.kind === kind).sort((a, b) => (b.tested_on ?? '').localeCompare(a.tested_on ?? ''))[0] ?? null
const isFragrance = (i: SnapItem) => i.functions.includes('fragrance')

/** Giới hạn chặt nhất cho từng nguyên liệu theo loại sản phẩm (đã lọc theo khu vực trước khi truyền vào). */
export function strictestLimits(limits: Limit[], productType: string): Map<string, Limit> {
  const out = new Map<string, Limit>()
  for (const l of limits) {
    if (l.product_type !== 'all' && l.product_type !== productType) continue
    const prev = out.get(l.ingredient_id)
    if (!prev || l.max_pct / l.acid_factor < prev.max_pct / prev.acid_factor) out.set(l.ingredient_id, l)
  }
  return out
}

/** Các chất có giới hạn, kèm % để điền phiếu công bố */
export function restricted(snap: Snapshot, limits: Limit[]) {
  const lim = strictestLimits(limits, snap.recipe.product_type)
  return snap.items
    .filter((i) => lim.has(i.ingredient_id))
    .map((i) => {
      const l = lim.get(i.ingredient_id)!
      const effective = i.percentage * l.acid_factor
      return { item: i, limit: l, effective, over: effective > l.max_pct + 1e-9 }
    })
}

export type LabelKey = 'product_name' | 'benefits_vi' | 'usage_vi' | 'net_content' | 'batch_code_rule' | 'shelf_life_months' | 'resp_name' | 'notification_no'
const LABEL_VI: Record<LabelKey, string> = {
  product_name: 'tên sản phẩm', benefits_vi: 'công dụng', usage_vi: 'cách dùng', net_content: 'khối lượng tịnh', batch_code_rule: 'quy ước số lô',
  shelf_life_months: 'hạn dùng', resp_name: 'tổ chức chịu trách nhiệm', notification_no: 'số tiếp nhận phiếu công bố',
}

/** Các mục trên nhãn tiếng Việt còn thiếu */
export function missingLabel(snap: Snapshot, d: Dossier | null): LabelKey[] {
  const filled: Record<LabelKey, boolean> = {
    product_name: has(d ? d.product_name : snap.recipe.title_vi),
    benefits_vi: has(d?.benefits_vi) || has(snap.recipe.benefits_vi),
    usage_vi: has(d?.usage_vi) || has(snap.recipe.usage_vi),
    net_content: has(d?.net_content),
    batch_code_rule: has(d?.batch_code_rule),
    shelf_life_months: (d?.shelf_life_months ?? snap.recipe.shelf_life_months) != null,
    resp_name: has(d?.responsible?.name),
    notification_no: has(d?.notification_no),
  }
  return (Object.keys(filled) as LabelKey[]).filter((k) => !filled[k])
}

export type ReadinessInput = {
  snap: Snapshot
  dossier: Dossier | null
  materials: Material[]
  tests: PifTest[]
  limits: Limit[]
  claims: ClaimLine[]
  /** bộ mẫu tự thử tại nhà đã gắn (G2): số cảnh báo không đạt */
  home: { makeId: number; fails: number; days: number } | null
}

export function readiness(inp: ReadinessInput): Rule[] {
  const { snap, materials, tests, claims, home } = inp
  const d = inp.dossier
  const slug = snap.recipe.slug
  const lab = { href: `/lab?recipe=${encodeURIComponent(slug)}`, label: 'Sửa trong Phòng pha chế' }
  const rules: Rule[] = []
  const push = (r: Rule) => rules.push(r)

  // 1. INCI
  const noInci = snap.items.filter((i) => !has(i.inci_name))
  push({
    no: 1, part: 'I', title: 'Mọi nguyên liệu có tên INCI',
    status: noInci.length ? 'missing' : 'ok',
    detail: noInci.length ? `Thiếu INCI: ${noInci.map((i) => i.name_vi).join(', ')}.` : `${snap.items.length} nguyên liệu đều có tên INCI.`,
    fix: noInci.length ? lab : undefined,
  })

  // 2, 3. Giới hạn pháp lý và chất có giới hạn
  const rs = restricted(snap, inp.limits)
  const over = rs.filter((x) => x.over)
  push({
    no: 2, part: 'I', title: 'Chất có giới hạn nằm trong giới hạn (Việt Nam, ASEAN)',
    status: over.length ? 'fail' : 'ok',
    detail: over.length
      ? `Vượt giới hạn: ${over.map((x) => `${x.item.name_vi} ${vn(x.effective)}% (tối đa ${vn(x.limit.max_pct)}%)`).join(', ')}.`
      : rs.length ? `${rs.length} chất có giới hạn, tất cả trong mức cho phép.` : 'Không có chất nào thuộc danh mục giới hạn.',
    fix: over.length ? lab : undefined,
  })
  push({
    no: 3, part: 'I', title: 'Ghi % chất có giới hạn vào phiếu công bố',
    status: 'ok',
    detail: rs.length ? `Tự điền: ${rs.map((x) => `${x.item.inci_name ?? x.item.name_vi} ${vn(x.item.percentage)}%`).join(', ')}.` : 'Không có chất cần ghi %.',
  })

  // 4. Kim loại nặng
  const hm = latest(tests, 'heavy_metal')
  const hmMissing = HEAVY_METALS.filter((m) => typeof hm?.results[m.key] !== 'number')
  const hmOver = HEAVY_METALS.filter((m) => typeof hm?.results[m.key] === 'number' && (hm!.results[m.key] as number) > m.max)
  push({
    no: 4, part: 'III', title: 'Kim loại nặng trong giới hạn ASEAN',
    status: hmOver.length ? 'fail' : !hm || hmMissing.length ? 'missing' : 'ok',
    detail: hmOver.length
      ? `Vượt: ${hmOver.map((m) => `${m.name} ${vn(hm!.results[m.key] as number)} mg/kg (tối đa ${m.max})`).join(', ')}.`
      : !hm ? 'Chưa có phiếu kiểm nghiệm kim loại nặng.'
      : hmMissing.length ? `Phiếu thiếu kết quả: ${hmMissing.map((m) => m.name).join(', ')}.`
      : 'Hg, Pb, As, Cd đều trong giới hạn.',
  })

  // 5. Vi sinh
  const mi = latest(tests, 'micro')
  const tamcMax = d?.sensitive_use ? MICRO_TAMC.sensitive : MICRO_TAMC.normal
  const tamc = mi?.results.tamc
  const found = PATHOGENS.filter((p) => mi?.results[p.key] === true)
  const unknown = PATHOGENS.filter((p) => typeof mi?.results[p.key] !== 'boolean')
  const tamcOver = typeof tamc === 'number' && tamc > tamcMax
  push({
    no: 5, part: 'III', title: `Vi sinh: tổng vi sinh hiếu khí ≤ ${tamcMax} cfu/g, không có vi khuẩn gây bệnh`,
    status: tamcOver || found.length ? 'fail' : !mi || typeof tamc !== 'number' || unknown.length ? 'missing' : 'ok',
    detail: tamcOver || found.length
      ? [tamcOver && `Tổng vi sinh ${vn(tamc as number)} cfu/g`, found.length && `có ${found.map((p) => p.name).join(', ')}`].filter(Boolean).join('; ') + '.'
      : !mi ? 'Chưa có phiếu kiểm nghiệm vi sinh.'
      : typeof tamc !== 'number' || unknown.length ? 'Phiếu chưa đủ: cần tổng vi sinh và kết quả ba vi khuẩn, nấm.'
      : `Tổng vi sinh ${vn(tamc)} cfu/g, không phát hiện vi khuẩn, nấm gây bệnh.`,
  })

  // 6. Ổn định
  const shelf = d?.shelf_life_months ?? snap.recipe.shelf_life_months
  const st = tests.find((t) => t.kind === 'stability' && has(t.report_path))
  const needStab = shelf == null || shelf < STABILITY_REQUIRED_BELOW
  const homeNote = home ? ` Có dữ liệu tự thử tại nhà ${home.days} ngày${home.fails ? `, ${home.fails} cảnh báo không đạt` : ''}; cần thêm báo cáo phòng thí nghiệm.` : ''
  push({
    no: 6, part: 'III', title: 'Báo cáo ổn định (bắt buộc khi hạn dùng dưới 30 tháng)',
    status: !needStab || st ? 'ok' : 'missing',
    detail: st ? 'Đã có báo cáo ổn định của phòng thí nghiệm.' : !needStab ? `Hạn dùng ${shelf} tháng: không bắt buộc.` : `${shelf == null ? 'Chưa ghi hạn dùng.' : `Hạn dùng ${shelf} tháng.`}${homeNote || ' Chưa có báo cáo ổn định.'}`,
    fix: !needStab || st ? undefined : home ? { href: `/my/batches/${home.makeId}`, label: 'Xem bộ mẫu tự thử' } : { href: `/recipes/${slug}/make`, label: 'Làm mẻ thử' },
  })

  // 7. COA, SDS, IFRA
  const byId = new Map(materials.map((m) => [m.ingredient_id, m]))
  const ids = [...new Set(snap.items.map((i) => i.ingredient_id))]
  const lacking = ids.flatMap((id) => {
    const it = snap.items.find((i) => i.ingredient_id === id)!
    const m = byId.get(id)
    const miss = [!has(m?.coa_path) && 'COA', !has(m?.sds_path) && 'SDS', isFragrance(it) && !has(m?.ifra_path) && 'IFRA'].filter(Boolean)
    return miss.length ? [`${it.name_vi} (${miss.join(', ')})`] : []
  })
  push({
    no: 7, part: 'II', title: 'Nguyên liệu có COA, SDS; hương liệu có chứng nhận IFRA',
    status: lacking.length ? 'missing' : 'ok',
    detail: lacking.length ? `Còn thiếu ${lacking.length}/${ids.length}: ${lacking.slice(0, 6).join('; ')}${lacking.length > 6 ? '…' : ''}.` : `Đủ tệp cho ${ids.length} nguyên liệu.`,
    fix: lacking.length ? { href: `/recipes/${slug}/mua`, label: 'Tìm nơi mua có COA' } : undefined,
  })

  // 8. Nhãn tiếng Việt
  const lab8 = missingLabel(snap, d).map((k) => LABEL_VI[k])
  push({
    no: 8, part: 'I', title: 'Nhãn đủ mục theo quy định Việt Nam',
    status: lab8.length ? 'missing' : 'ok',
    detail: lab8.length ? `Còn thiếu: ${lab8.join(', ')}.` : 'Đủ tên, công dụng, cách dùng, thành phần, khối lượng, số lô, hạn dùng, tổ chức chịu trách nhiệm, số tiếp nhận, cảnh báo.',
    fix: lab8.length ? { href: `/recipes/${slug}/label`, label: 'Xem nhãn' } : undefined,
  })

  // 9. Đánh giá an toàn đã ký
  const sa = [!has(d?.safety_report_path) && 'báo cáo đã ký', !has(d?.assessor_name) && 'tên người đánh giá', !has(d?.assessor_cv_path) && 'lý lịch người đánh giá', !d?.safety_signed_on && 'ngày ký'].filter(Boolean)
  push({
    no: 9, part: 'IV', title: 'Báo cáo đánh giá an toàn đã ký và lý lịch người đánh giá',
    status: sa.length ? 'missing' : 'ok',
    detail: sa.length ? `Còn thiếu: ${sa.join(', ')}. Thiếu mục này thì hồ sơ không thể sẵn sàng.` : `Ký ngày ${d!.safety_signed_on} bởi ${d!.assessor_name}.`,
  })

  // 10. Lời quảng cáo
  const errs = claims.filter((c) => c.level === 'error')
  const needEv = claims.filter((c) => c.level !== 'error' && !has(d?.claim_evidence?.[c.phrase]))
  push({
    no: 10, part: 'I', title: 'Lời quảng cáo không phải lời của thuốc, mỗi công dụng có căn cứ',
    status: errs.length ? 'fail' : needEv.length ? 'missing' : 'ok',
    detail: errs.length
      ? `Lời của thuốc: ${errs.map((c) => `“${c.phrase}”`).join(', ')}. Hồ sơ không in được cho tới khi sửa.`
      : needEv.length ? `Cần ghi căn cứ cho: ${needEv.map((c) => `“${c.phrase}”`).join(', ')}.`
      : claims.length ? 'Mọi lời công dụng đã có căn cứ.' : 'Chưa có lời quảng cáo trên nhãn.',
    fix: errs.length ? { href: `/recipes/${slug}/label`, label: 'Sửa lời trên nhãn' } : undefined,
  })

  return rules
}

export function progress(rules: Rule[]) {
  const parts = (['I', 'II', 'III', 'IV'] as PifPart[]).map((p) => {
    const rs = rules.filter((r) => r.part === p)
    return { part: p, ok: rs.filter((r) => r.status === 'ok').length, total: rs.length, fail: rs.some((r) => r.status === 'fail') }
  })
  const ok = rules.filter((r) => r.status === 'ok').length
  return { parts, ok, total: rules.length, ready: ok === rules.length, printable: !rules.some((r) => r.no === 10 && r.status === 'fail') }
}

/** Đọc số kiểu Việt Nam ("0,8") hoặc kiểu Anh ("0.8"); trống hoặc sai thì null */
export function parseResult(s: string): number | null {
  const t = s.trim().replace(',', '.')
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export const TEST_KIND_VI: Record<TestKind, string> = {
  micro: 'Vi sinh', heavy_metal: 'Kim loại nặng', ph: 'pH', stability: 'Ổn định', challenge: 'Thử hiệu lực bảo quản (ISO 11930)',
}

export const STATUS_VI: Record<Status, string> = { ok: 'Đạt', missing: 'Thiếu', fail: 'Không đạt' }
