/** @jsxRuntime automatic */
// Dependency-free so scripts/prerender-meta.ts can render it to static HTML.
export const privacyMeta = {
  title: "Privacy Policy",
  description: "DevTools Online privacy policy. Learn what data we collect, how we use cookies, and your rights as a user.",
  path: "/privacy/",
  lastUpdated: "December 18, 2026",
}

/** Page body without layout — also rendered to static HTML at build time by scripts/prerender-meta.ts. */
export function PrivacyContent() {
  return (
    <>
      <p>
        DevTools Online ("we", "our", or "us") operates the website{' '}
        <a href="https://devtoolsonline.dev/">https://devtoolsonline.dev/</a> (the "Service").
        This page explains what information is collected when you use the Service, how it is used,
        and the choices you have.
      </p>

      <h2>Client-side processing</h2>
      <p>
        Every developer tool on DevTools Online runs entirely in your browser. Inputs you provide
        to formatters, validators, encoders, generators, and similar utilities are processed locally
        and are not transmitted to any server operated by us. We never see, store, or share the
        content you paste into a tool.
      </p>

      <h2>Information we collect</h2>
      <h3>1. Browser storage (no account, no PII)</h3>
      <p>We use <code>localStorage</code> on your device to remember preferences such as:</p>
      <ul>
        <li>Theme (light / dark / system)</li>
        <li>Favorite tools and recently used tools</li>
        <li>Language preference</li>
        <li>Editor settings (font size, indentation, etc.)</li>
      </ul>
      <p>
        This data never leaves your device. You can clear it at any time via your browser settings.
      </p>

      <h3>2. Analytics (Google Analytics 4)</h3>
      <p>
        We use Google Analytics 4 to understand aggregate usage — page views, referrers, country,
        device type, and similar metrics. Google Analytics sets first-party cookies (such as{' '}
        <code>_ga</code> and <code>_ga_*</code>) when a page loads, unless analytics storage is
        switched off (see "Cookies and similar technologies" below). We do not send the content of
        your tool inputs to Google Analytics, and we do not use it to identify individual visitors.
      </p>
      <p>
        You can block analytics with the{' '}
        <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">
          Google Analytics opt-out browser add-on
        </a>{' '}
        or any content blocker. See also{' '}
        <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
          Google's Privacy Policy
        </a>.
      </p>

      <h3>3. Advertising (Google AdSense) and advertising cookies</h3>
      <p>
        DevTools Online shows ads served by Google AdSense to keep every tool free. When ads load,
        cookies and similar identifiers may be read or set on your device:
      </p>
      <ul>
        <li>
          Third-party vendors, including Google, use cookies to serve ads based on your prior
          visits to this website or other websites.
        </li>
        <li>
          Google's use of advertising cookies enables it and its partners to serve ads to you based
          on your visit to this site and/or other sites on the Internet.
        </li>
        <li>
          You may opt out of personalized advertising by visiting{' '}
          <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer">
            Google Ads Settings
          </a>
          , or opt out of third-party vendors' use of cookies for personalized advertising at{' '}
          <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">
            www.aboutads.info
          </a>
          .
        </li>
      </ul>
      <p>
        Learn more about how Google uses information from sites that use its services at{' '}
        <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
          How Google uses information from sites or apps that use our services
        </a>
        . Ads are placed outside the tool workspace, and the text you paste into a tool is never
        shared with advertisers.
      </p>

      <h3>4. Hosting and CDN logs</h3>
      <p>
        Our hosting provider (Netlify) automatically logs standard request data (IP address, user
        agent, timestamp, URL) for security and reliability purposes. These logs are retained
        according to{' '}
        <a href="https://www.netlify.com/privacy/" target="_blank" rel="noopener noreferrer">
          Netlify's privacy policy
        </a>
        .
      </p>

      <h2>What we do NOT do</h2>
      <ul>
        <li>We do not require an account or login.</li>
        <li>We do not store the content you paste, type, or upload into any tool.</li>
        <li>We do not sell or share personal data with third parties for marketing.</li>
        <li>We do not use fingerprinting, and we add no trackers beyond the Google Analytics and Google AdSense services described above.</li>
      </ul>

      <h2>Cookies and similar technologies</h2>
      <p>The Service uses three categories of storage:</p>
      <ul>
        <li>
          <strong>Preferences (essential)</strong> — theme, favorites, language and editor
          settings, stored in <code>localStorage</code> on your device and never transmitted.
        </li>
        <li>
          <strong>Analytics</strong> — Google Analytics 4 cookies, used to measure aggregate
          traffic.
        </li>
        <li>
          <strong>Advertising</strong> — cookies set by Google AdSense and its partners to serve
          and measure ads, including personalized ads where permitted.
        </li>
      </ul>
      <p>
        The cookie notice lets you choose <strong>Accept All</strong> or{' '}
        <strong>Necessary Only</strong>. Choosing Necessary Only switches analytics and advertising
        storage off through Google Consent Mode; for visitors in the European Economic Area, the
        United Kingdom and Switzerland these stay off until you accept. Your choice is saved in{' '}
        <code>localStorage</code> — clear this site's data in your browser to be asked again. You
        can also block cookies in your browser settings or use the opt-out links above; every tool
        keeps working without cookies.
      </p>

      <h2>Children</h2>
      <p>
        The Service is not directed to children under 13. We do not knowingly collect personal
        information from children. If you believe a child has provided us with personal information,
        please contact us and we will delete it.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on your jurisdiction (e.g., GDPR in the EEA, CCPA in California), you may have the
        right to access, correct, or delete personal data we hold about you. Because we do not
        operate user accounts, we typically do not hold personal data tied to you. For analytics or
        ads opt-out, use the links above. For any other request, see the{' '}
        <a href="/contact/">contact page</a>.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        We may update this Privacy Policy from time to time. The "Last updated" date at the top of
        this page reflects the latest revision. Continued use of the Service after a change
        constitutes acceptance of the revised policy.
      </p>

      <h2>Contact</h2>
      <p>
        Questions or concerns? Visit the <a href="/contact/">contact page</a> — you can reach us
        through the in-app feedback button.
      </p>
    </>
  )
}
