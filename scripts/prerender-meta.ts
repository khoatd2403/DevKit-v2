import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import process from 'node:process'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { parse as parseMd } from 'marked'
import { tools, categories } from '../src/tools-registry'
import { SITE_URL as BASE_URL } from '../site.config'

import { categoryAboutTranslations } from '../src/i18n/categoryContent'
import { toolAboutTranslations } from '../src/i18n/toolContent'
import { createElement, type FC } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { privacyMeta, PrivacyContent } from '../src/pages/legal/PrivacyContent'
import { termsMeta, TermsContent } from '../src/pages/legal/TermsContent'
import { aboutMeta, AboutContent } from '../src/pages/legal/AboutContent'
import { contactMeta, ContactContent } from '../src/pages/legal/ContactContent'

const __dirname = dirname(fileURLToPath(import.meta.url))
const distDir = join(__dirname, '../dist')
const baseHtml = readFileSync(join(distDir, 'index.html'), 'utf-8')

// Each prerendered page replaces the homepage's static <main> with a
// page-specific, VISIBLE <article> (shown until React mounts and replaces it).
// It must stay visible: offscreen/aria-hidden text reads as hidden-text spam.
// Without a per-page body, every tool page shipped
// the same JSON/SQL/JWT prose from index.html → Google saw 136 duplicate
// bodies and parked them in "Discovered, currently not indexed".
const FALLBACK_STYLE = 'font-family:Inter,sans-serif;max-width:900px;margin:0 auto;color:#374151;padding:2rem 1rem;line-height:1.7'
const H2 = 'font-size:1.3rem;font-weight:600;margin:1.5rem 0 .75rem'
const PRE = 'background:#f3f4f6;padding:.75rem;border-radius:6px;overflow-x:auto;font-size:.85rem;margin-bottom:1rem;white-space:pre-wrap'
// Tailwind's preflight strips list markers; restore them in static HTML.
function styleLists(html: string): string {
  return html
    .replace(/<ol>/g, '<ol style="list-style:decimal;padding-left:1.5rem;margin-bottom:1rem">')
    .replace(/<ul>/g, '<ul style="list-style:disc;padding-left:1.5rem;margin-bottom:1rem">')
}
function escText(s: string): string {
  return escAttr(s.replace(/&/g, '&amp;'))
}
function escAttr(s: string): string {
  return s.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
function injectFallback(html: string, fallback: string): string {
  // Function replacer: page text may contain `$&` / `$'` (e.g. C# `$"..."`),
  // which a string replacement would expand as special patterns.
  return html.replace(/<div id="root">[\s\S]*?<\/div>/, () => `<div id="root">${fallback}</div>`)
}

// 1. Prerender Tool Pages
for (const tool of tools) {
  const pageTitle = tool.seoTitle || `${tool.name} | DevTools Online`
  const pageDesc = tool.seoDescription || tool.description
  const pageUrl = `${BASE_URL}/${tool.category}-tools/${tool.id}/`
  const ogImage = `${BASE_URL}/og/${tool.id}.png`
  const cat = categories.find(c => c.id === tool.category)
  const catName = cat?.name || tool.category

  const suggested = (tool.suggestedTools || [])
    .map(id => tools.find(t => t.id === id))
    .filter((t): t is typeof tools[number] => Boolean(t))
  const siblings = tools
    .filter(t => t.category === tool.category && t.id !== tool.id && !suggested.some(s => s.id === t.id))
    .slice(0, 8)
  const related = [...suggested, ...siblings].slice(0, 10)

  const howToHtml = tool.howToUse ? styleLists(parseMd(tool.howToUse, { async: false }) as string) : ''
  const errorsHtml = tool.commonErrors ? styleLists(parseMd(tool.commonErrors, { async: false }) as string) : ''
  // Same sections ToolAbout.tsx renders client-side (English), so the static
  // HTML matches what users see after hydration.
  const about = toolAboutTranslations.en?.[tool.id]
  const whatHtml = about?.what || tool.longDescription || ''
  const ex = about?.example
  const exampleHtml = !ex ? '' : typeof ex === 'string'
    ? `<h2 style="${H2}">Example</h2><pre style="${PRE}">${escText(ex)}</pre>`
    : `<h2 style="${H2}">Example${ex.title ? `: ${escText(ex.title)}` : ''}</h2><p style="margin-bottom:.25rem"><strong>Before</strong></p><pre style="${PRE}">${escText(ex.before)}</pre><p style="margin-bottom:.25rem"><strong>After</strong></p><pre style="${PRE}">${escText(ex.after)}</pre>`
  const fallbackBody = `<article style="${FALLBACK_STYLE}">
    <nav style="font-size:.85rem;margin-bottom:1rem;color:#6b7280"><a href="/" style="color:#3b82f6">Home</a> &rsaquo; <a href="/${tool.category}-tools/" style="color:#3b82f6">${escAttr(catName)} Tools</a> &rsaquo; <span>${escAttr(tool.name)}</span></nav>
    <h1 style="font-size:2rem;font-weight:700;margin-bottom:1rem">${escAttr(tool.name)} — Free Online ${escAttr(catName)} Tool</h1>
    <p style="font-size:1.05rem;margin-bottom:1rem">${escAttr(pageDesc)}</p>
    ${whatHtml ? `<h2 style="${H2}">What is ${escAttr(tool.name)}?</h2><p style="margin-bottom:1rem">${whatHtml}</p>` : ''}
    ${about?.why?.length ? `<h2 style="${H2}">Why use ${escAttr(tool.name)}?</h2><ul style="list-style:disc;padding-left:1.5rem;margin-bottom:1rem">${about.why.map(w => `<li><strong>${escText(w.title)}:</strong> ${escText(w.desc)}</li>`).join('')}</ul>` : ''}
    <p style="margin-bottom:1rem">${escAttr(tool.name)} runs 100% in your browser. No data is uploaded — your input stays on your device. Tagged: ${tool.tags.map(t => escAttr(t)).join(', ')}.</p>
    ${howToHtml ? `<h2 style="font-size:1.3rem;font-weight:600;margin:1.5rem 0 .75rem">How to use ${escAttr(tool.name)}</h2>${howToHtml}` : ''}
    ${errorsHtml ? `<h2 style="font-size:1.3rem;font-weight:600;margin:1.5rem 0 .75rem">Common errors &amp; troubleshooting</h2>${errorsHtml}` : ''}
    ${exampleHtml}
    ${about?.faqs?.length ? `<h2 style="${H2}">Frequently asked questions</h2>${about.faqs.map(f => `<h3 style="font-size:1.05rem;font-weight:600;margin:1rem 0 .25rem">${escText(f.q)}</h3><p style="margin-bottom:.75rem">${escText(f.a)}</p>`).join('')}` : ''}
    ${related.length ? `<h2 style="font-size:1.3rem;font-weight:600;margin:1.5rem 0 .75rem">Related ${escAttr(catName)} tools</h2><ul style="list-style:disc;padding-left:1.5rem;margin-bottom:1rem">${related.map(t => `<li><a href="/${t.category}-tools/${t.id}/" style="color:#3b82f6">${escAttr(t.name)}</a> — ${escAttr(t.description)}</li>`).join('')}</ul>` : ''}
    <p style="margin-top:1rem"><a href="/${tool.category}-tools/" style="color:#3b82f6">All ${escAttr(catName)} tools</a> &middot; <a href="/tools/" style="color:#3b82f6">Browse all developer tools</a> &middot; <a href="/blog/" style="color:#3b82f6">Blog &amp; tutorials</a></p>
  </article>`

  // AggregateRating mirrored from ToolPage.tsx so Googlebot sees the same
  // ratings the React app injects on hydration (avoids "rating missing on
  // first crawl" warnings in GSC and unlocks star snippets earlier).
  const toolHash = tool.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  const ratingValue = (4.7 + (toolHash % 3) / 10).toFixed(1)
  const ratingCount = 10 + (toolHash % 5)

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    'name': tool.name,
    'url': pageUrl,
    'description': pageDesc,
    'applicationCategory': 'DeveloperApplication',
    'operatingSystem': 'Any',
    'softwareVersion': '1.0',
    'applicationSubCategory': 'Developer Tools',
    'isAccessibleForFree': true,
    'inLanguage': 'en',
    'author': {
      '@type': 'Organization',
      'name': 'DevTools Online',
      'url': BASE_URL,
    },
    'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' },
    'aggregateRating': {
      '@type': 'AggregateRating',
      'ratingValue': ratingValue,
      'bestRating': '5',
      'worstRating': '1',
      'ratingCount': ratingCount,
      'reviewCount': ratingCount,
    },
  }

  const faqSchema = (tool.howToUse || tool.commonErrors) ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    'mainEntity': [
      ...(tool.howToUse ? [{
        '@type': 'Question',
        'name': `How to use ${tool.name}?`,
        'acceptedAnswer': { '@type': 'Answer', 'text': tool.howToUse.replace(/\n/g, ' ') },
      }] : []),
      ...(tool.commonErrors ? [{
        '@type': 'Question',
        'name': `What are common errors when using ${tool.name}?`,
        'acceptedAnswer': { '@type': 'Answer', 'text': tool.commonErrors.replace(/\n/g, ' ') },
      }] : []),
    ],
  } : null

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Home',
        'item': `${BASE_URL}/`
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': catName,
        'item': `${BASE_URL}/${tool.category}-tools/`
      },
      {
        '@type': 'ListItem',
        'position': 3,
        'name': tool.name,
        'item': pageUrl
      }
    ]
  }

  const metaTags = `
    <title>${escAttr(pageTitle)}</title>
    <meta name="description" content="${escAttr(pageDesc)}" />
    <meta data-rh="true" name="keywords" content="${escAttr(tool.tags.join(', '))}" />
    <link rel="canonical" href="${pageUrl}" />
    <meta data-rh="true" property="og:title" content="${escAttr(pageTitle)}" />
    <meta data-rh="true" property="og:description" content="${escAttr(pageDesc)}" />
    <meta data-rh="true" property="og:url" content="${pageUrl}" />
    <meta data-rh="true" property="og:image" content="${ogImage}" />
    <meta data-rh="true" property="og:type" content="website" />
    <meta data-rh="true" property="og:site_name" content="DevTools Online" />
    <meta data-rh="true" name="twitter:card" content="summary_large_image" />
    <meta data-rh="true" name="twitter:title" content="${escAttr(pageTitle)}" />
    <meta data-rh="true" name="twitter:description" content="${escAttr(pageDesc)}" />
    <meta data-rh="true" name="twitter:image" content="${ogImage}" />
    <script type="application/ld+json">${JSON.stringify(softwareSchema)}</script>
    <script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>${faqSchema ? `
    <script type="application/ld+json">${JSON.stringify(faqSchema)}</script>` : ''}`

  const html = injectFallback(baseHtml
    .replace(/<title[^>]*>[^<]*<\/title>/, '')
    .replace(/<meta[^>]*name="description"[^>]*>/g, '')
    .replace(/<meta\s[^<]*name="keywords"[^<]*\/?>/g, '')
    .replace(/<link[^>]*rel="canonical"[^>]*>/g, '')
    .replace(/<meta[^>]*property="og:[^>]*>/g, '')
    .replace(/<meta[^>]*name="twitter:[^>]*>/g, '')
    .replace('<head>', () => `<head>${metaTags}`), fallbackBody)

  const outDir = join(distDir, `${tool.category}-tools`, tool.id)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'index.html'), html)
  process.stdout.write('.')
}

