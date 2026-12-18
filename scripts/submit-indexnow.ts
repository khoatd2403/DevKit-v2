// Submit all sitemap URLs to the IndexNow protocol after a successful deploy.
// Bing, Yandex, and Cốc Cốc all consume IndexNow directly; Google does not
// participate but the multi-engine push still pulls some traffic and lights up
// faster crawl signals than waiting for organic discovery.
//
// Runs only in CI (Netlify sets NETLIFY=true). Local builds skip the push so
// dev iterations don't ping search engines repeatedly.

import { readFileSync } from 'fs'
import { join } from 'path'
import { SITE_URL as BASE_URL } from '../site.config'

const INDEXNOW_KEY = 'a7f3e2c1b4d8956e7f0a1b2c3d4e5f6a'
const HOST = new URL(BASE_URL).host
const KEY_LOCATION = `${BASE_URL}/${INDEXNOW_KEY}.txt`

const isCI = process.env.NETLIFY === 'true' || process.env.CI === 'true'
if (!isCI && !process.argv.includes('--force')) {
  console.log('[indexnow] Skipping submission (not running in CI). Pass --force to override.')
  process.exit(0)
}

const sitemapPath = join(process.cwd(), 'dist/sitemap.xml')
const sitemap = readFileSync(sitemapPath, 'utf-8')
const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)).map(m => m[1])

if (urls.length === 0) {
  console.error('[indexnow] No URLs parsed from sitemap — aborting.')
  process.exit(1)
}

// IndexNow accepts up to 10,000 URLs per request, well above what we ship.
const body = {
  host: HOST,
  key: INDEXNOW_KEY,
  keyLocation: KEY_LOCATION,
  urlList: urls,
}

const endpoint = 'https://api.indexnow.org/IndexNow'

try {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  })
  // IndexNow returns 200 (accepted), 202 (received, pending validation), or
  // various 4xx/5xx errors. Anything else, log but don't break the deploy.
  if (res.ok) {
    console.log(`[indexnow] Submitted ${urls.length} URLs to ${endpoint} (HTTP ${res.status}).`)
  } else {
    const text = await res.text().catch(() => '')
    console.warn(`[indexnow] Endpoint returned HTTP ${res.status}. Response: ${text.slice(0, 200)}`)
  }
} catch (err) {
  console.warn('[indexnow] Submission failed:', err instanceof Error ? err.message : err)
}
