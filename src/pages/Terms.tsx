import LegalLayout from './LegalLayout'
import { termsMeta, TermsContent } from './legal/TermsContent'

export default function Terms() {
  return (
    <LegalLayout {...termsMeta}>
      <TermsContent />
    </LegalLayout>
  )
}
