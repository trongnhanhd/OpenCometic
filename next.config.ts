import type { NextConfig } from 'next'

// Header bảo mật cơ bản. Script chỉ được tải từ chính trang (chặn script lạ chèn từ tên miền khác);
// vẫn phải cho script nội tuyến vì Next.js cần, muốn chặt hơn phải dùng nonce.
const dev = process.env.NODE_ENV !== 'production'
const scriptSrc = `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`
const csp = (script: string) => `frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; ${script}; worker-src 'self'`
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  { key: 'Content-Security-Policy', value: csp(scriptSrc) },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Mã của lần build, nằm trong khoá đệm (lib/shared-cache.ts): bản mới không đọc nhầm dữ liệu đệm của bản cũ
  env: { BUILD_STAMP: Date.now().toString(36) },
  // Bước kiểm tra kiểu dữ liệu cần gần 4 GB RAM. Máy chủ ít RAM đặt SKIP_TYPECHECK=1 khi dựng: GitHub Actions đã kiểm tra trước khi hợp nhất
  typescript: { ignoreBuildErrors: process.env.SKIP_TYPECHECK === '1' },
  // Tải ảnh qua server action: ảnh tối đa 3 MB (giới hạn kho ảnh), chừa chỗ cho phần còn lại của form
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  // Trang gói đổi đường dẫn /premium -> /nang-cap (giữ liên kết cũ)
  async redirects() {
    return [
      // Trang đơn hàng bộ kit đổi đường dẫn; thông báo và thư cũ vẫn dẫn tới /my/orders
      { source: '/my/orders', destination: '/cua-toi/don-hang', permanent: false },
      { source: '/my/orders/:id', destination: '/cua-toi/don-hang/:id', permanent: false },
      // Link mua nay là một tab của trang Giá, tồn kho
      { source: '/admin/link-mua', destination: '/admin/kho?xem=link', permanent: false },
      { source: '/cua-toi', destination: '/my', permanent: false },
      { source: '/premium', destination: '/nang-cap', permanent: true },
      // Công cụ kiểm tra kết hợp đã bỏ: liên kết cũ về thư viện nguyên liệu
      { source: '/ingredients/check', destination: '/ingredients', permanent: false },
      // Hai mục trùng INCI đã gộp hiển thị về một
      { source: '/ingredients/ing_mentha_arvensis_leaf_oil', destination: '/ingredients/ing_cornmint_oil', permanent: true },
      // Trang dữ liệu mở và API đã bỏ
      { source: '/developers', destination: '/about', permanent: false },
      // Công cụ dịch công thức sang tiếng Anh đã bỏ
      { source: '/recipes/:slug/translate', destination: '/recipes/:slug', permanent: false },
    ]
  },
  // Trang riêng của thành viên: /@ten. Một số mạng xã hội mã hoá dấu @ thành %40
  async rewrites() {
    return [{ source: '/@:handle', destination: '/s/:handle' }, { source: '/%40:handle', destination: '/s/:handle' }]
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Chỉ trang nhận công thức được tải Pixel TikTok, và chỉ sau khi khách đồng ý (components/campaign/AdConsent.tsx); các trang khác vẫn chặn
      { source: '/dat-cong-thuc-mien-phi', headers: [{ key: 'Content-Security-Policy', value: csp(`${scriptSrc} https://analytics.tiktok.com`) }] },
      // Chỉ trang trả tiền PayPal được tải nút của PayPal. Liên kết tới trang này phải là thẻ <a>, vì chuyển trang bằng Link vẫn giữ quy định của trang trước
      { source: '/nang-cap/paypal', headers: [{ key: 'Content-Security-Policy', value: csp(`${scriptSrc} https://*.paypal.com https://*.paypalobjects.com`) }] },
      // Đường dẫn có mã phiên bản (lib/icon-sprite.ts) nên lưu lâu được
      { source: '/icons.svg', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      // Bộ đọc chữ từ ảnh chạy trong worker riêng và cần WebAssembly; chỉ mở quyền này cho tệp của nó, các trang vẫn chặn
      {
        source: '/ocr/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }, { key: 'Content-Security-Policy', value: csp("script-src 'self' 'wasm-unsafe-eval'") }],
      },
    ]
  },
}

export default nextConfig
