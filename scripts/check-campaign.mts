/** Kiểm thử trang nhận công thức miễn phí (lib/campaign.ts, lib/tiktok-events.ts): node scripts/check-campaign.mts */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import {
  CAMPAIGN_PATH, CONSENT, FAQ, GIFT_SLUGS, LEAD_VALUE, MAKER_FACTS, SAMPLE_SLUG, SEGMENTS, SEGMENT_KEYS, TIKTOK_EVENT, adProps, answerLabels, arrivalOf, campaignHref, cleanAnswers, cleanCode, cleanLead, cleanPhone, cleanZalo, consentOf, e164, eventId, isClient, isLeadError, needsPhone, nextStep, pickSlug, segmentFromLink, zaloHref, zaloText,
  type Answers, type Client,
} from '../lib/campaign.ts'
import { emailHint, mailbox } from '../lib/email-hint.ts'
import { cheapest } from '../lib/plans.ts'
import { gentleBySlug, isProGentle } from '../lib/gentle-list.ts'
import { gentleDifficulty, needsHeat } from '../lib/gentle-library.ts'
import { QUIZ_TYPES } from '../lib/skin-quiz.ts'
import { CLIENT_DESK, CLIENT_TAG, cleanMaker, deliveryLab, makerLine, phasesOf, type Delivery } from '../lib/workspace.ts'
import { cleanAds, hashWho, sendTikTok, tiktokBody } from '../lib/tiktok-events.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => { if (!cond) { failed++; console.log(`  ✗ ${msg}`) } }
const same = (a: unknown, b: unknown, msg: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`)
const file = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// Mọi cách trả lời đều ra một công thức mở, và đúng món khách chọn
const FAMILY: Record<string, RegExp> = { kem: /^kem-/, serum: /^(serum|gel)-/, 'lam-sach': /^sua-rua-mat/, son: /^son-/, toc: /^dau-goi/, tay: /^kem-(tay|duong-tay)/, 'co-the': /^sua-tam/ }
let ways = 0
const CLIENTS = SEGMENT_KEYS.filter(isClient)
const walk = (s: Client, i: number, a: Answers) => {
  const q = SEGMENTS[s].questions[i]
  if (q) { for (const o of q.options) walk(s, i + 1, { ...a, [q.key]: o.code }); return }
  ways++
  const slug = pickSlug(s, a), g = gentleBySlug(slug)
  ok(!!g && !isProGentle(g), `${JSON.stringify(a)} ra ${slug} không phải công thức mở`)
  ok(GIFT_SLUGS.includes(slug), `${slug} thiếu trong GIFT_SLUGS nên không có tên ở bước điền email`)
  ok(FAMILY[a.sp].test(slug), `chọn ${a.sp} mà nhận ${slug}`)
  if (g && a.muc === 'moi' && a.sp !== 'kem' && a.sp !== 'toc') ok(gentleDifficulty(g) === 'beginner', `người mới nhận ${slug} mức ${gentleDifficulty(g)}`)
  if (g && a.muc && a.sp === 'serum') ok(!needsHeat(g), `${slug} phải đun mà câu hỏi nói khuấy nguội`)
  same(cleanAnswers(s, a), { answers: a, missing: null }, 'câu trả lời đúng bị bỏ')
  ok(answerLabels(s, a).length === SEGMENTS[s].questions.length, 'thiếu chữ cho câu trả lời')
}
for (const s of CLIENTS) walk(s, 0, {})
for (const s of SEGMENT_KEYS) {
  same(segmentFromLink(SEGMENTS[s].link), s, 'mã nhóm trên liên kết')
  same(cleanAnswers(s, { sp: 'x', la: 1 }).missing, SEGMENTS[s].questions[0].key, 'đáp án lạ phải bị bỏ')
}
ok(!!gentleBySlug(SAMPLE_SLUG) && !isProGentle(gentleBySlug(SAMPLE_SLUG)!), 'công thức ví dụ không mở')
same(SEGMENTS.personal_user.questions[0].options.map((o) => o.code).filter((c) => c !== 'chua-ro'), QUIZ_TYPES.map((t) => t.code), 'loại da phải khớp với bộ chọn làn da')
same([segmentFromLink('x'), segmentFromLink(undefined)], [null, null], 'mã nhóm lạ')

// Liên kết trong trang: loại da chọn ở trang chủ phải tới nơi, để trang không hỏi lại
for (const o of SEGMENTS.personal_user.questions[0].options) {
  const q = Object.fromEntries(new URL(campaignHref('personal_user', { da: o.code }), 'https://x').searchParams)
  same([segmentFromLink(q.nhom), cleanAnswers('personal_user', q).answers], ['personal_user', { da: o.code }], 'loại da trên liên kết')
}
same(cleanAnswers('learner', { nhom: 'hoc', da: 'oily', sp: 'son', utm_source: 'zalo' }).answers, { sp: 'son' }, 'câu trả lời của nhóm khác không được lọt vào')

// Tự chọn mã giảm giá có lợi nhất
{
  const q = (plan_id: string, price_vnd: number, error: string | null = null) => ({ plan_id, price_vnd, discount_vnd: 0, label: null, error })
  const best = cheapest([{ code: null, quotes: [q('nam', 1990), q('thang', 199)] }, { code: 'A', quotes: [q('nam', 1790), q('thang', 199)] }, { code: 'B', quotes: [q('nam', 1000, 'Mã B đã hết hạn'), q('thang', 159)] }])
  same([best.get('nam')?.code, best.get('nam')?.price_vnd, best.get('thang')?.code], ['A', 1790, 'B'], 'mã lợi nhất cho từng gói, bỏ mã báo lỗi')
  same(cheapest([{ code: null, quotes: [q('nam', 100)] }, { code: 'A', quotes: [q('nam', 100)] }]).get('nam')?.code, null, 'mã không giảm thêm thì không gửi kèm')
}

// Biểu mẫu
const base = { segment: 'personal_user', answers: { da: 'oily', sp: 'kem', mua: 'thang' }, name: '  Lan   Anh ', email: ' Lan@Gmail.com ', save: true, channel: 'TikTok · video-1' }
const good = cleanLead(base)
ok(!isLeadError(good) && good.name === 'Lan Anh' && good.email === 'lan@gmail.com' && good.phone === null && !good.contactOk && good.wording === CONSENT.save && good.channel === 'TikTok · video-1', 'biểu mẫu đúng')
const bad = (x: object, field: string) => { const r = cleanLead({ ...base, ...x }); ok(isLeadError(r) && r.field === field, `phải báo lỗi ở ô ${field}: ${JSON.stringify(r)}`) }
bad({ segment: 'admin' }, 'segment'); bad({ segment: '__proto__' }, 'segment'); bad({ answers: { da: 'oily' } }, 'sp'); bad({ name: ' ' }, 'name'); bad({ email: 'lan@gmail' }, 'email'); bad({ save: 'true' }, 'save')
bad({ phone: '123', contact: true }, 'phone'); bad({ phone: '0912345678' }, 'contact')
const spa = { ...base, segment: 'spa_brand', answers: { sp: 'kem', von: 'vua', luong: 'vua' } }
ok(isLeadError(cleanLead(spa)), 'Spa phải có số Zalo')
const full = cleanLead({ ...spa, phone: '+84 912 345 678', contact: true })
ok(!isLeadError(full) && full.phone === '0912345678' && full.wording === `${CONSENT.save} ${CONSENT.contact}`, 'Spa đủ thông tin')
const expert = { ...base, segment: 'maker', answers: { linh: 'da-mat', nam: '2-5', chuan: 'lab' } }
ok(isLeadError(cleanLead(expert)), 'chuyên gia phải có số Zalo')
const hired = cleanLead({ ...expert, phone: '0912345678', contact: true })
ok(!isLeadError(hired) && hired.wording === `${CONSENT.makerSave} ${CONSENT.makerContact}`, 'chuyên gia đủ thông tin, lời đồng ý riêng')
same(SEGMENT_KEYS.filter(needsPhone), ['spa_brand', 'maker'], 'nhóm phải để lại số Zalo')
for (const s of SEGMENT_KEYS) ok(`${consentOf(s).save} ${consentOf(s).contact}`.length < 600, 'lời đồng ý dài quá ô lưu')
for (const x of [null, 1, 'a', []]) ok(isLeadError(cleanLead(x)), 'dữ liệu lạ')
same(['0912 345 678', '84912345678', '(091) 234-5678', '1234', '09123456789'].map(cleanPhone), ['0912345678', '0912345678', '0912345678', null, null], 'số điện thoại')
same(['123 456', 'Mã: 12345678', '12345', '12345678901'].map(cleanCode), ['123456', '12345678', null, null], 'mã trong thư')
same(['0912.345.678', 'https://zalo.me/1234567890123', 'zalo', '+84912345678'].map(cleanZalo), ['0912345678', '1234567890123', null, '0912345678'], 'Zalo')
same(zaloHref('0912345678'), 'https://zalo.me/0912345678', 'liên kết Zalo')
same(['0912345678', '1234567890123'].map(zaloText), [' 0912\u00a0345\u00a0678', ''], 'số Zalo trên nút')
same(['lan@gmail.con', 'lan@gmial.com', 'lan@gmail.com', 'lan@congty.vn', 'lan@yahoo.con', 'a@b@gmail.con', '@gmail.con'].map(emailHint), ['lan@gmail.com', 'lan@gmail.com', null, null, 'lan@yahoo.com', null, null], 'email gõ nhầm')

same(['a@gmail.com', 'a@Yahoo.com.vn', 'a@congty.vn', 'a', 'a@gmail.com.kedoc.com'].map((e) => mailbox(e)?.name ?? null), ['Gmail', 'Yahoo Mail', null, null, null], 'hộp thư')

// Lời theo kênh
same([arrivalOf('Zalo').zalo, arrivalOf('Trợ lý AI').sample, arrivalOf('TikTok · video-1').lead === arrivalOf('TikTok').lead, arrivalOf('Vào thẳng').lead === arrivalOf('__proto__').lead], [true, true, true, true], 'lời theo kênh')

// Bàn làm việc: hồ sơ chuyên gia và công thức bàn giao
const profile = { name: ' Lab  Sen ', field: 'da-mat', years: '2-5', standard: 'lab', intro: 'Chuyên công thức kem dưỡng cho da nhạy cảm', link: '', phone: '+84 912 345 678' }
same(cleanMaker(profile), { name: 'Lab Sen', field: 'da-mat', years: '2-5', standard: 'lab', intro: profile.intro, link: '', phone: '0912345678' }, 'hồ sơ đúng')
for (const x of [{ name: 'A' }, { field: 'x' }, { intro: 'ngắn' }, { link: 'javascript:alert(1)' }, { link: 'https://a b' }, { phone: '123' }]) ok(typeof cleanMaker({ ...profile, ...x }) === 'string', `hồ sơ sai mà vẫn nhận: ${JSON.stringify(x)}`)
same(makerLine({ field: 'da-mat', years: '2-5', standard: 'lab' }), 'Chăm sóc da mặt, 2 đến 5 năm, Phòng Lab R&D', 'dòng mô tả chuyên gia')
const given: Delivery = { title: 'Kem', by: 'Lab Sen', type: 'leave_on', steps: [], items: [{ id: 'ing_aqua', name: 'Nước', pct: 90, phase: 'A' }, { id: 'ing_glycerin', name: 'Glycerin', pct: 5, phase: 'A' }, { id: 'ing_aqua', name: 'Nước', pct: 5, phase: 'C' }] }
same([deliveryLab(given), deliveryLab({ ...given, items: [{ id: 'cus_1', name: 'x', pct: 100, phase: 'A' }] }), phasesOf(given).map(([p, i]) => [p, i.length])], ['/lab?f=aqua%3A95%2Cglycerin%3A5&pt=leave_on', null, [['A', 2], ['C', 1]]], 'công thức bàn giao')

// Không dùng từ ngữ y tế, không hứa thứ chưa làm được
const BANNED = /điều trị|đặc trị|chữa khỏi|trị mụn|trị nám|trị thâm|dứt điểm|bác sĩ|kê đơn|thuốc|100%|cam kết|vĩnh viễn|viêm|bệnh/i
const PROMISES = /mẫu thử|giấy công bố|gửi mẫu|trọn đời/i
const words = [
  ...CLIENTS.flatMap((k) => { const n = nextStep(k, { labels: 30, pif: 10, recipes: 200 }); return [n.free.label, n.free.text, n.more.label, n.more.text, n.pro.title, ...n.pro.points] }),
  ...SEGMENT_KEYS.flatMap((k) => { const s = SEGMENTS[k]; return [s.label, s.hint, s.title, s.lead ?? '', ...s.questions.flatMap((q) => [q.label, ...q.options.flatMap((o) => [o.label, o.hint ?? ''])])] }),
  ...Object.values(CONSENT), ...FAQ.flat(), ...MAKER_FACTS.flat(), ...CLIENTS.flatMap((k) => [CLIENT_TAG[k], CLIENT_DESK[k].lead, CLIENT_DESK[k].hint]), ...['TikTok', 'YouTube', 'Zalo', 'Trợ lý AI', ''].map((c) => arrivalOf(c).lead),
  ...GIFT_SLUGS.flatMap((s) => { const g = gentleBySlug(s)!; return [g.name, g.summary, g.use, g.caution ?? '', ...g.steps] }),
]
const screens = ['app/dat-cong-thuc-mien-phi/page.tsx', 'app/dat-cong-thuc-mien-phi/actions.ts', 'components/campaign/LeadForm.tsx', 'components/campaign/Gift.tsx', 'components/campaign/NextSteps.tsx', 'components/campaign/AdConsent.tsx', 'components/campaign/Invite.tsx', 'components/campaign/SkinStart.tsx', 'components/auth/CodeForm.tsx', 'app/workspace/page.tsx', 'app/workspace/actions.ts', 'components/workspace/ClientDesk.tsx', 'components/workspace/MakerDesk.tsx', 'components/workspace/DeliveryCard.tsx', 'lib/workspace.ts'].map(file)
for (const w of words) { ok(!BANNED.test(w), `từ không dùng trong quảng cáo: ${w.match(BANNED)?.[0]} trong "${w}"`); ok(!PROMISES.test(w), `hứa thứ chưa có: ${w}`) }
for (const s of screens) { const t = s.replaceAll('100%`', '').replace(/\* 100\}%/g, ''); ok(!BANNED.test(t), `từ không dùng trong giao diện: ${t.match(BANNED)?.[0]}`); ok(!PROMISES.test(t), `hứa thứ chưa có: ${t.match(PROMISES)?.[0]}`) }

// TikTok: chỉ gửi đúng những gì đã nói với khách
const ads = cleanAds({ ttclid: 'E.C.P.abc-1', ttp: 'xyz_1', url: 'https://opencometic.com/dat-cong-thuc-mien-phi?utm_source=tiktok&email=lan@gmail.com&nhom=da#nhan', email: 'lan@gmail.com' }, 'https://opencometic.com')!
same(ads, { ttclid: 'E.C.P.abc-1', ttp: 'xyz_1', url: 'https://opencometic.com/dat-cong-thuc-mien-phi?utm_source=tiktok' }, 'dữ liệu quảng cáo')
same([cleanAds(null, 'x'), cleanAds('a', 'x')], [null, null], 'chưa đồng ý thì không có gì để gửi')
same(cleanAds({ ttclid: '<b>', url: 'https://khac.com/?a=1' }, 'https://opencometic.com'), {}, 'giá trị lạ bị bỏ')
const body = tiktokBody({ pixel: 'PIXEL12345', event: TIKTOK_EVENT.form, id: eventId('abc', 'form'), ip: '1.2.3.4', agent: 'UA', ads, at: 1_700_000_000_000 })
same(body, { event_source: 'web', event_source_id: 'PIXEL12345', data: [{ event: 'SubmitForm', event_id: 'abc-form', event_time: 1_700_000_000, user: { ttclid: 'E.C.P.abc-1', ttp: 'xyz_1', ip: '1.2.3.4', user_agent: 'UA' }, page: { url: ads.url } }] }, 'gói gửi TikTok')
ok(eventId('abc', 'form') !== eventId('abc', 'join'), 'hai bước phải khác mã')
// Email và số Zalo: chuẩn hoá rồi mới mã hoá, không bao giờ gửi chữ gốc. Giá trị chỉ tính ở bước xác nhận email
const sha = (v: string) => createHash('sha256').update(v).digest('hex')
same(hashWho(' Lan@Gmail.com ', '0912345678'), { email: sha('lan@gmail.com'), phone: sha('+84912345678') }, 'mã hoá email, số điện thoại')
same([hashWho('', null), e164('0912345678')], [{}, '+84912345678'], 'thiếu thì bỏ')
const rich = tiktokBody({ pixel: 'PIXEL12345', event: TIKTOK_EVENT.join, id: 'abc-join', ads, who: hashWho('lan@gmail.com', '0912345678'), props: adProps('spa_brand', 'join') })
same(rich.data[0].properties, { description: 'client:spa_brand', value: 100000, currency: 'VND' }, 'giá trị của nhóm Spa')
ok(!/lan@|0?912345678/.test(JSON.stringify(rich)), 'email hay số điện thoại chưa mã hoá lọt vào gói gửi')
same([adProps('spa_brand', 'form'), adProps('maker', 'join')], [{ description: 'client:spa_brand' }, { description: 'maker' }], 'không tính giá trị hai lần, chuyên gia không có giá trị')
same(LEAD_VALUE, { spa_brand: 100000, learner: 70000, personal_user: 30000 }, 'giá trị ước tính')
// Gửi thật tới một máy chủ giả: có khoá mới gửi, máy bận thì thử lại, sai dữ liệu thì thôi
const event = { pixel: 'PIXEL12345', event: 'SubmitForm', id: 'abc-form', ads }
const realFetch = globalThis.fetch, realError = console.error
let calls: { url: string; token: string | null }[] = []
const answer = (...list: [number, object][]) => { calls = []; globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url, token: new Headers(init.headers).get('access-token') }); const [status, json] = list[Math.min(calls.length, list.length) - 1]; return new Response(JSON.stringify(json), { status }) }) as typeof fetch }
console.error = () => {}
answer([200, { code: 0 }])
delete process.env.TIKTOK_EVENTS_ACCESS_TOKEN
same([await sendTikTok(event), calls.length], [false, 0], 'chưa có khoá thì không gọi')
process.env.TIKTOK_EVENTS_ACCESS_TOKEN = 'khoa-thu'
same([await sendTikTok(event), calls], [true, [{ url: 'https://business-api.tiktok.com/open_api/v1.3/event/track/', token: 'khoa-thu' }]], 'gửi một lần')
answer([503, {}], [200, { code: 0 }])
same([await sendTikTok(event, [1, 1]), calls.length], [true, 2], 'máy bận thì thử lại')
answer([200, { code: 40002, message: 'sai' }])
same([await sendTikTok(event, [1, 1]), calls.length], [false, 1], 'sai dữ liệu thì không gửi lại')
answer([500, {}])
same([await sendTikTok(event, [1, 1]), calls.length], [false, 3], 'thử tối đa ba lần')
globalThis.fetch = realFetch
console.error = realError

