import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { getViewer } from '@/lib/supabase/server'
import { filtersHref, isFiltered, NO_FILTERS, parseFilters, type RawParams } from '@/lib/library-filters'
import ProTab from '@/components/recipes/ProTab'
import { ProStrip } from '@/components/recipes/ProPicks'
import ReadMore from '@/components/blog/ReadMore'
import { POSTS } from '@/lib/blog'
import RankStrip from '@/components/recipes/RankStrip'
import LibraryBrowser from '@/components/recipes/LibraryBrowser'
import LibraryResults, { LIBRARY_PAGE } from '@/components/recipes/LibraryResults'
import PromoBanner from '@/components/PromoBanner'
import HomeHero from '@/components/recipes/HomeHero'
import JsonLd from '@/components/JsonLd'
import { loadMySkin } from '@/lib/my-skin'
import { SITE_URL } from '@/lib/supabase/env'
import { warmCaches } from '@/lib/warm-caches'

export const dynamic = 'force-dynamic'

type Search = RawParams & { q?: string; tab?: string; hs?: string; n?: string }

/** Tên trang và logo cho máy tìm kiếm */
const SITE_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: 'OpenCosmetic', url: `${SITE_URL}/`, inLanguage: 'vi' },
    { '@type': 'Organization', name: 'OpenCosmetic', url: `${SITE_URL}/`, logo: `${SITE_URL}/icon` },
  ],
}

/** Thư viện mở và Công thức Pro cùng ở trang này, chuyển bằng ?tab= (hàng tab: lib/sections.ts) */
const isPro = (sp: Search) => sp.tab === 'pro'

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }) {
  return isPro(await searchParams)
    ? { title: 'Công thức Pro · OpenCosmetic', description: 'Công thức ý tưởng dành cho thành viên Pro và công thức thiết kế riêng theo làn da.', alternates: { canonical: '/?tab=pro' } }
    : { alternates: { canonical: '/', languages: { vi: '/', en: '/en' } } }
}

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  // Liên kết cũ: tab Xếp hạng nay nằm trong thư viện mở, Đặt độc quyền nay là nút Đặt thiết kế trong tab Pro
  if (sp.tab === 'xep-hang') redirect('/#xep-hang')
  if (sp.tab === 'doc-quyen') redirect(`/?tab=pro&dat=1${sp.hs ? `&hs=${encodeURIComponent(sp.hs)}` : ''}#dat-thiet-ke`)
  after(warmCaches)
  const pro = isPro(sp)
  return (
    <>
      {pro ? (
        <header className="page-head hub-head">
          <h1>Công thức Pro</h1>
          <p className="lead">Công thức ý tưởng dành cho thành viên Pro và công thức thiết kế riêng theo làn da.</p>
        </header>
      ) : isFiltered(parseFilters(sp)) ? (
        <header className="page-head hub-head"><h1>Công thức mỹ phẩm tự làm</h1></header>
      ) : <HomeHero />}
      <PromoBanner />
      {pro ? <ProTab params={sp} /> : <Library sp={sp} />}
    </>
  )
}

async function Library({ sp }: { sp: Search }) {
  const [{ supabase }, skin] = await Promise.all([getViewer(), loadMySkin()])
  const filters = parseFilters(sp)
  const size = Math.max(LIBRARY_PAGE, Math.floor(Number(sp.n)) || 0)
  // Đọc cùng lúc và gửi danh sách ngay trong trang: không để khung chờ, vì trình duyệt nào không chạy được JavaScript
  // sẽ kẹt mãi ở khung chờ còn danh sách thì nằm sau chân trang.
  const [{ data: tags }, results, rank] = await Promise.all([
    supabase.from('tags').select('id, label_vi').order('group').order('label_vi'),
    LibraryResults({ filters, size, mine: skin }),
    isFiltered(filters) ? null : RankStrip({ supabase }),
  ])
  return (
    <>
      {filtersHref(filters) === filtersHref(NO_FILTERS) && <JsonLd data={SITE_LD} />}
      <LibraryBrowser filters={filters} tags={tags ?? []} hasSkin={!!skin}>
        {/* Chỉ khi chưa lọc: người đang tìm thì thấy ngay kết quả */}
        {!isFiltered(filters) && <ProStrip />}
        {results}
        {rank}
        {!isFiltered(filters) && <ReadMore posts={POSTS.slice(0, 4)} title="Đọc trước khi pha" all />}
      </LibraryBrowser>
    </>
  )
}
