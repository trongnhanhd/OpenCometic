import Link from 'next/link'
import AdCheck from '@/components/analyze/AdCheck'
import ReadMore from '@/components/blog/ReadMore'
import { AD_DUTIES, AD_MUST, AD_PATH, AD_SOURCES, type AdRule } from '@/lib/ad-check'
import { postBySlug } from '@/lib/blog'
import { sharedCache } from '@/lib/shared-cache'
import { createPublicClient, getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Soát lời quảng cáo mỹ phẩm trước khi đăng',
  description: 'Dán bài đăng hoặc lời thoại video, trang chỉ ra câu viết như thuốc, câu cần bằng chứng và gợi ý cách viết lại. Dành cho KOL, KOC, spa và người bán.',
  alternates: { canonical: AD_PATH },
}

/** Quy tắc giống nhau với mọi người xem nên đọc chung */
const loadRules = sharedCache(async (): Promise<AdRule[]> => {
  const { data, error } = await createPublicClient().from('claim_rules').select('id, kind, pattern, severity, message_vi, fix_vi')
    .eq('active', true).in('kind', ['drug', 'needs_evidence']).order('position')
  if (error || !data?.length) throw new Error(`Không đọc được quy tắc quảng cáo: ${error?.message ?? 'danh sách rỗng'}`)
  return data as AdRule[]
}, ['ad-rules'], { revalidate: 3600 })

const NEXT = ['ban-my-pham-handmade-can-giay-to-gi', 'hoat-chat-cho-spa', 'chat-bi-cam-gioi-han-trong-my-pham-2026'].flatMap((s) => postBySlug(s) ?? [])

export default async function AdPage() {
  const [{ user }, rules] = await Promise.all([getViewer(), loadRules()])
  return (
    <>
      <header className="page-head">
        <h1>Soát lời quảng cáo mỹ phẩm</h1>
        <p className="lead">Dán bài bạn định đăng. Trang tìm câu viết như thuốc, câu cần bằng chứng và gợi ý cách viết lại.</p>
      </header>
      <AdCheck rules={rules} loggedIn={!!user} />

      <div className="course-fair">
        <section aria-labelledby="nguoi-gioi-thieu">
          <h2 id="nguoi-gioi-thieu">Người giới thiệu phải làm gì</h2>
          <ul>{AD_DUTIES.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
        <section aria-labelledby="bai-quang-cao">
          <h2 id="bai-quang-cao">Bài quảng cáo phải thế nào</h2>
          <ul>{AD_MUST.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      </div>
      <p className="small muted">
        Tóm tắt từ {AD_SOURCES.map((s, i) => <span key={s.url}>{i > 0 && '; '}<a href={s.url} rel="noopener nofollow" target="_blank">{s.label}</a></span>)}. Đây là thông tin tham khảo, không phải tư vấn pháp lý.
      </p>
      <p>Muốn hiểu sản phẩm trước khi viết thì <Link href="/giai-ma-nhan">phân tích bảng thành phần</Link> của nó.</p>
      <ReadMore posts={NEXT} title="Đọc thêm trước khi nhận quảng cáo" />
    </>
  )
}
