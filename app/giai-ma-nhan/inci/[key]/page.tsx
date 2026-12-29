import Link from '@/components/Link'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import { LEGAL_DISCLAIMER } from '@/lib/legal'
import {
  CATALOG_FN_VI, CONDITIONAL_BAN, EU_SCOPE_VI, catalogUsage, evalEu, fmtPct,
  type CatalogEntry, type CatalogGuide, type EuRule,
} from '@/lib/analyze'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ key: string }> }

const ANNEX_VI: Record<EuRule['annex'], string> = {
  II: 'Chất cấm',
  III: 'Chất bị hạn chế',
  IV: 'Chất màu được phép',
  V: 'Chất bảo quản được phép',
  VI: 'Chất lọc UV được phép',
}
const ANNEX_CLS: Record<EuRule['annex'], string> = { II: 'fail', III: 'warn', IV: 'info', V: 'info', VI: 'info' }

async function loadEntry(supabase: Awaited<ReturnType<typeof getViewer>>['supabase'], key: string) {
  if (!/^[a-z0-9]+$/.test(key)) return null
  const { data } = await supabase
    .from('inci_catalog')
    .select('inci_key, inci_name, cas, einecs, functions, eu_annex_refs, is_fragrance_allergen, products_count, popularity_rank')
    .eq('inci_key', key)
    .maybeSingle()
  return data as (CatalogEntry & { einecs: string | null; products_count: number | null }) | null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params
  const { supabase } = await getViewer()
  const e = await loadEntry(supabase, key)
  return e
    ? { title: `${e.inci_name}: thông tin INCI`, description: `Chức năng, quy định EU (Phụ lục II–VI) và khoảng dùng phổ biến của ${e.inci_name}.` }
    : { title: 'Không tìm thấy chất INCI' }
}

