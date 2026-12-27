/** Kiểm thử ô Soát lời quảng cáo, chạy thẳng bằng Node: node scripts/check-ad.mts. Bộ quy tắc đọc từ chính tệp cơ sở dữ liệu. */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { AD_DUTIES, AD_MUST, AD_SAMPLE, AD_SOURCES, adPieces, adSummary, checkAd, MAX_AD, type AdRule } from '../lib/ad-check.ts'
import { LOGIN_WHY } from '../lib/login-prompt.ts'

// Lấy các dòng drug và needs_evidence trong câu lệnh thêm quy tắc
const dir = new URL('../supabase/migrations/', import.meta.url)
const sql = readdirSync(dir).filter((f) => f.endsWith('.sql')).map((f) => readFileSync(new URL(f, dir), 'utf8')).find((s) => s.includes('insert into public.claim_rules'))!
const str = "'((?:[^']|'')*)'"
const rules: AdRule[] = [...sql.matchAll(new RegExp(`\\(${str},\\s*'(drug|needs_evidence)',\\s*${str},\\s*'(error|warn)',\\s*${str},\\s*${str}`, 'g'))]
  .map((m) => ({ id: m[1], kind: m[2] as AdRule['kind'], pattern: m[3].replaceAll("''", "'"), severity: m[4] as AdRule['severity'], message_vi: m[5], fix_vi: m[6] }))
assert.deepEqual(rules.map((r) => r.id).sort(), ['absolute', 'drug_bio', 'drug_body', 'drug_treat', 'natural', 'no_chemical', 'sunscreen', 'superlative'], 'đọc đủ quy tắc từ tệp cơ sở dữ liệu')

const run = (t: string) => checkAd(t, rules)
const ids = (t: string) => run(t).hits.map((h) => `${h.id}:${h.phrase}`)

// Tìm mọi chỗ trong bài, không chỉ chỗ đầu tiên
assert.deepEqual(ids('Trị mụn tận gốc. Kem này trị nám rất hay, còn kháng viêm nữa.'), ['drug_treat:Trị mụn', 'drug_treat:trị nám', 'drug_bio:kháng viêm'])
assert.deepEqual(run('Trị mụn, TRỊ MỤN, trị mụn').notes.map((n) => n.phrases), [['trị mụn']], 'cụm giống nhau chỉ kể một lần')
// Câu phủ định và cách nói thường ngày không phải lời quảng cáo
for (const ok of [
  'Sản phẩm này không phải là thuốc, không thay thế thuốc chữa bệnh.', 'Mỹ phẩm không có tác dụng điều trị.', 'Lớp nền trông tự nhiên, không bị mốc.', 'Da bạn bị viêm thì nên gặp bác sĩ da liễu.',
  'Da ẩm và mịn hơn sau khi thoa.', 'Kem có glycerin và ceramide, thoa buổi tối.',
]) assert.deepEqual(ids(ok), [], ok)
// “không chỉ” là lời khẳng định
assert.deepEqual(ids('Không chỉ trị mụn mà còn sáng da'), ['drug_treat:trị mụn'])
assert.deepEqual(ids('Không gây kích ứng, trị thâm'), ['absolute:Không gây kích ứng', 'drug_treat:trị thâm'], 'dấu phẩy ngắt câu phủ định')
// Hai quy tắc trùng chỗ thì chỉ báo một lần, lấy lỗi nặng hơn
assert.deepEqual(ids('100% thiên nhiên'), ['no_chemical:100% thiên nhiên'])
assert.deepEqual(ids('Bác sĩ khuyên dùng'), ['superlative:Bác sĩ khuyên dùng'])
assert.deepEqual(ids('Bác sĩ Lan ở bệnh viện dùng'), ['ad_doctor:Bác sĩ', 'ad_doctor:bệnh viện'])
// Sản phẩm bán ngoài thị trường có chỉ số thật nên chỉ nhắc đối chiếu, không bảo bỏ
assert.equal(run('Kem chống nắng SPF50 PA++++').notes[0].level, 'warn')
assert.ok(!run('Kem chống nắng SPF50').notes[0].text.includes('tự làm'), 'lời nhắc không viết cho người tự pha')

for (const t of ['Bài này có tài trợ từ nhãn hàng.', 'Mình được nhãn hàng tặng lọ này', 'Đẹp quá #ad', 'Hợp tác cùng nhãn A']) assert.ok(run(t).disclosed, t)
for (const t of ['Lọ này mình tự mua', 'Xem #adidas']) assert.ok(!run(t).disclosed, t)

const sample = run(AD_SAMPLE)
assert.ok(sample.hits.some((h) => h.level === 'error') && sample.hits.some((h) => h.level === 'warn') && sample.notes.length >= 4, 'bài mẫu có đủ hai mức')
assert.equal(adPieces(sample).map((x) => x.text).join(''), AD_SAMPLE, 'đánh dấu xong bài vẫn nguyên chữ')
assert.ok(sample.notes.every((n) => n.fix), 'chỗ nào cũng có gợi ý viết lại')
assert.equal(adSummary(run('Da ẩm hơn.')), 'Không thấy câu nào viết như thuốc hoặc cần bằng chứng.')
assert.match(adSummary(sample), /^Thấy \d+ chỗ cần sửa và \d+ chỗ nên xem lại\.$/)
// Chữ tổ hợp (gõ trên máy Mac) và bài dài
assert.deepEqual(ids('trị mụn'.normalize('NFD')), ['drug_treat:trị mụn'])
const t0 = performance.now()
assert.equal(checkAd('kem trị mụn không phải là '.repeat(1000), rules).text.length, MAX_AD)
assert.ok(performance.now() - t0 < 300, 'bài dài nhất vẫn soát xong ngay')

assert.ok(AD_DUTIES.length === 4 && AD_MUST.length === 3 && AD_SOURCES.every((s) => s.url.startsWith('https://')))
assert.ok(LOGIN_WHY.ad && LOGIN_WHY.stock)
console.log(`Soát quảng cáo: ${rules.length} quy tắc từ cơ sở dữ liệu, bài mẫu báo ${sample.hits.length} chỗ, ${sample.notes.length} lời nhắc`)
