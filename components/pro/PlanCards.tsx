'use client'

import Link from '@/components/Link'
import { useState, type ReactNode } from 'react'
import { subscribePremium } from '@/app/nang-cap/actions'
import Icon from '@/components/Icon'
import Plant from '@/components/Plant'
import { formatVnd } from '@/lib/labels'
import { PLAN_CARDS, PLAN_NAME, cycleName, formatUsd, onSale, paypalHref, perMonth, planDeal, type PlanKey } from '@/lib/plans'

export type PlanOption = { id: string; months: number; /** giá niêm yết */ list: number; /** giá phải trả sau mã giảm giá, khuyến mãi */ price: number; promo: string | null; error: string | null; /** mã gửi kèm khi tạo đơn */ code: string | null; /** giá PayPal sau giảm; null: gói không bán qua PayPal */ usd: number | null }
export type PlanTier = { key: Exclude<PlanKey, 'free'>; options: PlanOption[]; /** đang dùng gói này, còn hạn tới ngày; còn hạn thì không bán thêm */ until: string | null; /** đang ở gói cao hơn nên đã có đủ quyền của gói này */ included: boolean }

/** Ba thẻ gói và nút chọn trả theo tháng hay năm. Chọn sẵn kỳ dài nhất vì rẻ hơn, số tiền phải trả luôn ghi đủ. */
export default function PlanCards({ tiers, startCycle, loggedIn, code, suggest, free }: {
  tiers: PlanTier[]
  startCycle: number | null
  loggedIn: boolean
  code: string
  /** gói nên chọn cho người đang xem; null khi đã có gói cao nhất */
  suggest: PlanKey | null
  /** đang ở gói Miễn phí */
  free: boolean
}) {
  const selling = tiers.filter(onSale)
  const cycles = [...new Set(selling.flatMap((t) => t.options.map((o) => o.months)))].sort((a, b) => a - b)
  const [months, setMonths] = useState(startCycle && cycles.includes(startCycle) ? startCycle : cycles[cycles.length - 1])
  const monthOf = (t: PlanTier) => t.options.find((o) => o.months === 1)
  const best = Math.max(0, ...selling.flatMap((t) => t.options.map((o) => planDeal(monthOf(t), o)?.pct ?? 0)))

  return (
    <>
      {cycles.length > 1 && (
        <div className="segmented plan-cycle" role="group" aria-label="Kỳ thanh toán">
          {cycles.map((m) => (
            <button key={m} type="button" className={m === months ? 'on' : undefined} aria-pressed={m === months} onClick={() => setMonths(m)}>
              Trả theo {cycleName(m)}{m === cycles[cycles.length - 1] && best > 0 && <span className="plan-off">−{best}%</span>}
            </button>
          ))}
        </div>
      )}
      <div className="plan-cards">
        <div className="card plan-card">
          <span className="plan-flower"><Plant id="nu-sen" /></span>
          <h3>{PLAN_NAME.free}</h3>
          <p className="muted m-0">{PLAN_CARDS.free.who}</p>
          <div className="plan-price"><strong>0 đ</strong></div>
          <div className="plan-cta">
            {free ? <span className="chip mint"><Icon name="check_circle" /> Gói bạn đang dùng</span>
              : loggedIn ? <span className="chip">Đã có trong gói của bạn</span>
                : <a className="btn secondary" href="/login?next=/nang-cap" rel="nofollow" data-login="plan" data-next="/nang-cap">Tạo tài khoản</a>}
          </div>
          <Points of="free" />
        </div>
        {tiers.map((t) => {
          const o = t.options.find((x) => x.months === months)
          const deal = o && planDeal(monthOf(t), o)
          const year = t.options[t.options.length - 1]
          const yearDeal = o?.months === 1 ? planDeal(o, year) : null
          const next = `/nang-cap?${new URLSearchParams({ ...(code ? { ma: code } : {}), ky: String(months) })}#goi`
          const btn = `btn${t.key === suggest ? '' : ' secondary'}`
          return (
            <div key={t.key} id={t.key} className={`card plan-card plan-${t.key}${t.key === suggest ? ' pick' : ''}`}>
              {t.key === suggest && <span className="price-flag">Đề xuất</span>}
              {/* Gói thường là nụ sen, Pro là sen nở, Business là cả đầm sen */}
              <span className="plan-flower">{t.key === 'pro' ? <Plant id="hoa-sen" /> : <><Plant id="hoa-sen" /><Plant id="hoa-sen" /><Plant id="nu-sen" /></>}</span>
              <h3>{PLAN_NAME[t.key]}</h3>
              <p className="muted m-0">{PLAN_CARDS[t.key].who}</p>
              {t.until ? <div className="plan-price"><span className="muted">Còn hạn đến</span><strong>{t.until}</strong></div>
                : t.included ? <p className="muted">Business đã gồm mọi quyền của Pro.</p> : o ? (
                <div className="plan-price">
                  {(deal || o.price < o.list) && <s className="muted"><span className="sr-only">{deal ? 'Nếu trả từng tháng: ' : 'Giá gốc: '}</span>{formatVnd(deal?.was ?? o.list)}</s>}
                  <div><strong>{formatVnd(o.price)}</strong><span className="muted">/{cycleName(o.months)}</span></div>
                  {deal && <span className="plan-save">Tiết kiệm {formatVnd(deal.saved)}{deal.freeMonths > 0 && `, bằng ${deal.freeMonths} tháng miễn phí`}</span>}
                  {o.promo && <span className="plan-save">{o.promo}: giảm {formatVnd(o.list - o.price)}</span>}
                  {o.error && <span className="small muted">{o.error}.</span>}
                  {o.months > 1 ? <span className="small muted">Khoảng {formatVnd(perMonth(o))} mỗi tháng, trả một lần</span>
                    : yearDeal && <button type="button" className="small link-btn" onClick={() => setMonths(year.months)}>Trả theo {cycleName(year.months)} tiết kiệm {formatVnd(yearDeal.saved)}</button>}
                </div>
              ) : <p className="muted">Gói này chưa bán theo {cycleName(months)}.</p>}
              {t.until ? <div className="plan-cta"><span className="chip mint"><Icon name="check_circle" /> Gói bạn đang dùng</span><p className="small muted m-0">Hết hạn thì mua tiếp được.</p></div>
                : t.included ? <div className="plan-cta"><span className="chip">Đã có trong gói của bạn</span></div> : o && (
                <div className="plan-cta">
                  {loggedIn ? (
                    <form action={subscribePremium}>
                      <input type="hidden" name="plan_id" value={o.id} />
                      {o.code && <input type="hidden" name="code" value={o.code} />}
                      <button className={btn} type="submit">Nâng cấp {PLAN_NAME[t.key]}</button>
                    </form>
                  ) : <a className={btn} href={`/login?next=${encodeURIComponent(next)}`} rel="nofollow" data-login="plan" data-next={next}>Nâng cấp {PLAN_NAME[t.key]}</a>}
                  {o.usd && <a className="small" href={loggedIn ? paypalHref(o.id, o.code) : `/login?next=${encodeURIComponent(paypalHref(o.id, o.code))}`} rel="nofollow">PayPal hoặc thẻ quốc tế: {formatUsd(o.usd)}</a>}
                </div>
              )}
              <Points of={t.key}>{t.key === 'business' && <li><Icon name="storefront" /> <Link href="/nang-cap/cua-hang-mau">Xem cửa hàng mẫu</Link></li>}</Points>
            </div>
          )
        })}
      </div>
    </>
  )
}

const Points = ({ of, children }: { of: PlanKey; children?: ReactNode }) => (
  <ul className="plan-points">{PLAN_CARDS[of].points.map((p) => <li key={p}><Icon name="check_circle" /> <span>{p}</span></li>)}{children}</ul>
)