/** Bảng thông tin của một chất chỉ có trong danh mục INCI (CosIng). Chất đã có trong thư viện chuyển sang trang thư viện. */
export default async function InciInfoPage({ params }: Props) {
  const { key } = await params
  const { supabase, isPremium } = await getViewer()
  const e = await loadEntry(supabase, key)
  if (!e) notFound()

  const [{ data: lib }, { data: links }, { data: guideRow }] = await Promise.all([
    supabase.from('ingredients').select('id').eq('status', 'approved').ilike('inci_name', e.inci_name.replace(/[%_\\]/g, '\\$&')).limit(1),
    supabase.from('inci_catalog_eu_links').select('annex, ref').eq('inci_key', key),
    supabase.from('inci_catalog_guides').select('*').eq('inci_key', key).maybeSingle(),
  ])
  if (lib?.length) redirect(`/ingredients/${lib[0].id}`)

  // Mục phụ lục: theo bảng liên kết, thêm các mục CosIng ghi trong eu_annex_refs (vd. "II/358 R1", "III/8a")
  const pairs = (links ?? []).map((l) => ({ annex: l.annex as string, ref: l.ref as string }))
  for (const m of (e.eu_annex_refs ?? '').matchAll(/\b(VI|IV|V|III|II)\/(\d+[a-z]?)/g)) pairs.push({ annex: m[1], ref: m[2] })
  const refs = [...new Set(pairs.map((p) => p.ref))]
  const all = refs.length ? (((await supabase.from('inci_eu_annex_entries').select('*').in('ref', refs)).data ?? []) as EuRule[]) : []
  const rules = all
    .filter((r) => pairs.some((p) => p.annex === r.annex && p.ref === r.ref))
    .map((r) => ({ ...r, max_pct: r.max_pct === null ? null : Number(r.max_pct) }))
  const groups = [...new Set(rules.map((r) => `${r.annex}/${r.ref}`))].map((id) => ({ id, items: rules.filter((r) => `${r.annex}/${r.ref}` === id) }))
  const bans = rules.filter((r) => r.annex === 'II')
  // Mục cấm kèm ngoại lệ (tạp chất, "trừ khi"…) hoặc chất còn có mục cho phép khác → cấm có điều kiện
  const conditional = bans.length > 0 && (rules.some((r) => r.annex !== 'II') || bans.some((b) => CONDITIONAL_BAN.test(`${b.substance ?? ''} ${b.other_text ?? ''}`)))
  const banned = bans.length > 0
  const usage = catalogUsage(e, (guideRow ?? undefined) as CatalogGuide | undefined, evalEu(rules, null, 'leave_on'), null, null)

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/giai-ma-nhan">Phân tích thành phần mỹ phẩm</Link><span aria-hidden="true">/</span>
        <Link href="/giai-ma-nhan/danh-muc">Danh mục INCI</Link><span aria-hidden="true">/</span>
        <span>{e.inci_name}</span>
      </nav>
      <header className="page-head">
        <span className="chip doc-eyebrow"><Icon name="science" /> Danh mục INCI</span>
        <h1 className="inci-title">{e.inci_name}</h1>
        <div className="chips">
          {banned && <span className="chip danger"><Icon name="warning" /> {conditional ? 'Cấm có điều kiện tại EU' : 'Cấm trong mỹ phẩm tại EU'}</span>}
          {e.is_fragrance_allergen && <span className="chip"><Icon name="warning" /> Chất gây dị ứng hương liệu</span>}
          {e.cas && <span className="chip">CAS {e.cas}</span>}
          {e.einecs && <span className="chip">EC {e.einecs}</span>}
          {e.products_count ? <span className="chip"><Icon name="monitoring" /> Có trong {e.products_count.toLocaleString('vi-VN')} sản phẩm</span> : null}
        </div>
      </header>

      {banned && !conditional && (
        <p className="notice danger small"><Icon name="warning" />
          <span>Chất này thuộc Phụ lục II (EU 1223/2009): không được có trong mỹ phẩm. Việt Nam và ASEAN áp danh mục cấm tương tự. Không đưa vào công thức tự làm.</span>
        </p>
      )}
      {conditional && (
        <p className="notice small"><Icon name="warning" />
          <span>Mục cấm ở Phụ lục II có ngoại lệ hoặc điều kiện (xem nội dung mục bên dưới). Chỉ dùng khi đúng ngoại lệ đó và có chứng nhận nguyên liệu (CoA, IFRA); nếu không chắc, đừng đưa vào công thức.</span>
        </p>
      )}

      <div className="card inci-info">
        <h2 className="analyze-h3">Chức năng</h2>
        {e.functions.length ? (
          <div className="chips">{e.functions.map((f) => <span key={f} className="chip">{CATALOG_FN_VI[f] ?? f}</span>)}</div>
        ) : (
          <p className="muted small">CosIng chưa ghi chức năng cho chất này.</p>
        )}

        <h2 className="analyze-h3">Quy định EU (Phụ lục II–VI)</h2>
        {groups.length === 0 && e.eu_annex_refs ? (
          <p className="small">
            <span className="verdict info">Cần đối chiếu</span> CosIng ghi tham chiếu phụ lục <strong>{e.eu_annex_refs.slice(0, 200)}</strong>. Mục này áp có điều kiện (ví dụ
            giới hạn tạp chất trong tinh dầu) nên chưa được tự động đối chiếu: kiểm tra chứng nhận nguyên liệu (CoA, IFRA) trước khi dùng.
          </p>
        ) : groups.length === 0 ? (
          <p className="small"><span className="verdict pass">Không thuộc phụ lục</span> Không có trong Phụ lục II–VI: dùng được, không có giới hạn nồng độ riêng tại EU.</p>
        ) : (
          <div className="inci-annex">
            {groups.map((g) => {
              const a = g.items[0].annex
              return (
                <section key={g.id} className="eu-group">
                  <p>{a === 'II' && conditional ? <span className="verdict warn">Cấm có điều kiện</span> : <span className={`verdict ${ANNEX_CLS[a]}`}>{ANNEX_VI[a]}</span>} <strong>Phụ lục {g.id}</strong>{g.items[0].substance && <span className="muted"> · {g.items[0].substance}</span>}</p>
                  {a === 'II' && g.items[0].other_text && <p className="muted small">{g.items[0].other_text.slice(0, 400)}</p>}
                  {a !== 'II' && (
                    <ul className="plain-list small">
                      {g.items.map((r, i) => (
                        <li key={i}>
                          {r.part && `(${r.part}) `}
                          {r.scope === 'specific' || r.scope === 'other' ? (r.product_types ?? EU_SCOPE_VI[r.scope]) : EU_SCOPE_VI[r.scope]}
                          {r.max_pct !== null ? <>: tối đa <strong>{fmtPct(r.max_pct)}</strong>{r.basis === 'as_acid' && ' (tính theo axit)'}</> : r.max_text ? <>: {r.max_text}</> : null}
                          {r.other_text && <div className="muted">{r.other_text.length > 400 ? r.other_text.slice(0, 400) + '…' : r.other_text}</div>}
                          {r.warnings && <div className="muted">Cảnh báo ghi nhãn: {r.warnings}</div>}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })}
            <p className="muted small">Phần dạng sản phẩm và điều kiện giữ nguyên tiếng Anh theo CosIng; khu vực khác EU hãy đối chiếu văn bản gốc.</p>
          </div>
        )}
        {e.is_fragrance_allergen && (
          <p className="small">Chất gây dị ứng hương liệu: tại EU, ASEAN và Việt Nam phải ghi tên trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi).</p>
        )}

        <h2 className="analyze-h3">Cách dùng</h2>
        {!usage ? (
          <p className="muted small">Chưa có khoảng dùng phổ biến cho chất này.</p>
        ) : isPremium ? (
          <div className="small">
            <p><strong>{usage.role}</strong>{usage.source === 'function' && <span className="muted"> (theo nhóm chức năng)</span>}</p>
            <p><strong>Khoảng dùng phổ biến:</strong> {fmtPct(usage.min)} – {fmtPct(usage.max)}{usage.cappedBy && <span className="muted"> (đã cắt theo {usage.cappedBy})</span>}</p>
            {usage.useNote && <p className="muted">{usage.useNote}</p>}
            {usage.ph && <p><strong>pH hiệu quả:</strong> {String(usage.ph.min).replace('.', ',')}–{String(usage.ph.max).replace('.', ',')}</p>}
            {usage.phase && <p><strong>Thêm vào:</strong> {usage.phase}</p>}
            {usage.avoid && <p><strong>Cần tránh:</strong> {usage.avoid}</p>}
            {usage.notes && <p className="muted">{usage.notes}</p>}
          </div>
        ) : (
          <p className="small"><Icon name="lock" /> Khoảng dùng, pH và cách thêm vào công thức dành cho gói Pro. <Link href="/nang-cap#goi" data-pro="guide" aria-haspopup="dialog">Nâng cấp Pro</Link></p>
        )}
      </div>

      <p className="notice small legal-disclaimer"><Icon name="warning" /> <span>{LEGAL_DISCLAIMER}</span></p>
      <p className="muted small">
        Chất này chưa có trong thư viện nguyên liệu biên tập nên chưa có giới hạn riêng theo từng khu vực. Nguồn: CosIng (Uỷ ban châu Âu) qua{' '}
        <a href="https://github.com/openfoodfacts/openfoodfacts-server" target="_blank" rel="noopener noreferrer">Open Food Facts</a>; số sản phẩm theo{' '}
        <a href="https://world.openbeautyfacts.org" target="_blank" rel="noopener noreferrer">Open Beauty Facts</a> (ODbL).
      </p>
      <p className="row wrap-row">
        <Link className="btn secondary pill" href="/giai-ma-nhan/danh-muc">‹ Danh mục INCI</Link>
        <Link className="btn secondary pill" href="/giai-ma-nhan">Phân tích một nhãn</Link>
      </p>
    </>
  )
}