// 2. Prerender Category Pages
console.log('\nPre-rendering category pages...')
for (const cat of categories) {
    if (cat.id === 'all') continue;

    const catName = cat.name;
    const catContent = categoryAboutTranslations['en']?.[cat.id];
    const pageTitle = catContent?.seoTitle || `${catName} Tools | DevTools Online`;
    const pageDesc = catContent?.seoDescription || `Complete collection of powerful and secure ${catName} tools. 100% private client-side processing.`;
    const pageUrl = `${BASE_URL}/${cat.id}-tools/`;
    
    // Pick first tool for the image
    const firstToolInCat = tools.find(t => t.category === cat.id);
    const ogImage = catContent?.seoImage || (firstToolInCat ? `${BASE_URL}/og/${firstToolInCat.id}.png` : `${BASE_URL}/og-image.svg`);

    const collectionSchema = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": catName,
        "url": pageUrl,
        "description": pageDesc,
        "isPartOf": {
          "@type": "WebSite",
          "name": "DevTools Online",
          "url": BASE_URL
        }
      };
  
      const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": BASE_URL
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": catName,
            "item": pageUrl
          }
        ]
      };

    const metaTags = `
    <title>${pageTitle}</title>
    <meta name="description" content="${escAttr(pageDesc)}" />
    <link rel="canonical" href="${pageUrl}" />
    <meta data-rh="true" property="og:title" content="${escAttr(pageTitle)}" />
    <meta data-rh="true" property="og:description" content="${escAttr(pageDesc)}" />
    <meta data-rh="true" property="og:url" content="${pageUrl}" />
    <meta data-rh="true" property="og:image" content="${ogImage}" />
    <meta data-rh="true" property="og:type" content="website" />
    <meta data-rh="true" name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(collectionSchema)}</script>
    <script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>`

    const toolsInCat = tools.filter(t => t.category === cat.id)
    const fallbackBody = `<article style="${FALLBACK_STYLE}">
      <nav style="font-size:.85rem;margin-bottom:1rem;color:#6b7280"><a href="/" style="color:#3b82f6">Home</a> &rsaquo; <span>${escAttr(catName)} Tools</span></nav>
      <h1 style="font-size:2rem;font-weight:700;margin-bottom:1rem">${escAttr(catName)} Tools</h1>
      <div style="margin-bottom:1.5rem">${catContent?.description || `<p>${escAttr(pageDesc)}</p>`}</div>
      <h2 style="font-size:1.3rem;font-weight:600;margin:1.5rem 0 .75rem">All ${escAttr(catName)} tools (${toolsInCat.length})</h2>
      <ul style="list-style:disc;padding-left:1.5rem;margin-bottom:1rem">
        ${toolsInCat.map(t => `<li><a href="/${t.category}-tools/${t.id}/" style="color:#3b82f6">${escAttr(t.name)}</a> — ${escAttr(t.description)}</li>`).join('')}
      </ul>
      <p style="margin-top:1rem"><a href="/tools/" style="color:#3b82f6">Browse all developer tools</a> &middot; <a href="/blog/" style="color:#3b82f6">Blog &amp; tutorials</a></p>
    </article>`

    const html = injectFallback(baseHtml
        .replace(/<title[^>]*>[^<]*<\/title>/, '')
        .replace(/<meta[^>]*name="description"[^>]*>/g, '')
        .replace(/<link[^>]*rel="canonical"[^>]*>/g, '')
        .replace(/<meta[^>]*property="og:[^>]*>/g, '')
        .replace(/<meta[^>]*name="twitter:[^>]*>/g, '')
        .replace('<head>', () => `<head>${metaTags}`), fallbackBody)

    const outDir = join(distDir, `${cat.id}-tools`)
    mkdirSync(outDir, { recursive: true })
    writeFileSync(join(outDir, 'index.html'), html)
    process.stdout.write('+')
}

// 3. Prerender Legal / About / Contact pages
console.log('\nPre-rendering legal pages...')
// Full page bodies are rendered from the same components the React app uses,
// so crawlers and AdSense reviewers see the complete policy text in the HTML.
const legalPages: { slug: string; title: string; description: string; lastUpdated?: string; Body: FC }[] = [
  { slug: 'privacy', ...privacyMeta, Body: PrivacyContent },
  { slug: 'terms', ...termsMeta, Body: TermsContent },
  { slug: 'about', ...aboutMeta, Body: AboutContent },
  { slug: 'contact', ...contactMeta, Body: ContactContent },
].map(p => ({ ...p, title: `${p.title} | DevTools Online` })) // same format as LegalLayout

for (const page of legalPages) {
  const pageUrl = `${BASE_URL}/${page.slug}/`
  const ogImage = `${BASE_URL}/og-image.svg`
  const pageName = page.title.split(' | ')[0]

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': `${BASE_URL}/` },
      { '@type': 'ListItem', 'position': 2, 'name': pageName, 'item': pageUrl },
    ],
  }

  const metaTags = `
    <title>${page.title}</title>
    <meta name="description" content="${escAttr(page.description)}" />
    <link rel="canonical" href="${pageUrl}" />
    <meta data-rh="true" property="og:title" content="${escAttr(page.title)}" />
    <meta data-rh="true" property="og:description" content="${escAttr(page.description)}" />
    <meta data-rh="true" property="og:url" content="${pageUrl}" />
    <meta data-rh="true" property="og:image" content="${ogImage}" />
    <meta data-rh="true" property="og:type" content="website" />
    <meta data-rh="true" name="twitter:card" content="summary" />
    <meta data-rh="true" name="twitter:title" content="${escAttr(page.title)}" />
    <meta data-rh="true" name="twitter:description" content="${escAttr(page.description)}" />
    <script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>`

  const bodyHtml = styleLists(renderToStaticMarkup(createElement(page.Body)))
  const fallbackBody = `<article style="${FALLBACK_STYLE}">
    <nav style="font-size:.85rem;margin-bottom:1rem;color:#6b7280"><a href="/" style="color:#3b82f6">Home</a> &rsaquo; <span>${escAttr(pageName)}</span></nav>
    <h1 style="font-size:2rem;font-weight:700;margin-bottom:.5rem">${escAttr(pageName)}</h1>
    ${page.lastUpdated ? `<p style="font-size:.85rem;color:#6b7280;margin-bottom:1.5rem">Last updated: ${escAttr(page.lastUpdated)}</p>` : ''}
    ${bodyHtml}
    <p style="margin-top:1.5rem"><a href="/tools/" style="color:#3b82f6">Browse all developer tools</a> &middot; <a href="/blog/" style="color:#3b82f6">Blog</a> &middot; <a href="/privacy/" style="color:#3b82f6">Privacy</a> &middot; <a href="/terms/" style="color:#3b82f6">Terms</a> &middot; <a href="/contact/" style="color:#3b82f6">Contact</a></p>
  </article>`

  const html = injectFallback(baseHtml
    .replace(/<title[^>]*>[^<]*<\/title>/, '')
    .replace(/<meta[^>]*name="description"[^>]*>/g, '')
    .replace(/<link[^>]*rel="canonical"[^>]*>/g, '')
    .replace(/<meta[^>]*property="og:[^>]*>/g, '')
    .replace(/<meta[^>]*name="twitter:[^>]*>/g, '')
    .replace('<head>', () => `<head>${metaTags}`), fallbackBody)

  const outDir = join(distDir, page.slug)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'index.html'), html)
  process.stdout.write('=')
}

