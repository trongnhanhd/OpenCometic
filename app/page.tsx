import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { filtersHref, isFiltered, NO_FILTERS, parseFilters, type RawParams } from '@/lib/library-filters'
import Icon, { type IconName } from '@/components/Icon'
import ProTab from '@/components/recipes/ProTab'
import { ProStrip } from '@/components/recipes/ProPicks'
import RankStrip from '@/components/recipes/RankStrip'
import LibraryBrowser from '@/components/recipes/LibraryBrowser'
import LibraryResults, { LIBRARY_PAGE } from '@/components/recipes/LibraryResults'
import PromoBanner from '@/components/PromoBanner'
import JsonLd from '@/components/JsonLd'
import { loadMySkin } from '@/lib/my-skin'
import { SITE_URL } from '@/lib/supabase/env'

export const dynamic = 'force-dynamic'

type Search = RawParams & { q?: string; tab?: string; hs?: string; dat?: string; n?: string; loai?: string }

/** Tên trang và logo cho máy tìm kiếm */
const SITE_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: 'OpenCosmetic', url: `${SITE_URL}/`, inLanguage: 'vi' },
    { '@type': 'Organization', name: 'OpenCosmetic', url: `${SITE_URL}/`, logo: `${SITE_URL}/brand/logo.png` },
  ],
}

/** Hai phần của trang công thức, chuyển bằng ?tab= */
const TABS: { key: string; label: string; icon: IconName; pro?: boolean; title: string }[] = [
  { key: '', label: 'Thư viện mở', icon: 'science', title: 'Thư viện công thức mỹ phẩm mở' },
  { key: 'pro', label: 'Công thức Pro', icon: 'auto_awesome', pro: true, title: 'Công thức Pro' },
]
const tabOf = (t?: string) => TABS.find((x) => x.key === (t ?? '')) ?? TABS[0]

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }) {
  const t = tabOf((await searchParams).tab)
  return t.key
    ? { title: `${t.title} · OpenCosmetic`, description: 'Công thức ý tưởng dành cho thành viên Pro và công thức thiết kế riêng theo làn da.', alternates: { canonical: `/?tab=${t.key}` } }
    : { alternates: { canonical: '/', languages: { vi: '/', en: '/en' } } }
}

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  // Liên kết cũ: tab Xếp hạng nay nằm trong thư viện mở, Đặt độc quyền nay là nút Đặt thiết kế trong tab Pro
  if (sp.tab === 'xep-hang') redirect('/#xep-hang')
  if (sp.tab === 'doc-quyen') redirect(`/?tab=pro&dat=1${sp.hs ? `&hs=${encodeURIComponent(sp.hs)}` : ''}#dat-thiet-ke`)
  const tab = tabOf(sp.tab)
  return (
    <>
      <header className="page-head hub-head">
        <div>
          <h1>{tab.key === 'pro' ? 'Công thức Pro' : 'Công thức mỹ phẩm tự làm'}</h1>
          <p className="lead">{tab.key === 'pro'
            ? 'Công thức ý tưởng dành cho thành viên Pro và công thức thiết kế riêng theo làn da.'
            : <>Tìm công thức đã duyệt cảnh báo an toàn hoặc tự pha. Mới bắt đầu? <Link href="/guide">Đọc hướng dẫn</Link></>}</p>
        </div>
        {tab.key === '' && (
          <nav className="hero-acts" aria-label="Việc chính">
            <Link className="btn" href="/lab"><Icon name="blender" /> Mở Phòng pha chế</Link>
            <Link className="btn secondary" href="/giai-ma-nhan"><Icon name="biotech" /> Phân tích thành phần (INCI)</Link>
          </nav>
        )}
      </header>
      <PromoBanner />
      <nav className="hub-tabs" aria-label="Phần của trang công thức">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key ? `/?tab=${t.key}` : '/'} className={t.key === tab.key ? 'active' : undefined} aria-current={t.key === tab.key ? 'page' : undefined}>
            <Icon name={t.icon} /> {t.label}{t.pro && <span className="mega-pro" title="Gói Pro"> ✦</span>}
          </Link>
        ))}
      </nav>
      {tab.key === 'pro' ? <ProTab dat={sp.dat === '1'} hs={sp.hs} q={sp.q} loai={sp.loai} /> : <Library sp={sp} />}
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
      </LibraryBrowser>
    </>
  )
}
