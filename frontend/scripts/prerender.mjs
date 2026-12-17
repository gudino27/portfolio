// After `vite build` and `vite build --ssr`: put the rendered page into dist/index.html, so the text shows
// before any JavaScript has loaded, and inline the stylesheet and theme-init.js so neither costs a round trip
// before first paint (the inline script is allowed by its hash in nginx.conf's CSP).
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const dist = resolve(process.argv[2] || 'dist')
const ssr = resolve(process.argv[3] || 'dist-ssr')
const { render } = await import(pathToFileURL(resolve(ssr, 'entry-server.js')).href)

let html = readFileSync(resolve(dist, 'index.html'), 'utf8')
const body = render()
if (!html.includes('<div id="root"></div>')) throw new Error('no empty #root in index.html')
html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`)

// stylesheet: inline it (style-src allows inline); keep nothing render-blocking on the network
html = html.replace(/<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/, (_, href) =>
  `<style>${readFileSync(resolve(dist, href.slice(1)), 'utf8')}</style>`)

// theme-init.js: inline it; print the hash the CSP needs
const themeJs = readFileSync(resolve(dist, 'theme-init.js'), 'utf8').trim()
html = html.replace('<script src="/theme-init.js"></script>', `<script>${themeJs}</script>`)
const hash = createHash('sha256').update(themeJs).digest('base64')

// the inline script runs only if nginx.conf's CSP carries its hash: refuse to build a page it would block
const conf = readFileSync(resolve(dist, '..', 'nginx.conf'), 'utf8')
const csp = conf.match(/script-src [^;]*/g) || []
if (!csp.length || csp.some(s => !s.includes(`'sha256-${hash}'`) && s.includes('cloudflareinsights'))) {
  throw new Error(`nginx.conf's script-src must allow the inline theme script: add 'sha256-${hash}'`)
}

writeFileSync(resolve(dist, 'index.html'), html)
console.log(`prerendered ${Math.round(body.length / 1024)} KB of HTML into ${dist}/index.html`)
console.log(`CSP script-src needs 'sha256-${hash}'`)
