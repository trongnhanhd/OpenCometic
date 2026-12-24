/** Khung chờ cùng dáng với thẻ công thức, hiện trong lúc máy chủ trả danh sách */
export default function LibrarySkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status">
      <span className="sr-only">Đang tải công thức…</span>
      <div className="card-grid" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="card recipe-tile skel-tile">
            <div className="tile-head">
              <span className="skel skel-icon" />
              <div><span className="skel skel-title" /><span className="skel skel-meta" /></div>
            </div>
            <div><span className="skel" /><span className="skel skel-short" /></div>
            <span className="skel skel-chip" />
            <div className="tile-foot"><span className="skel skel-meta" /><span className="skel skel-btn" /></div>
          </div>
        ))}
      </div>
    </div>
  )
}
