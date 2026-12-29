import Link from '@/components/Link'

/** Tên thành viên, dẫn tới trang hồ sơ công khai /u/[id]. */
export default function UserLink({ id, name }: { id: string | null | undefined; name: string | null | undefined }) {
  const label = name ?? 'Thành viên'
  return id ? <Link className="user-link" href={`/u/${id}`}>{label}</Link> : <>{label}</>
}
