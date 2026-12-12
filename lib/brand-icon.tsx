// Biểu tượng ứng dụng: bình thí nghiệm trắng trên nền xanh chủ đạo, chấm cam san hô (giống logo trên menu)
export function BrandMark({ size, rounded }: { size: number; rounded: boolean }) {
  const s = size
  return (
    <div style={{ width: s, height: s, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#006B4E', borderRadius: rounded ? s * 0.22 : 0, position: 'relative' }}>
      <svg width={s * 0.6} height={s * 0.6} viewBox="0 0 24 24" fill="none">
        <path d="M9 3h6M10 3v6.2L4.6 18.3A1.8 1.8 0 0 0 6.2 21h11.6a1.8 1.8 0 0 0 1.6-2.7L14 9.2V3" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M7.2 15h9.6" stroke="#5FF9CA" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <div style={{ position: 'absolute', top: s * 0.16, right: s * 0.16, width: s * 0.14, height: s * 0.14, borderRadius: '50%', background: '#F25C3B' }} />
    </div>
  )
}
