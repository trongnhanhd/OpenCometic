import { redirect } from 'next/navigation'

// Công thức yêu thích và bộ sưu tập nay là một trang Đã lưu
export default function FavoritesPage() {
  redirect('/my/collections')
}