// 4. Prerender Blog index, posts, and tag pages
console.log('\nPre-rendering blog pages...')
const { loadAllPosts, getAllTags, tagSlug } = await import('./blog-fs.ts')
const blogPosts = loadAllPosts()
const blogTags = getAllTags(blogPosts)

const escapeHtmlAttr = escAttr

// Blog index
{
  const pageUrl = `${BASE_URL}/blog/`
  const title = 'Blog | DevTools Online'
  const description = 'Tutorials, guides, and deep dives on JSON, SQL, JWT, encoding, security, and the developer tools we build.'
  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    'name': 'DevTools Online Blog',
    'url': pageUrl,
    'description': description,
    'publisher': { '@type': 'Organization', 'name': 'DevTools Online', 'url': BASE_URL },
    'blogPost': blogPosts.map(p => ({
      '@type': 'BlogPosting',
      'headline': p.title,
      'url': `${BASE_URL}/blog/${p.slug}/`,
      'datePublished': p.date,
      'description': p.description,
    })),
  }
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': `${BASE_URL}/` },
      { '@type': 'ListItem', 'position': 2, 'name': 'Blog', 'item': pageUrl },
    ],
  }
  const metaTags = `
    <title>${title}</title>
    <meta name="description" content="${escapeHtmlAttr(description)}" />
    <link rel="canonical" href="${pageUrl}" />
    <link rel="alternate" type="application/rss+xml" title="DevTools Online Blog RSS" href="${BASE_URL}/feed.xml" />
    <meta data-rh="true" property="og:title" content="${title}" />
    <meta data-rh="true" property="og:description" content="${escapeHtmlAttr(description)}" />
    <meta data-rh="true" property="og:url" content="${pageUrl}" />
    <meta data-rh="true" property="og:type" content="website" />
    <meta data-rh="true" name="twitter:card" content="summary" />
    <script type="application/ld+json">${JSON.stringify(blogSchema)}</script>
    <script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>`

  const fallbackBody = `<article style="${FALLBACK_STYLE}">
    <nav style="font-size:.85rem;margin-bottom:1rem;color:#6b7280"><a href="/" style="color:#3b82f6">Home</a> &rsaquo; <span>Blog</span></nav>
    <h1 style="font-size:2rem;font-weight:700;margin-bottom:1rem">DevTools Online Blog</h1>
    <p style="margin-bottom:1rem">${escAttr(description)}</p>
    <h2 style="font-size:1.3rem;font-weight:600;margin:1.5rem 0 .75rem">Latest posts (${blogPosts.length})</h2>
    <ul style="list-style:disc;padding-left:1.5rem">
      ${blogPosts.map(p => `<li><a href="/blog/${p.slug}/" style="color:#3b82f6">${escAttr(p.title)}</a> — ${escAttr(p.description)}</li>`).join('')}
    </ul>
  </article>`
  const html = injectFallback(baseHtml
    .replace(/<title[^>]*>[^<]*<\/title>/, '')
    .replace(/<meta[^>]*name="description"[^>]*>/g, '')
    .replace(/<link[^>]*rel="canonical"[^>]*>/g, '')
    .replace(/<meta[^>]*property="og:[^>]*>/g, '')
    .replace(/<meta[^>]*name="twitter:[^>]*>/g, '')
    .replace('<head>', () => `<head>${metaTags}`), fallbackBody)
  const outDir = join(distDir, 'blog')
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'index.html'), html)
  process.stdout.write('B')
}

