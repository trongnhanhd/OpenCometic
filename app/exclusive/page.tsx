import { redirect } from 'next/navigation'

// Đặt công thức độc quyền đã gộp vào trang công thức (nút Đặt thiết kế trong tab Công thức Pro)
export default async function Exclusive({ searchParams }: { searchParams: Promise<{ hs?: string }> }) {
  const { hs } = await searchParams
  redirect(`/?tab=pro&dat=1${hs ? `&hs=${encodeURIComponent(hs)}` : ''}#dat-thiet-ke`)
}
