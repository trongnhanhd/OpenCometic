import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const config = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Biến bắt đầu bằng _ là cố ý bỏ qua (ví dụ khi tách thuộc tính khỏi object)
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
      // Liên kết của trang không tải trước, lý do ghi ở components/Link.tsx
      'no-restricted-imports': ['error', { paths: [{ name: 'next/link', message: "Dùng '@/components/Link'." }] }],
    },
  },
  { ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', 'data/**', 'supabase/**', 'scripts/**', 'public/ocr/**'] },
]

export default config
