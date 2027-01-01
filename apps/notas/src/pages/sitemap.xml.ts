import { getCollection } from 'astro:content'
import type { APIRoute } from 'astro'

// Docker publica este fichero en la raíz del dominio, fuera de /notas/.
export const GET: APIRoute = async ({ site }) => {
  const paths = [
    '/', '/portfoliocreator/', '/listadofondos/', '/fondoemergencia/',
    '/comparadorhipotecas/', '/comprarvsalquilar/', '/planvsfondo/',
    '/notas/', '/notas/en/',
  ]
  const entry = (path: string, updated?: Date) => {
    const lastmod = updated ? `<lastmod>${updated.toISOString().slice(0, 10)}</lastmod>` : ''
    return `  <url><loc>${new URL(path, site).href}</loc>${lastmod}</url>`
  }
  const urls = paths.map(path => entry(path))
  const posts = await getCollection('posts', post => !post.data.draft)
  for (const { id, data } of posts) {
    const [slug, lang] = id.split('/')
    urls.push(entry(`/notas/${lang === 'en' ? 'en/' : ''}${slug}/`, data.updated))
  }
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.sort().join('\n')}
</urlset>
`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
