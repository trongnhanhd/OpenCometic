// Nhà cung cấp đăng nhập mạng xã hội đang bật (phải bật tương ứng trong Supabase → Authentication → Providers).
// Ví dụ: NEXT_PUBLIC_AUTH_PROVIDERS=google,facebook
export const PROVIDERS = {
  google: 'Google (Gmail)',
  facebook: 'Facebook',
} as const
export type Provider = keyof typeof PROVIDERS
export const ENABLED: Provider[] = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS ?? '')
  .split(',')
  .map((p) => p.trim().toLowerCase())
  .filter((p): p is Provider => p in PROVIDERS)
