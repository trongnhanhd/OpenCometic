import Icon from '@/components/Icon'
import { mailbox } from '@/lib/email-hint'

/** Mở thẳng hộp thư của khách để lấy mã; hộp thư lạ thì không hiện gì */
export default function MailLink({ email }: { email: string }) {
  const box = mailbox(email)
  return box && <a className="mail-link small" href={box.href} target="_blank" rel="noopener noreferrer"><Icon name="mail" /> Mở {box.name}</a>
}
