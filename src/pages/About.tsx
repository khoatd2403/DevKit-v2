import LegalLayout from './LegalLayout'
import { aboutMeta, AboutContent } from './legal/AboutContent'

export default function About() {
  return (
    <LegalLayout {...aboutMeta}>
      <AboutContent />
    </LegalLayout>
  )
}
