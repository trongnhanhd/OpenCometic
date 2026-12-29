import Link from '@/components/Link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import LabelPaste from '@/components/analyze/LabelPaste'
import { scoreClass } from '@/components/analyze/Overview'
import { cardVerdict, sharePath } from '@/lib/label-card'
import { loadLabelShare } from '@/lib/label-share-load'
import { skinVerdict } from '@/lib/lab'
import { SKIN_TYPE, label } from '@/lib/labels'
import { verdictClass } from '@/lib/skin'
import { getViewer } from '@/lib/supabase/server'

type Props = { params: Promise<{ code: string }> }
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params
  const c = await loadLabelShare(code)
  if (!c) return { title: 'Liên kết không còn mở được', robots: { index: false } }
  const title = `Kết quả phân tích ${c.total} thành phần mỹ phẩm`
  const description = `${c.score === null ? cardVerdict(c) : `Điểm an toàn tham khảo ${c.score}/100, ${cardVerdict(c).toLowerCase()}`}. Dán nhãn của bạn để xem kết quả riêng.`
  // Mỗi bản tóm tắt chỉ có ý nghĩa với người nhận liên kết, không cần lên Google
  return { title, description, robots: { index: false, follow: true }, openGraph: { siteName: 'OpenCosmetic', locale: 'vi_VN', type: 'website', url: sharePath(code), title, description }, twitter: { card: 'summary_large_image', title, description } }
}

/** Bản tóm tắt kết quả mở từ liên kết chia sẻ. Ai cũng xem được; kết quả đầy đủ từng chất chỉ có ở tài khoản của người đã phân tích. */
export default async function SharedLabelPage({ params }: Props) {
  const [c, { user }] = await Promise.all([loadLabelShare((await params).code), getViewer()])
  if (!c) notFound()
  const skin = Object.entries(c.skin).sort((a, b) => b[1] - a[1])
  const facts = [
    c.banned ? `${c.banned} cảnh báo chất cấm` : 'Không thấy chất cấm',
    c.allergens ? `${c.allergens} chất có thể gây dị ứng` : 'Không thấy chất dễ gây dị ứng',
    c.notable ? `${c.notable} chất đáng chú ý` : '',
  ].filter(Boolean)
  return (
    <>
      <header className="page-head">
        <h1>Kết quả phân tích một bảng thành phần</h1>
        <p className="lead">Bản tóm tắt do một người dùng OpenCosmetic gửi cho bạn. Nhãn có {c.total} thành phần, {c.known === c.total ? 'nhận ra được tất cả' : `nhận ra được ${c.known}`}.</p>
      </header>
      <div className="ov-grid shared-label">
        <section className="card ov-card" aria-labelledby="diem">
          <h2 id="diem">Điểm an toàn tham khảo</h2>
          <div className="ov-score">
            <span className={`fit-big ${c.score === null ? 'muted' : scoreClass(c.score)}`}>{c.score ?? '–'}</span>
            <span className="small"><span className="muted">/100</span><br /><strong>{cardVerdict(c)}</strong></span>
          </div>
          <div className="fit-bar ov-bar" aria-hidden="true"><span className={scoreClass(c.score ?? 0)} style={{ width: `${c.score ?? 0}%` }} /></div>
          <ul className="small m-0">{facts.map((f) => <li key={f}>{f}</li>)}</ul>
          <p className="small muted m-0">Chỉ tính từ tên ghi trên nhãn, không thay cho kết quả kiểm nghiệm sản phẩm.</p>
        </section>
        <section className="card ov-card" aria-labelledby="hop-da">
          <h2 id="hop-da">Độ phù hợp với loại da</h2>
          {skin.length ? (
            <ul className="shared-skin">
              {skin.map(([k, n]) => (
                <li key={k}>
                  <span>{label(SKIN_TYPE, k)}</span>
                  <span className="fit-bar" aria-hidden="true"><span className={verdictClass(n)} style={{ width: `${n}%` }} /></span>
                  <span className="fit-score">{n}</span>
                  <span className={`fit-verdict ${verdictClass(n)}`}>{skinVerdict(n)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="small muted m-0">Chưa nhận ra chất nào trong thư viện nên chưa chấm được.</p>}
        </section>
      </div>
      {c.keys.length > 0 && (
        <section aria-labelledby="noi-bat">
          <h2 id="noi-bat">Chất nổi bật</h2>
          <div className="chips">{c.keys.map((k) => <Link key={k.id} className="chip" href={`/ingredients/${k.id}`} prefetch={false}>{k.name}</Link>)}</div>
        </section>
      )}
      <section className="card shared-try" aria-labelledby="nhan-cua-ban">
        <h2 id="nhan-cua-ban">Nhãn của bạn thì sao?</h2>
        <p className="m-0">Dán bảng thành phần món bạn đang dùng để xem từng chất làm gì, chất nào cần chú ý và công thức tự làm tương tự.</p>
        <LabelPaste guest={!user} />
      </section>
    </>
  )
}
