import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'

export default defineConfig({
  site: 'https://finanzas.dragner.net',
  base: '/notas',
  trailingSlash: 'always',
  integrations: [mdx()],
})
