import { redirect } from 'next/navigation'

// Đặt công thức độc quyền đã gộp vào trang công thức (tab Đặt độc quyền)
export default async function Exclusive({ searchParams }: { searchParams: Promise<{ hs?: string }> }) {
  const { hs } = await searchParams
  redirect(`/?tab=doc-quyen${hs ? `&hs=${encodeURIComponent(hs)}` : ''}`)
}
