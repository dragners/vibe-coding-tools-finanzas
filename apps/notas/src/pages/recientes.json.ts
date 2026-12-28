import { getCollection } from 'astro:content'
import { getImage } from 'astro:assets'

// Astro generates this file alongside the posts. No runtime API is required.
export async function GET() {
  const posts = await getCollection('posts', post => !post.data.draft)
  posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id))

  async function recent(lang: 'es' | 'en') {
    const featured = posts.filter(p => p.id.endsWith('/' + lang)).slice(0, 3)
    return Promise.all(featured.map(async ({ id, data }, index) => {
      const image = await getImage({ src: data.cover, width: index === 0 ? 900 : 200 })
      return {
        title: data.title,
        description: data.description,
        date: data.date.toISOString().slice(0, 10),
        href: (lang === 'es' ? '/notas/' : '/notas/en/') + id.split('/')[0] + '/',
        image: image.src,
      }
    }))
  }

  return Response.json({ es: await recent('es'), en: await recent('en') })
}
