import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import AudienceLinks from '@/components/AudienceLinks'
import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'
import Plant from '@/components/Plant'
import UseByCalc from '@/components/products/UseByCalc'
import { AD_DUTIES, AD_PATH, AD_SOURCES } from '@/lib/ad-check'
import { audienceBy, audienceHref, type Audience } from '@/lib/audience'
import { postBySlug, postHref } from '@/lib/blog'
import { minutes } from '@/lib/blog/markup'
import { lessonBySlug, lessonHref } from '@/lib/course'
import { vnToday } from '@/lib/reminders'
import { getViewer } from '@/lib/supabase/server'

type Params = { params: Promise<{ nhom: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const a = audienceBy((await params).nhom)
  return a ? { title: a.seo, description: a.desc, alternates: { canonical: audienceHref(a.slug) } } : {}
}

const PLANTS: Record<Audience['part'], string[]> = {
  'quang-cao': ['rau-ma', 'hoa-hong', 'cuc-la-ma'], 'tinh-han': ['oai-huong', 'la-thom', 'oai-huong'], 'rieng-cho-da': ['hoa-mo', 'cuc-kim-tien', 'hoa-mo'],
}

function AdPart() {
  return (
    <section className="aud-part" aria-labelledby="luat">
      <h2 id="luat">Bốn việc luật yêu cầu người giới thiệu sản phẩm</h2>
      <ol>{AD_DUTIES.map((x) => <li key={x}>{x}</li>)}</ol>
      <p className="small muted">
        Theo Luật Quảng cáo sửa đổi, hiệu lực từ 1/1/2026 (<a href={AD_SOURCES[0].url} rel="noopener nofollow" target="_blank">Tạp chí Luật sư Việt Nam</a>).
        Bài quảng cáo mỹ phẩm còn không được viết như thuốc và không được dùng tên, hình ảnh bác sĩ (<a href={AD_SOURCES[1].url} rel="noopener nofollow" target="_blank">Nghị định 342/2025, Điều 4</a>).
        Đây là thông tin tham khảo, không phải tư vấn pháp lý.
      </p>
      <p className="m-0"><Link className="btn secondary" href={AD_PATH}><Icon name="edit" /> Soát thử một bài</Link></p>
    </section>
  )
}

function UseByPart({ loggedIn }: { loggedIn: boolean }) {
  return (
    <section className="aud-part" aria-labelledby="tinh-han">
      <h2 id="tinh-han">Tính hạn thật của một lọ</h2>
      <UseByCalc today={vnToday()} loggedIn={loggedIn} />
      <ul>
        <li>Số tháng nằm trong hình hũ mở nắp ở mặt sau vỏ. 12M nghĩa là nên dùng xong trong 12 tháng kể từ ngày mở.</li>
        <li>Lọ có cả hạn in trên vỏ thì lấy ngày nào tới trước.</li>
        <li>Mascara nên thay sớm hơn. Theo <a href="https://www.fda.gov/cosmetics/cosmetics-labeling/shelf-life-and-expiration-dating-cosmetics" rel="noopener nofollow" target="_blank">FDA Hoa Kỳ</a>, nhà sản xuất thường khuyên bỏ sau hai tới bốn tháng.</li>
        <li>Lọ đổi mùi, đổi màu hoặc tách lớp thì ngừng dùng, dù còn hạn.</li>
      </ul>
      <p className="small muted">
        Quên hạn là chuyện thường: trong một khảo sát 1.000 người ở Ireland năm 2025, 60% nói sẵn sàng bỏ qua hạn dùng hoặc ký hiệu mở nắp, và chỉ 41% biết ký hiệu đó
        (<a href="https://www.hpra.ie/news-events/news/article/six-in-ten-irish-adults-use-cosmetics-beyond-their-expiry-or-recommended-shelf-life" rel="noopener nofollow" target="_blank">HPRA</a>).
      </p>
    </section>
  )
}

function OwnPart() {
  return (
    <section className="aud-part" aria-labelledby="rieng">
      <h2 id="rieng">Riêng cho bạn nghĩa là gì</h2>
      <ul>
        <li>Trang chọn theo những gì bạn khai: loại da, điều muốn cải thiện, chất cần tránh. Đây không phải xét nghiệm da hay kê đơn.</li>
        <li>Da đang viêm, có bệnh hoặc đang dùng thuốc bôi thì hỏi bác sĩ da liễu trước.</li>
        <li>Mẻ đầu nên làm ít, thử ở vùng da nhỏ trước khi thoa cả mặt. <Link href="/guide#thu-kich-ung">Cách thử kích ứng</Link></li>
        <li>Chưa pha bao giờ thì học <Link href="/khoa-hoc">khoá miễn phí 12 bài</Link>, tới bài 7 là có hai sản phẩm của riêng bạn.</li>
        <li>Muốn người khác soạn công thức giúp thì gói Pro có phần <Link href="/?tab=pro&dat=1#dat-thiet-ke" prefetch={false}>Đặt thiết kế</Link>.</li>
      </ul>
    </section>
  )
}

export default async function AudiencePage({ params }: Params) {
  const a = audienceBy((await params).nhom)
  if (!a) notFound()
  const { user } = await getViewer()
  const reads = [
    ...a.lessons.flatMap((s) => lessonBySlug(s) ?? []).map((l) => ({ href: lessonHref(l.slug), title: l.title, note: `Bài học, ${minutes(l.body)} phút đọc` })),
    ...a.posts.flatMap((s) => postBySlug(s) ?? []).map((p) => ({ href: postHref(p), title: p.title, note: `${minutes(p.body)} phút đọc` })),
  ]
  const part = a.part === 'quang-cao' ? <AdPart /> : a.part === 'tinh-han' ? <UseByPart loggedIn={!!user} /> : <OwnPart />
  const steps = (
    <section aria-labelledby="cac-buoc">
      <h2 id="cac-buoc">{a.part === 'tinh-han' ? 'Giữ cả tủ trong tầm mắt' : 'Làm từng bước'}</h2>
      <ol className="aud-steps">
        {a.steps.map((s, i) => (
          <li key={s.title}>
            <span className="lesson-mark" aria-hidden="true">{i + 1}</span>
            <div><h3>{s.title}</h3><p>{s.text}</p></div>
            {s.member && !user
              ? <LoginLink className="btn secondary small" why={s.href.startsWith('/my/kho') ? 'stock' : 'tab'} next={s.href}>{s.go}</LoginLink>
              : <Link className="btn secondary small" href={s.href} prefetch={false}>{s.go}{s.pro && <span className="mega-pro" title="Gói Pro"> ✦</span>}</Link>}
          </li>
        ))}
      </ol>
      {a.steps.some((s) => s.pro) && <p className="small muted">✦ cần gói Pro.</p>}
    </section>
  )
  return (
    <>
      <header className="blog-hero aud-hero">
        <div className="blog-hero-text">
          <h1>{a.h1}</h1>
          <p>{a.lead}</p>
          <p className="m-0"><Link className="btn" href={a.start.href} prefetch={false}>{a.start.go}</Link></p>
        </div>
        <div className="aud-bed" aria-hidden="true">{PLANTS[a.part].map((id, i) => <Plant key={i} id={id} />)}</div>
      </header>
      {/* Ô tính hạn là thứ làm được ngay nên đứng trước các bước */}
      {a.part === 'tinh-han' ? <>{part}{steps}</> : <>{steps}{part}</>}
      <section className="read-more" aria-labelledby="doc-them">
        <h2 id="doc-them"><Icon name="menu_book" /> Đọc thêm</h2>
        <ul>{reads.map((r) => <li key={r.href}><Link href={r.href} prefetch={false}><strong>{r.title}</strong><span className="small muted">{r.note}</span></Link></li>)}</ul>
      </section>
      <AudienceLinks title="Trang dành cho:" skip={a.slug} />
    </>
  )
}
