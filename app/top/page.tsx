import { redirect } from 'next/navigation'

// Bảng xếp hạng đã gộp vào trang công thức (tab Xếp hạng)
export default function TopPage() {
  redirect('/?tab=xep-hang')
}
