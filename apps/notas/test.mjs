import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const cwd = mkdtempSync('./.test-')
const read = file => readFileSync(cwd + '/' + file, 'utf8')
const recent = () => JSON.parse(read('dist/recientes.json'))
const sitemap = () => Array.from(read('dist/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g), match => match[1])
const origin = 'https://finanzas.dragner.net'
const schema = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph']
function build() {
  execFileSync(process.execPath, ['../node_modules/astro/astro.js', 'build'], {
    cwd, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  })
}
try {
  cpSync('astro.config.mjs', cwd + '/astro.config.mjs')
  cpSync('src', cwd + '/src', { recursive: true, filter: path => path !== 'src/posts' })
  cpSync('src/posts/plantilla', cwd + '/src/posts/test', { recursive: true })
  function publish(lang, enabled) {
    const file = 'src/posts/test/' + lang + '.mdx'
    writeFileSync(cwd + '/' + file, read(file).replace(/draft: (true|false)/, 'draft: ' + !enabled))
  }
  publish('es', true)
  build()
  assert.match(read('dist/index.html'), /href="\/notas\/test\/"/)
  assert.doesNotMatch(read('dist/en/index.html'), /test\//)
  for (const index of ['dist/index.html', 'dist/en/index.html']) {
    assert.doesNotMatch(read(index).split('<body>')[1], /David Gonz[áa]lez/)
    assert.equal(schema(read(index))[0]['@type'], 'Blog')
  }
  assert.ok(sitemap().includes(origin + '/notas/test/'))
  assert.ok(!sitemap().includes(origin + '/notas/en/test/'))
  assert.deepEqual(recent().en, [])
  assert.deepEqual(recent().es.map(post => post.href), ['/notas/test/'])
  const article = read('dist/test/index.html')
  assert.match(article, /<strong>David González<\/strong>/)
  assert.doesNotMatch(article, /<link rel="alternate"/)
  const [posting, breadcrumbs] = schema(article)
  assert.equal(posting['@type'], 'BlogPosting')
  assert.equal(posting.author.url, 'https://dragner.net/')
  assert.equal(posting.dateModified, undefined)
  assert.equal(posting.url, origin + '/notas/test/')
  assert.equal(breadcrumbs.itemListElement.at(-1).item, posting.url)
  assert.match(article, /href="#conclusiones"/)
  assert.match(article, /<table>/)
  assert.match(article, /hreflang="es" aria-current="page"/)
  assert.match(article, /data-mode="light"/)
  assert.match(article, /data-mode="dark"/)
  assert.match(article, /href="\/notas\/en\/"/)
  assert.equal(article.match(/<img /g).length, 2)
  publish('en', true)
  const en = 'src/posts/test/en.mdx'
  writeFileSync(cwd + '/' + en, read(en).replace('draft: false', 'draft: false\nupdated: 2027-01-01'))
  build()
  assert.equal(schema(read('dist/en/test/index.html'))[0].dateModified, '2027-01-01')
  assert.ok(read('dist/sitemap.xml').includes('/notas/en/test/</loc><lastmod>2027-01-01</lastmod>'))
  for (const path of ['', 'en/', 'test/', 'en/test/']) {
    const page = read('dist/' + path + 'index.html')
    const slug = path.replace(/^en\//, '')
    for (const [lang, prefix] of [['es', ''], ['en', 'en/']]) {
      assert.ok(page.includes(`rel="alternate" hreflang="${lang}" href="${origin}/notas/${prefix}${slug}"`))
    }
    assert.ok(sitemap().includes(origin + '/notas/' + path))
    assert.ok(page.includes(`rel="canonical" href="${origin}/notas/${path}"`))
    assert.equal(schema(page)[0].inLanguage, path.startsWith('en/') ? 'en' : 'es')
    assert.match(page, /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml,/)
    assert.match(page, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png"/)
  }
  assert.match(read('dist/test/index.html'), /href="\/notas\/en\/test\/"/)
  assert.match(read('dist/en/test/index.html'), /href="\/notas\/test\/"/)
  publish('es', false)
  publish('en', false)
  build()
  assert.deepEqual(recent(), { es: [], en: [] })
  // Astro may extract the shared stylesheet and scripts even with no posts.
  const files = readdirSync(cwd + '/dist', { recursive: true })
  assert.deepEqual(files.filter(f => !f.startsWith('_astro')).sort(), ['en', 'en/index.html', 'index.html', 'recientes.json', 'sitemap.xml'])
  assert.ok(!sitemap().some(url => url.includes('/test/')))
  assert.ok(files.filter(f => f.startsWith('_astro/')).every(f => /\.(css|js)$/.test(f)))
  for (const day of [13, 10, 11, 12]) {
    const dir = 'src/posts/post-' + day
    cpSync(cwd + '/src/posts/test', cwd + '/' + dir, { recursive: true })
    const file = dir + '/es.mdx'
    writeFileSync(cwd + '/' + file, read(file)
      .replace('draft: true', 'draft: false')
      .replace(/^date: .*$/m, 'date: 2026-12-' + day))
  }
  publish('en', true)
  build()
  assert.deepEqual(recent().es.map(p => p.date), ['2026-12-13', '2026-12-12', '2026-12-11'])
  assert.deepEqual(recent().en.map(p => p.href), ['/notas/en/test/'])
  assert.ok(sitemap().includes(origin + '/notas/post-10/'))
  assert.ok(!sitemap().includes(origin + '/notas/test/'))
} finally {
  rmSync(cwd, { force: true, recursive: true })
}
