import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { load } from 'js-yaml'

// Avoid bundling local images or components belonging only to drafts.
const base = new URL('./posts/', import.meta.url)
const pattern: string[] = import.meta.env.PROD ? [] : ['*/{es,en}.mdx']
if (import.meta.env.PROD) {
  for (const dir of readdirSync(base, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(dir.name)) throw new Error('Slug inválido: ' + dir.name)
    for (const lang of ['es', 'en']) {
      const file = dir.name + '/' + lang + '.mdx'
      const url = new URL(file, base)
      if (!existsSync(url)) continue
      const header = readFileSync(url, 'utf8').match(/^---\s*\r?\n([\s\S]*?)^---\s*$/m)
      if (!header) throw new Error('Faltan metadatos en ' + file)
      const metadata = load(header[1]) as { draft?: boolean }
      if (metadata.draft !== true) pattern.push(file)
    }
  }
}

export const collections = {
  posts: defineCollection({
    loader: pattern.length ? glob({ base, pattern }) : async () => [],
    schema: ({ image }) => z.object({
      title: z.string().min(1),
      description: z.string().min(1),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      cover: image(),
      coverAlt: z.string().default(''),
      draft: z.boolean().default(false),
    }),
  }),
}