// Những nơi phải đi cùng nhau
const sql = file('supabase/migrations/20270221000000_workspace.sql')
for (const [i, col] of ['field', 'years', 'standard'].entries()) ok(sql.includes(`check (${col} in (${SEGMENTS.maker.questions[i].options.map((o) => `'${o.code}'`).join(', ')}))`), `đáp án ${col} trong CSDL khác lib/campaign.ts`)
ok(sql.includes(SEGMENT_KEYS.map((k) => `'${k}'`).join(', ')), 'nhóm khách trong CSDL khác lib/campaign.ts')
ok(file('next.config.ts').includes(`source: '${CAMPAIGN_PATH}'`), 'next.config.ts chưa cho trang này tải Pixel')
for (const p of ['magic-link', 'confirm-signup']) ok(/\{\{ \.Token \}\}/.test(file(`supabase/email-templates/${p}.html`)) && file(`supabase/email-templates/${p}.html`).includes('{{ .ConfirmationURL }}'), `mẫu thư ${p} phải có cả mã và liên kết`)
// Công thức chỉ mở ở máy chủ, cho tài khoản đã xác nhận email: biểu mẫu và câu trả lời của nó không được mang công thức xuống trình duyệt
for (const f of ['app/dat-cong-thuc-mien-phi/actions.ts', 'components/campaign/LeadForm.tsx']) ok(!/campaign\/Gift'|<Gift/.test(file(f)), `${f} đưa công thức xuống trước khi xác nhận email`)
// Ô bẫy là ô chữ thì trình duyệt tự điền vào, và khách thật bị chặn
ok(/ref=\{trap\} type="checkbox"/.test(file('components/campaign/LeadForm.tsx')), 'ô bẫy phải là ô đánh dấu')
ok(!/^import /m.test(file('lib/campaign.ts')), 'lib/campaign.ts phải không import gì, vì trình duyệt tải cùng biểu mẫu')

if (failed) { console.log(`${failed} lỗi`); process.exit(1) }
console.log(`ok: ${ways} cách trả lời, ${GIFT_SLUGS.length} công thức, ${words.length} câu chữ`)
