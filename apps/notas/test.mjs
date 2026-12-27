import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const cwd = mkdtempSync('./.test-')
const read = file => readFileSync(cwd + '/' + file, 'utf8')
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
  const article = read('dist/test/index.html')
  assert.match(article, /href="#conclusiones"/)
  assert.match(article, /<table>/)
  assert.match(article, /href="\/notas\/en\/"/)
  assert.equal(article.match(/<img /g).length, 2)
  publish('en', true)
  build()
  assert.match(read('dist/test/index.html'), /href="\/notas\/en\/test\/"/)
  assert.match(read('dist/en/test/index.html'), /href="\/notas\/test\/"/)
  publish('es', false)
  publish('en', false)
  build()
  assert.deepEqual(readdirSync(cwd + '/dist').sort(), ['en', 'index.html'])
  assert.deepEqual(readdirSync(cwd + '/dist/en'), ['index.html'])
} finally {
  rmSync(cwd, { force: true, recursive: true })
}