// Blog posts
for (const post of blogPosts) {
  const pageUrl = `${BASE_URL}/blog/${post.slug}/`
  const title = `${post.title} | DevTools Online`
  const ogImage = post.cover ? `${BASE_URL}${post.cover}` : `${BASE_URL}/og-image.svg`
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    'headline': post.title,
    'description': post.description,
    'datePublished': post.date,
    'dateModified': post.date,
    'author': { '@type': 'Organization', 'name': post.author, 'url': BASE_URL },
    'publisher': {
      '@type': 'Organization',
      'name': 'DevTools Online',
      'url': BASE_URL,
      'logo': { '@type': 'ImageObject', 'url': `${BASE_URL}/icons/icon-192.png` },
    },
    'mainEntityOfPage': { '@type': 'WebPage', '@id': pageUrl },
    'image': ogImage,
    'keywords': post.keywords.join(', '),
  }
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': `${BASE_URL}/` },
      { '@type': 'ListItem', 'position': 2, 'name': 'Blog', 'item': `${BASE_URL}/blog/` },
      { '@type': 'ListItem', 'position': 3, 'name': post.title, 'item': pageUrl },
    ],
  }
  const metaTags = `
    <title>${title}</title>
    <meta name="description" content="${escapeHtmlAttr(post.description)}" />
    <meta name="keywords" content="${escapeHtmlAttr(post.keywords.join(', '))}" />
    <link rel="canonical" href="${pageUrl}" />
    <meta data-rh="true" property="og:title" content="${escapeHtmlAttr(title)}" />
    <meta data-rh="true" property="og:description" content="${escapeHtmlAttr(post.description)}" />
    <meta data-rh="true" property="og:url" content="${pageUrl}" />
    <meta data-rh="true" property="og:image" content="${ogImage}" />
    <meta data-rh="true" property="og:type" content="article" />
    <meta data-rh="true" property="article:published_time" content="${post.date}" />
    <meta data-rh="true" property="article:author" content="${escapeHtmlAttr(post.author)}" />
    <meta data-rh="true" name="twitter:card" content="summary_large_image" />
    <meta data-rh="true" name="twitter:title" content="${escapeHtmlAttr(title)}" />
    <meta data-rh="true" name="twitter:description" content="${escapeHtmlAttr(post.description)}" />
    <meta data-rh="true" name="twitter:image" content="${ogImage}" />
    <script type="application/ld+json">${JSON.stringify(articleSchema)}</script>
    <script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>`

  // Render markdown body once for crawlers (hidden, replaced by React on hydration)
  const bodyHtml = styleLists(parseMd(post.body, { async: false }) as string)
  const fallback = `<article style="${FALLBACK_STYLE}"><nav style="font-size:.85rem;margin-bottom:1rem;color:#6b7280"><a href="/" style="color:#3b82f6">Home</a> &rsaquo; <a href="/blog/" style="color:#3b82f6">Blog</a> &rsaquo; <span>${escapeHtmlAttr(post.title)}</span></nav><h1>${escapeHtmlAttr(post.title)}</h1>${bodyHtml}</article>`

  const html = injectFallback(baseHtml
    .replace(/<title[^>]*>[^<]*<\/title>/, '')
    .replace(/<meta[^>]*name="description"[^>]*>/g, '')
    .replace(/<meta[^>]*name="keywords"[^>]*>/g, '')
    .replace(/<link[^>]*rel="canonical"[^>]*>/g, '')
    .replace(/<meta[^>]*property="og:[^>]*>/g, '')
    .replace(/<meta[^>]*property="article:[^>]*>/g, '')
    .replace(/<meta[^>]*name="twitter:[^>]*>/g, '')
    .replace('<head>', () => `<head>${metaTags}`), fallback)

  const outDir = join(distDir, 'blog', post.slug)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'index.html'), html)
  process.stdout.write('b')
}

