/** Trang riêng opencometic.com/@ten của thành viên Pro và Business */
export const LINK_KINDS = { facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', instagram: 'Instagram', zalo: 'Zalo', website: 'Website' } as const
export type LinkKind = keyof typeof LINK_KINDS

/** Kênh gắn vào địa chỉ (?k=…) để biết khách tới từ đâu */
export const CHANNELS = { facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', instagram: 'Instagram', zalo: 'Zalo', khac: 'Nơi khác' } as const
export type Channel = keyof typeof CHANNELS

export const HANDLE = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/

type KitLite = { id: number; title: string; price_vnd: number; batch_g: number }
export type MemberPage = {
  member_id: string; handle: string; display_name: string; bio: string | null; expert_title: string | null; headline: string | null
  links: Partial<Record<LinkKind, string>>; live: boolean; hidden_reason: string | null; business: boolean; shop: string | null; commission_pct: number | null
  referral_code: string | null; referral_pct: number; promoting: { shop: string; code: string; kits: KitLite[] }[] | null
}

/** Gợi ý tên địa chỉ từ tên hiển thị */
export const suggestHandle = (name: string) =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30).replace(/^-+|-+$/g, '')
