/* eslint-disable @next/next/no-img-element -- ảnh chia sẻ vẽ bằng next/og, không dùng được next/image */

/** Luống hoa mọc từ cạnh dưới, góc phải của ảnh chia sẻ */
export default function OgBed({ plants, height = 420 }: { plants: string[]; height?: number }) {
  const n = plants.length
  return (
    <div style={{ position: 'absolute', right: 28, bottom: 0, display: 'flex', alignItems: 'flex-end' }}>
      {plants.map((src, i) => {
        // Cây ở giữa cao nhất, hai bên thấp dần
        const h = Math.round(height * (n === 1 || (n === 2 ? i === 0 : i === 1) ? 1 : 0.78))
        return <img key={i} src={src} alt="" width={Math.round(h * 0.886)} height={h} style={{ marginLeft: i ? -Math.round(h * 0.42) : 0 }} />
      })}
    </div>
  )
}