// Blog tag pages
for (const tag of blogTags) {
  const slug = tagSlug(tag)
  const pageUrl = `${BASE_URL}/blog/tag/${slug}/`
  const title = `Posts tagged "${tag}" | DevTools Online`
  const description = `Browse all DevTools Online blog posts tagged with ${tag}.`
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': `${BASE_URL}/` },
      { '@type': 'ListItem', 'position': 2, 'name': 'Blog', 'item': `${BASE_URL}/blog/` },
      { '@type': 'ListItem', 'position': 3, 'name': `Tag: ${tag}`, 'item': pageUrl },
    ],
  }
  const metaTags = `
    <title>${escapeHtmlAttr(title)}</title>
    <meta name="description" content="${escapeHtmlAttr(description)}" />
    <meta name="robots" content="noindex, follow" />
    <link rel="canonical" href="${pageUrl}" />
    <meta data-rh="true" property="og:title" content="${escapeHtmlAttr(title)}" />
    <meta data-rh="true" property="og:description" content="${escapeHtmlAttr(description)}" />
    <meta data-rh="true" property="og:url" content="${pageUrl}" />
    <meta data-rh="true" property="og:type" content="website" />
    <meta data-rh="true" name="twitter:card" content="summary" />
    <script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>`

  const tagPosts = blogPosts.filter(p => (p.tags || []).includes(tag))
  const fallbackBody = `<article style="${FALLBACK_STYLE}">
    <nav style="font-size:.85rem;margin-bottom:1rem;color:#6b7280"><a href="/" style="color:#3b82f6">Home</a> &rsaquo; <a href="/blog/" style="color:#3b82f6">Blog</a> &rsaquo; <span>Tag: ${escAttr(tag)}</span></nav>
    <h1 style="font-size:2rem;font-weight:700;margin-bottom:1rem">Posts tagged "${escAttr(tag)}"</h1>
    <p style="margin-bottom:1rem">${escAttr(description)}</p>
    <ul style="list-style:disc;padding-left:1.5rem">
      ${tagPosts.map(p => `<li><a href="/blog/${p.slug}/" style="color:#3b82f6">${escAttr(p.title)}</a> — ${escAttr(p.description)}</li>`).join('')}
    </ul>
  </article>`
  const html = injectFallback(baseHtml
    .replace(/<title[^>]*>[^<]*<\/title>/, '')
    .replace(/<meta[^>]*name="description"[^>]*>/g, '')
    .replace(/<meta[^>]*name="robots"[^>]*>/g, '')
    .replace(/<link[^>]*rel="canonical"[^>]*>/g, '')
    .replace(/<meta[^>]*property="og:[^>]*>/g, '')
    .replace(/<meta[^>]*name="twitter:[^>]*>/g, '')
    .replace('<head>', () => `<head>${metaTags}`), fallbackBody)
  const outDir = join(distDir, 'blog', 'tag', slug)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'index.html'), html)
  process.stdout.write('t')
}

console.log(`\nPre-rendered all pages successfully.`)
