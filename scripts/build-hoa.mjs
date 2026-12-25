/**
 * Vẽ hoa lá đứng sau hình lọ: mỗi cây một <symbol> trong public/hoa.svg, khung 100 × 140, gốc cây ở (50, 140).
 * Hình động (components/recipes/Vial.tsx) dùng public/hoa-dong.svg: phần thân `id-0` và từng bộ phận cử động riêng `id-1`, `id-2`…
 * Vị trí khớp của mỗi bộ phận ghi ra lib/plant-parts.ts.
 * Sửa hình ở đây rồi chạy: node scripts/build-hoa.mjs
 * Cây nào ứng với nguyên liệu nào nằm ở lib/plants.ts.
 */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const n = (x) => String(Math.round(x * 10) / 10)
const at = (x, y, r, s, body) => `<g transform="translate(${n(x)} ${n(y)})${r ? ` rotate(${n(r)})` : ''}${s !== 1 ? ` scale(${s})` : ''}">${body}</g>`
/** Cánh hoa mọc lên từ (0,0): dài l, rộng 2w, `tip` là độ nhọn của đầu cánh */
const petalPath = (l, w, tip = 0.1) => `M0 0C${n(w)} ${n(-l * 0.25)} ${n(w * 1.15)} ${n(-l * (1 - tip * 1.6))} 0 ${n(-l)}C${n(-w * 1.15)} ${n(-l * (1 - tip * 1.6))} ${n(-w)} ${n(-l * 0.25)} 0 0Z`
const petal = (l, w, fill, tip) => `<path d="${petalPath(l, w, tip)}" fill="${fill}"/>`
/** Một vòng cánh quanh tâm */
const ring = (count, start, l, w, fill, tip = 0.1, from = 0) => {
  const one = petalPath(l, w, tip)
  let s = ''
  for (let i = 0; i < count; i++) s += `<path d="${one}" transform="rotate(${n(start + (360 / count) * i)})${from ? ` translate(0 ${-from})` : ''}"/>`
  return `<g fill="${fill}">${s}</g>`
}
const dot = (x, y, r, fill) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"/>`
/** Chấm xếp theo xoắn ốc như nhuỵ hoa hướng dương */
const seeds = (count, r, size, fill) => {
  let s = ''
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963, d = r * Math.sqrt((i + 0.5) / count)
    s += `<circle cx="${n(Math.cos(a) * d)}" cy="${n(Math.sin(a) * d)}" r="${size}"/>`
  }
  return `<g fill="${fill}">${s}</g>`
}
const line = (d, stroke, w = 2) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`

const G = { dam: '#2F6B46', vua: '#4C8F5E', nhat: '#86B98A', non: '#B9D8A6' }
/** Lá có gân giữa, nửa lá đậm nửa lá nhạt */
const leaf = (l, w, a = G.vua, b = G.dam) => `<path d="${petalPath(l, w, 0.34)}" fill="${a}"/><path d="M0 0C${n(w)} ${n(-l * 0.25)} ${n(w * 1.15)} ${n(-l * 0.46)} 0 ${n(-l)}Z" fill="${b}"/>`
const pair = (y, l, w, a, b, ang = 52, x = 50) => at(x, y, -ang, 1, leaf(l, w, a, b)) + at(x, y - 4, ang, 1, leaf(l, w, a, b))

/**
 * Đánh dấu một bộ phận cử động riêng trong hình động, (x, y) là khớp nối với thân.
 * 'gat' bông hoa gật quanh cuống, 'du' quả treo đung đưa, 'la' lá mọc từ gốc, 'noi' bọt nước, 'bay' con ong.
 */
const part = (kind, x, y, body) => `<!${kind} ${n(x)} ${n(y)}>${body}<!/>`
const PART = /<!(\w+) (\S+) (\S+)>([\s\S]*?)<!\/>/g

const S = {}

// Hoa hồng: cánh tròn xếp lớp, nhuỵ cuộn
S['hoa-hong'] = line('M50 140C48 112 51 88 50 46', G.dam, 3) + pair(104, 32, 11, G.vua, G.dam) + at(50, 78, 48, 1, leaf(22, 8, G.nhat, G.vua))
  + part('gat', 50, 62, at(50, 38, 0, 1, ring(5, 0, 31, 17, '#F7A8C4', -0.05) + ring(5, 36, 26, 14.5, '#EE7BA6', -0.05) + ring(4, 12, 19, 12, '#DC4F87', -0.05) + dot(0, 0, 10, '#C2306D')
    + line('M-5 2C-6 -6 5 -8 6 -1C6 5 -2 5 -2 0C-2 -3 2 -3 2 0', '#FBD0DF', 1.7)))
// Oải hương: ba nhành
const lav = (h) => {
  let s = line(`M0 0V${-h}`, G.vua, 2)
  for (let i = 0; i < 8; i++) {
    const y = -h + 40 - i * 6.6, w = 1 - i * 0.075
    s += `<g fill="${i % 2 ? '#8B68D0' : '#A98BE3'}"><ellipse cx="${n(-5.4 * w)}" cy="${n(y)}" rx="${n(5.4 * w)}" ry="${n(3.7 * w)}" transform="rotate(28 ${n(-5.4 * w)} ${n(y)})"/><ellipse cx="${n(5.4 * w)}" cy="${n(y)}" rx="${n(5.4 * w)}" ry="${n(3.7 * w)}" transform="rotate(-28 ${n(5.4 * w)} ${n(y)})"/></g><ellipse cx="0" cy="${n(y - 2)}" rx="${n(3.4 * w)}" ry="${n(4.2 * w)}" fill="${i % 2 ? '#A98BE3' : '#7450BC'}"/>`
  }
  return s
}
S['oai-huong'] = part('la', 50, 140, at(50, 140, -15, 1, lav(108))) + part('la', 50, 140, at(50, 140, 16, 1, lav(102))) + part('la', 50, 140, at(50, 140, 0, 1, lav(126))) + at(50, 134, -38, 1, leaf(38, 4, G.nhat, G.vua)) + at(50, 134, 40, 1, leaf(34, 4, G.nhat, G.vua))
// Hướng dương
S['huong-duong'] = line('M50 140C53 110 49 86 50 44', G.dam, 3.6) + at(50, 110, -56, 1, leaf(38, 16, G.vua, G.dam)) + at(50, 98, 54, 1, leaf(32, 14, G.vua, G.dam))
  + part('gat', 50, 64, at(50, 38, 0, 1, ring(14, 13, 34, 6.6, '#F08C1A', 0.3) + ring(14, 0, 33, 6.8, '#FFC233', 0.3) + dot(0, 0, 14, '#6A3517') + seeds(34, 12.5, 1.15, '#C77B33') + dot(0, 0, 4, '#4F2510')))
// Cúc kim tiền (calendula)
S['cuc-kim-tien'] = line('M50 140C47 112 52 84 50 44', G.dam, 3) + pair(106, 34, 9, G.nhat, G.vua, 46)
  + part('gat', 50, 62, at(50, 38, 0, 1, ring(18, 0, 32, 5, '#F27A1A', 0.12) + ring(16, 9, 27, 5, '#FF9D2E', 0.12) + ring(12, 0, 19, 4.6, '#FFBE4F', 0.12) + dot(0, 0, 8, '#C9520F') + seeds(16, 7, 1, '#FFC766')))
  + part('gat', 50, 118, at(74, 88, 0, 1, line('M-24 30C-14 22 -4 14 0 4', G.dam, 2) + ring(9, -90, 13, 4, '#FF9D2E', 0.12).replace('<g ', '<g clip-path="inset(-20 -20 0 -20)" ') + `<path d="M-6 2C-6 -4 6 -4 6 2C6 7 -6 7 -6 2Z" fill="${G.vua}"/>`))
// Cúc La Mã: hai bông trắng
const daisy = (s) => ring(13, 0, 23 * s, 4.6 * s, '#FFFFFF', 0.06).replace('<g ', '<g stroke="#E9CFDB" stroke-width=".8" ') + dot(0, 0, 8.4 * s, '#FBB62B') + seeds(16, 7 * s, 0.9, '#D98613')
S['cuc-la-ma'] = line('M50 140C50 110 46 80 40 44', G.vua, 2.4) + line('M50 128C56 104 66 92 72 78', G.vua, 2.2) + at(48, 104, -58, 1, leaf(24, 4, G.nhat, G.vua)) + at(54, 116, 62, 1, leaf(24, 4, G.nhat, G.vua)) + at(47, 88, 40, 1, leaf(16, 3, G.nhat, G.vua))
  + part('gat', 40, 54, at(39, 34, 0, 1, daisy(1.12))) + part('gat', 71, 86, at(74, 72, 14, 1, daisy(0.8)))
// Hoa trà
S['tra-hoa'] = line('M50 140C52 112 48 84 50 46', '#6B4A3A', 3.2) + at(50, 98, -58, 1, leaf(36, 14, G.dam, '#1F5136')) + at(50, 90, 60, 1, leaf(34, 13, G.dam, '#1F5136')) + at(50, 62, 96, 1, leaf(34, 12, G.vua, G.dam)) + at(50, 62, -98, 1, leaf(34, 12, G.vua, G.dam))
  + part('gat', 50, 62, at(50, 38, 0, 1, ring(6, 0, 31, 16.5, '#EF5E86', -0.1) + ring(6, 30, 25, 13, '#F98AA7', -0.1) + ring(5, 8, 16, 9, '#FFC2CF', -0.05) + dot(0, 0, 6.5, '#FFD257') + seeds(12, 6, 1.1, '#E08A17')))
// Trà xanh: hai lá một búp và bông trà nhỏ
S['tra-xanh'] = line('M50 140C49 108 51 80 50 48', G.vua, 2.8) + pair(112, 38, 12, G.vua, G.dam, 58) + pair(82, 36, 11, G.nhat, G.vua, 44) + part('gat', 50, 52, at(50, 52, -17, 1, leaf(42, 9, G.non, G.nhat))) + part('gat', 50, 52, at(50, 52, 19, 1, leaf(38, 8, G.non, G.nhat))) + part('gat', 50, 50, at(50, 50, 1, 1, leaf(47, 4.6, '#D6EAB8', G.non)))
  + part('gat', 56, 108, at(71, 98, 0, 1, ring(5, 0, 14, 7.6, '#FFFFFF', -0.05).replace('<g ', '<g stroke="#D9E5CF" stroke-width=".8" ') + dot(0, 0, 4.4, '#FFC93D') + seeds(8, 4.4, 0.8, '#DD8F1C')))
// Nha đam
const aloe = (l, w, bend, a, b) => {
  const tip = [bend, -l]
  let teeth = ''
  for (let i = 1; i < 6; i++) teeth += `<ellipse cx="${n(bend * (i / 6) ** 1.8 + (i % 2 ? -1 : 1) * w * 0.22)}" cy="${n(-l * i / 6)}" rx="1.1" ry="2.1"/>`
  return `<path d="M${n(-w)} 0C${n(-w * 1.05)} ${n(-l * 0.5)} ${n(bend * 0.4 - w * 0.5)} ${n(-l * 0.8)} ${tip.map(n).join(' ')}C${n(bend * 0.5 + w * 0.9)} ${n(-l * 0.74)} ${n(w * 1.05)} ${n(-l * 0.45)} ${n(w)} 0Z" fill="${a}"/><path d="M${n(w * 0.1)} 0C${n(w * 0.2)} ${n(-l * 0.5)} ${n(bend * 0.5)} ${n(-l * 0.75)} ${tip.map(n).join(' ')}C${n(bend * 0.5 + w * 0.9)} ${n(-l * 0.74)} ${n(w * 1.05)} ${n(-l * 0.45)} ${n(w)} 0Z" fill="${b}"/><g fill="#DDEFCB">${teeth}</g>`
}
S['nha-dam'] = part('la', 42, 140, at(42, 140, -34, 1, aloe(84, 8, -10, G.vua, G.dam))) + part('la', 58, 140, at(58, 140, 34, 1, aloe(84, 8, 10, G.vua, G.dam))) + part('la', 45, 140, at(45, 140, -16, 1, aloe(112, 9, -8, '#6FAF77', G.vua))) + part('la', 56, 140, at(56, 140, 17, 1, aloe(108, 9, 9, '#6FAF77', G.vua))) + part('la', 50, 140, at(50, 140, 1, 1, aloe(122, 9.5, 3, G.nhat, '#6FAF77')))
// Rau má: lá tròn khuyết, gân toả
const cent = (r, a, b) => {
  let v = ''
  for (let i = -3; i <= 3; i++) v += `M0 0L${n(Math.sin(i * 0.75) * r * 0.78)} ${n(-Math.cos(i * 0.75) * r * 0.78)}`
  return `<path d="M0 ${n(r * 0.12)}C${n(r * 0.3)} ${n(r * 1.05)} ${n(r * 1.15)} ${n(r * 0.75)} ${n(r * 1.02)} ${n(-r * 0.1)}C${n(r * 0.95)} ${n(-r * 0.85)} ${n(r * 0.45)} ${n(-r)} 0 ${n(-r * 0.97)}C${n(-r * 0.45)} ${n(-r)} ${n(-r * 0.95)} ${n(-r * 0.85)} ${n(-r * 1.02)} ${n(-r * 0.1)}C${n(-r * 1.15)} ${n(r * 0.75)} ${n(-r * 0.3)} ${n(r * 1.05)} 0 ${n(r * 0.12)}Z" fill="${a}"/>${line(v, b, 1.2)}`
}
S['rau-ma'] = line('M50 140C46 112 38 96 32 84M50 140C54 110 64 92 72 72M50 140C50 100 48 70 46 40', G.vua, 2.4) + part('gat', 32, 86, at(27, 80, -28, 1, cent(20, G.vua, G.non))) + part('gat', 72, 74, at(76, 68, 24, 1, cent(22, '#6FAF77', G.non))) + part('gat', 46, 42, at(45, 34, -4, 1, cent(27, G.nhat, '#E3F0D4'))) + at(62, 112, 60, 1, cent(12, G.nhat, '#E3F0D4'))
// Cam: quả, lát cắt và hoa cam
const slice = (r) => dot(0, 0, r, '#FF9A2B') + dot(0, 0, r * 0.88, '#FFF1D6') + ring(9, 0, r * 0.8, r * 0.27, '#FFB347', -0.02) + dot(0, 0, r * 0.1, '#FFF1D6')
S['cam'] = line('M50 140C52 112 48 80 50 40', '#6B5A3A', 3) + pair(112, 34, 11, G.vua, G.dam, 58) + pair(66, 36, 11, G.vua, G.dam, 62) + at(50, 44, 8, 1, leaf(38, 10, G.nhat, G.vua)) + part('du', 42, 30, at(35, 48, 0, 1, dot(0, 0, 19, '#FF8A1F') + `<path d="M-13 -7A15 15 0 0 1 -2 -14" fill="none" stroke="#FFC078" stroke-width="3" stroke-linecap="round"/>`)) + part('du', 60, 60, at(68, 78, 12, 1, slice(19)))
  + part('gat', 56, 44, at(66, 34, 0, 1, ring(5, 10, 14, 5, '#FFFFFF', 0.12).replace('<g ', '<g stroke="#F0DCCB" stroke-width=".8" ') + dot(0, 0, 3.6, '#FFC93D')))
// Dừa: tàu lá và nửa quả
const frond = (l, bend) => {
  let s = line(`M0 0Q${n(bend * 0.2)} ${n(-l * 0.7)} ${n(bend)} ${n(-l)}`, G.dam, 2.2)
  for (let i = 2; i <= 11; i++) {
    const t = i / 11, x = 2 * (1 - t) * t * bend * 0.2 + t * t * bend, y = -(2 * (1 - t) * t * l * 0.7 + t * t * l), len = 30 * Math.sin(Math.PI * (0.18 + t * 0.72))
    s += at(x, y, -58 + t * 26, 1, `<path d="${petalPath(len, 2.7, 0.4)}" fill="${G.vua}"/>`) + at(x, y, 58 - t * 26 + (bend > 0 ? 14 : -14) * t, 1, `<path d="${petalPath(len, 2.7, 0.4)}" fill="${G.nhat}"/>`)
  }
  return s
}
S['dua'] = part('la', 50, 140, at(50, 140, -20, 1, frond(108, -20))) + part('la', 50, 140, at(50, 140, 20, 1, frond(106, 20))) + part('la', 50, 140, at(50, 140, 0, 1, frond(124, 4)))
// Ô liu
const twig = (count, l, w, a, b, l0 = 128) => {
  let s = ''
  for (let i = 0; i < count; i++) s += pair(l0 - i * (92 / count), l * (1 - i * 0.05), w, a, b, 54 - i * 3)
  return s
}
S['o-liu'] = line('M50 140C48 108 53 72 50 26', '#7A6A4A', 2.6) + twig(5, 32, 5.6, '#8DB08B', '#5C8A66') + at(50, 34, 0, 1, leaf(28, 5, '#8DB08B', '#5C8A66')) + [[36, 96, '#6B4C7D'], [64, 78, '#8C9A3C'], [38, 62, '#8C9A3C'], [63, 46, '#6B4C7D']].map(([x, y, c]) => part('du', x + (x < 50 ? 6 : -6), y - 9, `<ellipse cx="${x}" cy="${y}" rx="6.6" ry="8.6" fill="${c}"/><ellipse cx="${x - 2}" cy="${y - 3}" rx="1.6" ry="2.6" fill="#fff" opacity=".45"/>`)).join('')
// Ca cao: quả và lá lớn
const pod = `<path d="M0 -28C15 -26 17 10 0 28C-17 10 -15 -26 0 -28Z" fill="#B9562B"/><path d="M0 -28C5 -20 6 10 0 28C-6 10 -5 -20 0 -28Z" fill="#DD8147"/>${line('M8.5 -20C12 -8 10 8 4 20M-8.5 -20C-12 -8 -10 8 -4 20', '#8C3B1A', 1.3)}`
S['ca-cao'] = line('M50 140C52 110 47 70 50 34', '#6B4A3A', 3.4) + at(50, 112, -62, 1, leaf(44, 14, G.vua, G.dam)) + at(50, 98, 62, 1, leaf(42, 13, G.vua, G.dam)) + at(50, 46, -52, 1, leaf(42, 13, G.nhat, G.vua)) + at(50, 42, 46, 1, leaf(44, 13, G.nhat, G.vua)) + at(50, 42, -4, 1, leaf(38, 11, G.non, G.nhat)) + part('du', 40, 54, at(33, 80, 12, 1, pod)) + part('du', 62, 50, at(69, 72, -14, 0.82, pod))
// Cà phê: chùm quả đỏ
const berries = (x, y) => [[-6, 0, '#D6324A'], [5, -3, '#E8546A'], [0, 7, '#B71F3A'], [9, 6, '#D6324A']].map(([a, b, c]) => dot(x + a, y + b, 5.6, c) + dot(x + a - 1.6, y + b - 1.8, 1.3, '#FFC4CC')).join('')
S['ca-phe'] = line('M50 140C49 108 52 70 50 28', '#6B4A3A', 3) + pair(116, 36, 11, G.vua, G.dam, 64) + pair(84, 38, 11, G.vua, G.dam, 62) + pair(52, 34, 10, G.nhat, G.vua, 54) + at(50, 34, 0, 1, leaf(30, 8, G.non, G.nhat)) + part('du', 49, 98, berries(44, 106)) + part('du', 51, 68, berries(54, 76)) + part('du', 50, 40, berries(46, 48))
// Hoa mơ, hoa hạnh nhân trên cành
const plum = (s, c = '#FFD3E0', d = '#F6A3BF') => ring(5, 0, 15 * s, 8.6 * s, c, -0.1) + ring(5, 0, 8 * s, 2.4 * s, d, 0.2) + dot(0, 0, 2.6 * s, '#D8386F') + seeds(7, 5 * s, 0.9, '#FFC13D')
S['hoa-mo'] = line('M50 140C54 112 40 92 46 66C50 48 60 38 58 14M45 92C34 80 28 72 24 58M47 62C60 60 70 54 78 44', '#7A4B45', 3) + at(43, 104, 62, 1, leaf(22, 7, G.nhat, G.vua)) + at(50, 122, -60, 1, leaf(24, 7, G.nhat, G.vua)) + part('gat', 56, 40, at(56, 28, 0, 1, plum(1.25))) + part('gat', 28, 66, at(24, 54, 20, 1, plum(1.1))) + part('gat', 74, 52, at(80, 46, -12, 1, plum(0.95))) + part('gat', 45, 84, at(44, 78, 34, 1, plum(0.9))) + dot(62, 58, 4, '#F6A3BF') + dot(34, 72, 3.4, '#F6A3BF') + dot(59, 8, 3.6, '#F6A3BF')
// Sả
S['sa'] = [[-26, 104, G.vua], [24, 106, G.vua], [-13, 126, '#6FAF77'], [14, 122, '#6FAF77'], [-38, 78, G.nhat], [38, 82, G.nhat], [1, 134, G.nhat]].map(([a, l, c]) => part('la', 50, 140, at(50, 140, a, 1, `<path d="M-3.2 0C-4 ${-l * 0.5} ${a / 4 - 2} ${-l * 0.8} ${n(a / 1.6)} ${-l}C${n(a / 3 + 3)} ${-l * 0.72} 4 ${-l * 0.45} 3.2 0Z" fill="${c}"/>`))).join('')
// Hoa cây phỉ: cánh vàng như dải ruy băng
const phi = Array.from({ length: 9 }, (_, i) => at(0, 0, i * 40, 1, `<path d="M-1.6 0C-4 -8 3 -12 -.6 -19L2.6 -19.4C5.4 -12 -1 -8 1.6 0Z" fill="${i % 2 ? '#FFCB3B' : '#F4A71B'}"/>`)).join('') + dot(0, 0, 4, '#A3283F')
S['hoa-phi'] = line('M50 140C46 112 56 86 49 58C46 44 52 32 50 20M50 96C62 86 70 78 76 66M51 74C40 66 32 58 28 48', '#7A5A45', 3) + at(50, 116, -58, 1, leaf(28, 11, G.vua, G.dam)) + at(52, 108, 64, 1, leaf(26, 10, G.vua, G.dam)) + part('gat', 50, 34, at(50, 22, 0, 1, phi)) + part('gat', 30, 54, at(26, 46, 18, 1, phi)) + part('gat', 74, 70, at(77, 62, 30, 1, phi)) + part('gat', 51, 78, at(51, 70, 8, 0.8, phi))
// Bông lúa
const ear = (bend) => {
  let s = line(`M0 0C0 -60 ${n(bend * 0.1)} -100 ${n(bend)} -106`, '#A9A24A', 2)
  for (let i = 0; i < 11; i++) {
    const t = 0.5 + i * 0.05, u = 1 - t
    const x = 3 * u * t * t * bend * 0.1 + t ** 3 * bend, y = 3 * u * u * t * -60 + 3 * u * t * t * -100 + t ** 3 * -106
    s += at(x, y, (i % 2 ? 38 : -30) + bend * t * 1.2, 1, `<path d="${petalPath(13, 3.4, 0.3)}" fill="${i % 3 ? '#E3A928' : '#C98516'}"/>`)
  }
  return s
}
S['lua'] = part('la', 50, 140, at(50, 140, -9, 1, ear(-30))) + part('la', 50, 140, at(50, 140, 9, 1, ear(30))) + part('la', 50, 140, at(50, 140, 0, 1, ear(8))) + part('la', 50, 140, at(50, 140, -32, 1, leaf(76, 5, G.nhat, G.vua))) + part('la', 50, 140, at(50, 140, 34, 1, leaf(70, 5, G.nhat, G.vua)))
// Cành hạt: jojoba, hạt mỡ, argan, thầu dầu...
const nut = `<ellipse rx="10" ry="12.5" fill="#A5673A"/><path d="M-10 -1C-10 -9 -4 -12.5 0 -12.5C4 -12.5 10 -9 10 -1C4 -4 -4 -4 -10 -1Z" fill="#7B9E55"/><ellipse cx="-4" cy="4" rx="1.9" ry="4" fill="#DDA373"/>`
S['canh-hat'] = line('M50 140C52 110 47 74 50 28', '#7A6A4A', 3) + pair(116, 36, 12, G.vua, G.dam, 60) + pair(84, 36, 12, '#6FAF77', G.vua, 56) + pair(54, 32, 11, G.nhat, '#6FAF77', 48) + at(50, 36, 0, 1, leaf(32, 9, G.non, G.nhat)) + part('du', 41, 60, at(37, 74, 12, 1, nut)) + part('du', 60, 46, at(64, 58, -14, 0.9, nut)) + part('du', 57, 88, at(60, 100, -8, 0.85, nut))
// Quả bơ
S['qua-bo'] = line('M50 140C49 108 53 70 50 30', '#7A6A4A', 3) + pair(114, 38, 12, G.vua, G.dam, 60) + pair(60, 38, 12, '#6FAF77', G.vua, 58) + at(50, 40, 0, 1, leaf(38, 11, G.nhat, '#6FAF77'))
  + part('du', 43, 48, at(36, 74, 14, 1, `<path d="M0 -25C8 -25 10 -12 15 -2C22 14 12 26 0 26C-12 26 -22 14 -15 -2C-10 -12 -8 -25 0 -25Z" fill="#3E6B3F"/><path d="M0 -21C6 -21 8 -10 12 0C17 13 10 22 0 22C-10 22 -17 13 -12 0C-8 -10 -6 -21 0 -21Z" fill="#E6EDA0"/><circle cy="8" r="8.4" fill="#9A5A34"/><circle cx="-2.6" cy="5" r="2.2" fill="#D19A6C"/>`))
// Xoài
S['xoai'] = line('M50 140C49 108 53 70 50 26', '#7A6A4A', 3) + pair(112, 44, 9, G.vua, G.dam, 58) + pair(56, 44, 9, '#6FAF77', G.vua, 56) + at(50, 40, 0, 1, leaf(40, 8, G.nhat, '#6FAF77'))
  + part('du', 42, 56, at(35, 80, 16, 1, `<path d="M-2 -24C14 -24 20 -4 14 12C9 26 -8 28 -15 14C-22 0 -14 -24 -2 -24Z" fill="#FFB62E"/><path d="M-2 -24C14 -24 20 -4 14 12C16 -2 8 -18 -2 -24Z" fill="#F2714A"/><path d="M-12 4C-13 -4 -10 -12 -5 -16" fill="none" stroke="#FFE19A" stroke-width="3" stroke-linecap="round"/>`))
// Lá thơm: bạc hà, tràm trà, hương thảo...
S['la-thom'] = line('M50 140C48 108 52 70 50 24', G.vua, 2.8) + pair(120, 34, 14, G.vua, G.dam, 64) + pair(92, 34, 14, '#6FAF77', G.vua, 60) + part('gat', 50, 74, pair(66, 29, 12, G.nhat, '#6FAF77', 56) + pair(44, 23, 9, G.non, G.nhat, 46) + at(50, 32, 0, 1, leaf(22, 7, '#D6EAB8', G.non)))
// Mật ong: bánh tổ và con ong
const hex = (x, y, c) => `<path d="M${x} ${y - 13}l11.3 6.5v13l-11.3 6.5l-11.3 -6.5v-13Z" fill="${c}"/>`
S['mat-ong'] = line('M50 140C50 118 49 108 50 96', '#B5792A', 3) + hex(38, 52, '#FFC53D') + hex(62, 52, '#F7A823') + hex(26, 73, '#F7A823') + hex(50, 73, '#FFD66B') + hex(74, 73, '#FFC53D') + hex(38, 94, '#FFD66B') + hex(62, 94, '#F7A823') + hex(50, 31, '#FFD66B')
  + part('bay', 74, 24, at(74, 24, 24, 1, `<ellipse cx="-3" cy="-9" rx="5" ry="9" fill="#fff" opacity=".9" transform="rotate(-24)"/><ellipse cx="4" cy="-9" rx="5" ry="9" fill="#fff" opacity=".9" transform="rotate(16)"/><ellipse rx="11" ry="7.4" fill="#FFC53D"/>${line('M-3.5 -6.4V6.4M2.5 -6.8V6.8', '#4A2413', 3)}${dot(9.5, -1.4, 1.5, '#4A2413')}`))
// Hoa nhài
S['hoa-nhai'] = line('M50 140C52 112 46 84 50 46', G.vua, 2.6) + pair(112, 30, 11, G.vua, G.dam, 60) + pair(80, 30, 11, G.vua, G.dam, 58) + line('M50 76C60 68 68 62 74 54', G.vua, 2)
  + [[46, 34, 1.25], [76, 50, 0.95], [28, 60, 0.8]].map(([x, y, s]) => part('gat', x + (50 - x) * 0.2, y + 14 * s, at(x, y, 12, s, ring(7, 0, 19, 6.2, '#FFFFFF', 0.22).replace('<g ', '<g stroke="#EBD5E0" stroke-width=".8" ') + dot(0, 0, 3.2, '#FFD257')))).join('')
// Hoa sen, nụ sen, lá sen: hình của trang
const lotus = (k = 1) => [[-74, 32, 9.5, '#F7A3C2'], [74, 32, 9.5, '#F7A3C2'], [-52, 38, 11, '#F27BA9'], [52, 38, 11, '#F27BA9'], [-28, 42, 12, '#F9B4CD'], [28, 42, 12, '#F9B4CD'], [0, 45, 13, '#FFD3E1'], [-42, 27, 9, '#FFC4D7'], [42, 27, 9, '#FFC4D7'], [-15, 31, 10, '#F48DB4'], [15, 31, 10, '#F48DB4'], [0, 27, 9, '#FFE3EC']]
  .map(([r, l, w, c]) => at(0, 0, r, 1, petal(l * k, w * k, c, 0.3))).join('')
S['hoa-sen'] = line('M50 140C47 112 53 90 50 60', G.vua, 3.2) + part('gat', 50, 72, at(50, 62, 0, 1, lotus(1.12)) + `<path d="M39 61C39 54 61 54 61 61C59 68 41 68 39 61Z" fill="#F4B63A"/>${[42.5, 47.5, 52.5, 57.5].map((x) => dot(x, 60, 1.3, '#A3661A')).join('')}`)
S['nu-sen'] = line('M50 140C47 110 53 88 50 62', G.vua, 3.2) + part('gat', 50, 68, at(50, 66, 0, 1, petal(50, 15, '#F48DB4', 0.3)) + at(50, 66, -14, 1, petal(46, 11, '#F9B4CD', 0.3)) + at(50, 66, 14, 1, petal(46, 11, '#E8679A', 0.3)) + at(50, 66, 0, 1, petal(38, 8, '#FFD3E1', 0.3)) + at(50, 67, -46, 1, petal(17, 6, G.vua, 0.3)) + at(50, 67, 46, 1, petal(17, 6, G.vua, 0.3)) + line('M50 122C40 112 32 108 24 104', G.vua, 2.2) + `<path d="M24 106C8 108 0 98 4 90C14 84 34 86 40 94C40 102 34 105 24 106Z" fill="#6FAF77"/>${line('M24 104C16 100 10 96 7 92M24 104C22 98 20 92 18 88M24 104C28 98 32 94 34 90', G.non, 1.1)}`)
// Bông sen một màu, chìm sau đầu trang và chân trang
S['sen-nen'] = `<g fill="currentColor">${[[-84, 58, 13, 0.35], [84, 58, 13, 0.35], [-63, 70, 16, 0.45], [63, 70, 16, 0.45], [-42, 80, 18, 0.55], [42, 80, 18, 0.55], [-21, 88, 19, 0.65], [21, 88, 19, 0.65], [0, 94, 20, 0.8]].map(([r, l, w, o]) => at(50, 128, r, 1, `<path d="${petalPath(l, w, 0.3)}" opacity="${o}"/>`)).join('')}</g>`
// Không có cây nào: bọt nước
S['bot-nuoc'] = [[30, 92, 13], [66, 74, 18], [42, 46, 11], [74, 32, 8], [54, 108, 8], [24, 58, 6], [54, 22, 5], [82, 104, 6]].map(([x, y, r], i) => part('noi', x, y, `<circle cx="${x}" cy="${y}" r="${r}" fill="${['#9CCDEE', '#BBDFF5', '#7FBCE8'][i % 3]}" opacity=".85"/><path d="M${n(x - r * 0.62)} ${n(y - r * 0.1)}A${n(r * 0.64)} ${n(r * 0.64)} 0 0 1 ${n(x - r * 0.05)} ${n(y - r * 0.64)}" fill="none" stroke="#fff" stroke-width="${n(Math.max(1.2, r * 0.13))}" stroke-linecap="round"/>`)).join('')

const symbol = (id, body) => `<symbol id="${id}" viewBox="0 0 100 140" overflow="visible">${body}</symbol>`
const file = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url))
const svg = (symbols) => `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join('\n')}</svg>\n`
const whole = (body) => body.replace(PART, '$4')
const out = svg(Object.entries(S).map(([id, body]) => symbol(id, whole(body))))
writeFileSync(file('public/hoa.svg'), out)
// Hình động: thân và từng bộ phận là các hình riêng
const parts = Object.fromEntries(Object.entries(S).map(([id, body]) => [id, [...body.matchAll(PART)]]).filter(([, p]) => p.length))
const moving = svg(Object.keys(parts).flatMap((id) => [symbol(`${id}-0`, S[id].replace(PART, '')), ...parts[id].map((p, i) => symbol(`${id}-${i + 1}`, p[4]))]))
writeFileSync(file('public/hoa-dong.svg'), moving)
writeFileSync(file('lib/plant-parts.ts'), `// Tệp do scripts/build-hoa.mjs ghi ra, đừng sửa tay
/** Các bộ phận cử động riêng của mỗi cây: kiểu cử động và khớp nối trong khung 100 × 140 */
export const PLANT_PARTS: Record<string, [kind: 'gat' | 'du' | 'la' | 'noi' | 'bay', x: number, y: number][]> = {
${Object.entries(parts).map(([id, list]) => `  '${id}': [${list.map(([, kind, x, y]) => `['${kind}', ${x}, ${y}]`).join(', ')}],`).join('\n')}
}
`)
// Bản rời cho CSS (app/globals.css, .empty-state): trạng thái trống là nụ sen chưa nở
writeFileSync(file('public/nu-sen.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140">${whole(S['nu-sen'])}</svg>\n`)
console.log(`${Object.keys(S).length} hình, ${(out.length / 1024).toFixed(1)} KB, hình động ${(moving.length / 1024).toFixed(1)} KB: ${Object.keys(S).join(' ')}`)
