// Logo Open Cosmetic (vẽ lại bằng SVG từ file thiết kế): vòng chữ C, giọt nước, mạch AI và ngôi sao cam san hô.
// Dùng chung cho logo trên trang (màu theo biến CSS, đổi theo chế độ sáng / tối) và icon ứng dụng (màu cố định).

export const LOGO_PATHS = {
  ring: 'M78 41.68H89.13A40 40 0 1 0 89.13 58.32H78',
  inner: 'M44.62 19.47A31 31 0 0 0 26.96 70.74 M32.67 75.7A31 31 0 0 0 73.75 69.93 M78.74 38.39A31 31 0 0 0 60.6 20.87',
  slash: 'M72 28L63.5 37.5 M36.5 63.5L29 72',
  drop: 'M50 21C50 21 64.5 37 64.5 54.5A14.5 14.5 0 0 1 35.5 54.5C35.5 37 50 21 50 21Z',
  dropArc: 'M41.77 51.25A9.5 9.5 0 0 0 48.68 65.41',
  spine: 'M52.5 34V69',
  branches: 'M52.5 41L56.5 37.5 M52.5 47.5L57 45.5H61 M52.5 53H60 M52.5 58.5L57 61H62 M52.5 64L56 66.5',
  star: 'M45 44.5L46.9 51.1L53.5 53L46.9 54.9L45 61.5L43.1 54.9L36.5 53L43.1 51.1Z',
}
export const LOGO_NODES: [number, number][] = [[56.5, 37.5], [61, 45.5], [60, 53], [62, 61], [56, 66.5]]

export type LogoColors = { ring: string; mint: string; circuit: string; star: string; bg: string }
export const LOGO_LIGHT: LogoColors = { ring: '#0B9A76', mint: '#5FEFC5', circuit: '#0B9A76', star: '#F25C3B', bg: '#FFFFFF' }
export const LOGO_DARK: LogoColors = { ring: '#3EE89A', mint: '#2DD4C0', circuit: '#3EDEB2', star: '#F25C3B', bg: '#0F1512' }
/** Màu theo biến CSS (xem .logo-svg trong globals.css) */
export const LOGO_CSS: LogoColors = { ring: 'var(--logo-ring)', mint: 'var(--logo-mint)', circuit: 'var(--logo-circuit)', star: 'var(--logo-star)', bg: 'var(--logo-bg)' }

export function LogoSvg({ size, colors = LOGO_CSS, className, title }: { size: number | string; colors?: LogoColors; className?: string; title?: string }) {
  const c = colors
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d={LOGO_PATHS.ring} fill="none" stroke={c.ring} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={LOGO_PATHS.inner} fill="none" stroke={c.mint} strokeWidth={3.2} strokeLinecap="round" />
      <path d={LOGO_PATHS.slash} fill="none" stroke={c.mint} strokeWidth={1.6} strokeLinecap="round" />
      <path d={LOGO_PATHS.drop} fill="none" stroke={c.ring} strokeWidth={3} strokeLinejoin="round" />
      <path d={LOGO_PATHS.dropArc} fill="none" stroke={c.mint} strokeWidth={2.4} strokeLinecap="round" />
      <path d={LOGO_PATHS.spine} fill="none" stroke={c.circuit} strokeWidth={1.3} strokeLinecap="round" />
      <path d={LOGO_PATHS.branches} fill="none" stroke={c.circuit} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
      {LOGO_NODES.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={1.7} fill={c.bg} stroke={c.circuit} strokeWidth={1.3} />
      ))}
      <path d={LOGO_PATHS.star} fill={c.star} />
    </svg>
  )
}

/** Icon ứng dụng / ảnh chia sẻ: logo trên nền trắng ngà của bộ nhận diện */
export function BrandMark({ size, rounded, dark }: { size: number; rounded: boolean; dark?: boolean }) {
  const s = size
  return (
    <div style={{ width: s, height: s, display: 'flex', alignItems: 'center', justifyContent: 'center', background: dark ? '#0F1512' : '#FFFFFF', borderRadius: rounded ? s * 0.22 : 0 }}>
      <LogoSvg size={s * 0.86} colors={dark ? LOGO_DARK : LOGO_LIGHT} />
    </div>
  )
}
