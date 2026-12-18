import LegalLayout from './LegalLayout'
import { privacyMeta, PrivacyContent } from './legal/PrivacyContent'

export default function Privacy() {
  return (
    <LegalLayout {...privacyMeta}>
      <PrivacyContent />
    </LegalLayout>
  )
}
