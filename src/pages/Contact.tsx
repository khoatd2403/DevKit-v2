import LegalLayout from './LegalLayout'
import { contactMeta, ContactContent } from './legal/ContactContent'

export default function Contact() {
  return (
    <LegalLayout {...contactMeta}>
      <ContactContent />
    </LegalLayout>
  )
}
