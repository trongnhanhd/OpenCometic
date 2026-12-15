import type { NextConfig } from 'next'

// Header bảo mật cơ bản. Chưa đặt CSP đầy đủ cho script vì Next.js cần script nội tuyến (cần nonce).
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Tải ảnh qua server action: ảnh tối đa 3 MB (giới hạn kho ảnh), chừa chỗ cho phần còn lại của form
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  // Trang gói đổi đường dẫn /premium -> /nang-cap (giữ liên kết cũ)
  async redirects() {
    return [
      { source: '/premium', destination: '/nang-cap', permanent: true },
      // Công cụ kiểm tra kết hợp đã bỏ: liên kết cũ về thư viện nguyên liệu
      { source: '/ingredients/check', destination: '/ingredients', permanent: false },
    ]
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
