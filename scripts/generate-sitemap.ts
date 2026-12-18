import { writeFileSync, readFileSync, existsSync, statSync } from 'fs'
import { execSync } from 'child_process'
import { join } from 'path'
import { tools, categories } from '../src/tools-registry'
import { SITE_URL as BASE_URL } from '../site.config'
import { loadAllPosts } from './blog-fs'

const today = new Date().toISOString().split('T')[0]
const blogPosts = loadAllPosts()

// Parse src/lazyToolComponents.ts to map tool id → source file path.
// Each entry looks like:  'json-formatter': lazy(() => import('./tools/JsonFormatter')),
const lazyMapSrc = readFileSync(join(process.cwd(), 'src/lazyToolComponents.ts'), 'utf-8')
const toolFileMap = new Map<string, string>()
for (const m of lazyMapSrc.matchAll(/'([^']+)':\s*lazy\(\(\)\s*=>\s*import\('\.\/(tools\/[^']+)'\)\)/g)) {
  toolFileMap.set(m[1], `src/${m[2]}.tsx`)
}

// Get last-modified date of a file from git history. Fall back to filesystem
// mtime, then to today. Used so Google doesn't see every URL claiming the same
// build-day lastmod (a known spam signal that gets ignored).
const mtimeCache = new Map<string, string>()
function gitMtime(file: string): string {
  if (mtimeCache.has(file)) return mtimeCache.get(file)!
  let date = today
  if (existsSync(file)) {
    try {
      const out = execSync(`git log -1 --format=%cI -- "${file}"`, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] }).trim()
      if (out) {
        date = out.split('T')[0]
      } else {
        date = statSync(file).mtime.toISOString().split('T')[0]
      }
    } catch {
      date = statSync(file).mtime.toISOString().split('T')[0]
    }
  }
  mtimeCache.set(file, date)
  return date
}

function maxDate(dates: string[]): string {
  return dates.filter(Boolean).sort().pop() || today
}

const registryMtime = gitMtime('src/tools-registry.ts')
const categoryContentMtime = gitMtime('src/i18n/categoryContent.ts')

const urls: Array<{ loc: string; priority: string; changefreq: string; lastmod: string }> = [
  { loc: `${BASE_URL}/`, priority: '1.0', changefreq: 'weekly', lastmod: maxDate([registryMtime, gitMtime('index.html')]) },
  { loc: `${BASE_URL}/tools/`, priority: '0.8', changefreq: 'weekly', lastmod: registryMtime },
  { loc: `${BASE_URL}/blog/`, priority: '0.8', changefreq: 'weekly', lastmod: maxDate(blogPosts.map(p => p.date || today)) },
  { loc: `${BASE_URL}/about/`, priority: '0.5', changefreq: 'monthly', lastmod: gitMtime('src/pages/About.tsx') },
  { loc: `${BASE_URL}/contact/`, priority: '0.4', changefreq: 'yearly', lastmod: gitMtime('src/pages/Contact.tsx') },
  { loc: `${BASE_URL}/privacy/`, priority: '0.3', changefreq: 'yearly', lastmod: gitMtime('src/pages/Privacy.tsx') },
  { loc: `${BASE_URL}/terms/`, priority: '0.3', changefreq: 'yearly', lastmod: gitMtime('src/pages/Terms.tsx') },
]

// Category landing pages — lastmod = max(any tool in cat, categoryContent.ts)
for (const c of categories) {
  if (c.id === 'all') continue
  const toolDates = tools.filter(t => t.category === c.id).map(t => {
    const f = toolFileMap.get(t.id)
    return f ? gitMtime(f) : today
  })
  urls.push({
    loc: `${BASE_URL}/${c.id}-tools/`,
    priority: '0.8',
    changefreq: 'weekly',
    lastmod: maxDate([categoryContentMtime, ...toolDates]),
  })
}

// Tool pages — lastmod = mtime of the tool's own React component (most accurate
// signal). Falls back to registry mtime only when no component file is mapped.
// Intentionally not taking max(comp, registry): if registry is touched without
// the tool code changing (e.g. adding a new sibling tool), this tool's
// prerendered HTML still has effectively the same content, and bumping its
// lastmod would just dilute the signal across all tools.
for (const t of tools) {
  const f = toolFileMap.get(t.id)
  urls.push({
    loc: `${BASE_URL}/${t.category}-tools/${t.id}/`,
    priority: t.popular ? '0.9' : '0.7',
    changefreq: 'monthly',
    lastmod: f ? gitMtime(f) : registryMtime,
  })
}

// Blog posts — use post date (already accurate, set in frontmatter)
for (const p of blogPosts) {
  urls.push({
    loc: `${BASE_URL}/blog/${p.slug}/`,
    priority: '0.7',
    changefreq: 'monthly',
    lastmod: p.date || today,
  })
}

// Blog tag pages are intentionally excluded: they are thin listing pages
// (noindex, follow) and should not be submitted for indexing.

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>`

writeFileSync('public/sitemap.xml', xml)
writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${BASE_URL}/sitemap.xml\n`)
console.log(`Generated sitemap with ${urls.length} URLs (lastmod sourced from git history)`)
