/**
 * Kiểm thử bộ chọn làn da 3 bước (lib/skin-quiz.ts), nút thêm vào Phòng pha chế (lib/lab-add.ts) và cảnh báo xung đột theo da:
 *   node scripts/check-skin-quiz.mts
 */
import { addToLab, inLab, labHref, removeFromLab } from '../lib/lab-add.ts'
import { ACTIVES, CONFLICTS, skinConflicts, type ProfileInput } from '../lib/skin-research.ts'
import { cleanNewProfile } from '../lib/skin-profile-new.ts'
import { MAX_GOALS, cleanQuiz, goalsOf, mergeQuiz, quizFromCookie, quizProfile, quizQuery } from '../lib/skin-quiz.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

console.log('Lựa chọn')
ok(cleanQuiz(null) === null && cleanQuiz({ st: 'toString' }) === null, 'dữ liệu hỏng hoặc loại da lạ: bỏ qua')
const all = cleanQuiz({ st: 'oily', c: ['aging', 'dehydration', 'redness', 'acne', 'x'], av: ['fragrance', 'x'], pref: ['vegan', 'light_texture'], cz: '', avt: ' mè ' })!
ok(all.c.length === MAX_GOALS && all.c[0] === 'acne', 'giữ tối đa 3 mục tiêu')
ok(same(all.av, ['fragrance']) && same(all.pref, ['vegan']) && all.avt === 'mè' && !('cz' in all), 'bỏ mã lạ và ô trống')
const back = new URLSearchParams(quizQuery(all))
ok(same(cleanQuiz({ st: back.get('st'), c: back.getAll('c'), av: back.getAll('av'), pref: back.getAll('pref'), avt: back.get('avt') }), all), 'URL giữ nguyên lựa chọn')

ok(same(quizFromCookie(encodeURIComponent(JSON.stringify(all))), all) && same(quizFromCookie(JSON.stringify(all)), all), 'cookie giữ nguyên lựa chọn')
ok(quizFromCookie(undefined) === null && quizFromCookie('%E0%') === null && quizFromCookie('{"st":"x"}') === null, 'cookie hỏng: bỏ qua')
ok(quizProfile(all).skin_type === 'oily' && quizProfile(all).allergies === 'mè' && quizProfile(all).sensitivity === 'low', 'thành hồ sơ để chấm điểm')

console.log('Ghi vào hồ sơ')
const old = { skin_type: 'dry', concerns: ['blackheads', 'pores', 'aging'], avoid_ingredients: ['tree_nut', 'fragrance', 'essential_oil'], preferences: ['light_texture', 'fragrance_free'] }
const m = mergeQuiz(old, { st: 'oily', c: ['acne', 'redness'], av: ['drying_alcohol'], pref: ['vegan'] })
ok(m.skin_type === 'oily' && same(m.concerns, ['blackheads', 'redness', 'pores']), 'giữ vấn đề da ngoài bộ chọn, đổi đúng các mục tiêu')
ok(m.avoid_ingredients.includes('tree_nut') && m.avoid_ingredients.includes('essential_oil'), 'không làm mất dị ứng và chất tránh khác')
ok(!m.avoid_ingredients.includes('fragrance') && m.avoid_ingredients.includes('drying_alcohol'), 'bỏ và thêm đúng ô đã đổi')
ok(m.preferences.includes('light_texture') && m.preferences.includes('vegan') && !m.preferences.includes('fragrance_free'), 'ưu tiên đi theo lựa chọn mới')
const again = mergeQuiz(m, { st: 'oily', c: goalsOf(m.concerns), av: m.avoid_ingredients, pref: ['vegan'] })
ok(same(again, m), 'lưu lại không đổi gì thì hồ sơ giữ nguyên')
ok(same(mergeQuiz(null, all).concerns, all.c), 'chưa có hồ sơ: lấy đúng lựa chọn')

console.log('Thêm vào Phòng pha chế')
const a = addToLab(null, 'ing_niacinamide', 4)
ok(a.f === 'aqua:96,niacinamide:4', 'bảng trống: có sẵn nước cho đủ 100%')
const b = addToLab(a, 'ing_glycerin', 5.5)
ok(b.f === 'aqua:90.5,niacinamide:4,glycerin:5.5' && inLab(b, 'ing_glycerin'), 'thêm tiếp: trừ vào nước')
ok(addToLab(b, 'ing_glycerin', 9).f === b.f, 'đã có thì không thêm lần hai')
ok(removeFromLab(b, 'ing_glycerin')!.f === a.f && removeFromLab(a, 'ing_niacinamide') === null, 'bỏ ra: trả lại nước, hết nguyên liệu thì xoá bảng')
ok(addToLab({ ...a, f: 'aqua:2,squalane:98' }, 'ing_glycerin', 5).f === 'aqua:0,squalane:98,glycerin:5', 'nước không bao giờ âm')
ok(labHref({ ...b, ph: 5.5 }, 'p1') === '/lab?f=aqua%3A90.5%2Cniacinamide%3A4%2Cglycerin%3A5.5&pt=leave_on&ph=5.5&hs=p1', 'link mở đúng bảng')

console.log('Xung đột hoạt chất')
const p: ProfileInput = { skin_type: 'oily', sensitivity: 'low', concerns: ['acne'], preferences: [], avoid_ingredients: [], allergies: null, pregnant_or_nursing: false, age_group: null, climate_zone: null, sun_exposure: null }
const c = skinConflicts(p)
ok(CONFLICTS.every(([x, y]) => ACTIVES[x] && ACTIVES[y]), 'mọi cặp xung đột đều có trong danh sách hoạt chất')
ok(c.pairs.length > 0 && c.pairs[0].mine, 'cặp thuộc mục tiêu của người dùng đứng đầu')
const preg = skinConflicts({ ...p, pregnant_or_nursing: true })
const out = new Set(preg.excluded.map((x) => x.active.id))
ok(out.size > 0 && preg.pairs.every((x) => !out.has(x.a.id) && !out.has(x.b.id)), 'mang thai: chất bị loại không còn trong các cặp')

console.log('Hồ sơ da tạo trong Phòng pha chế')
const made = cleanNewProfile({ ...p, name: '  Da của mẹ ', preferences: ['no_nut_oils', 'vegan', 'la'], avoid_ingredients: ['fragrance', 'x'], concerns: ['aging', 'zzz'], allergies: '  ', user_id: 'ai-do', is_default: true })
ok(typeof made !== 'string' && made.name === 'Da của mẹ' && made.skin_type === 'oily' && made.allergies === null, 'giữ tên, loại da; ô dị ứng trống là không có')
ok(typeof made !== 'string' && made.concerns.join() === 'aging' && made.preferences.join() === 'vegan,no_nut_oils', 'bỏ mã lạ')
ok(typeof made !== 'string' && [...made.avoid_ingredients].sort().join() === 'fragrance,tree_nut', 'ưu tiên không dầu hạt cũng ghi vào chất cần tránh')
ok(typeof made !== 'string' && !('user_id' in made) && !('is_default' in made), 'không nhận cột ngoài hồ sơ')
ok(cleanNewProfile({ ...p, name: ' ' }) === 'Hãy đặt tên cho hồ sơ.' && cleanNewProfile({ ...p, name: 'A', skin_type: '' }) === 'Hãy chọn loại da.' && typeof cleanNewProfile(null) === 'string', 'thiếu tên hoặc loại da thì báo')

console.log(failed ? `\n${failed} kiểm thử lỗi` : '\nTất cả đạt')
process.exit(failed ? 1 : 0)
