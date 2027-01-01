import { toolSeo } from '../shared/toolSeo'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react(), toolSeo()],
  base: '/portfoliocreator/',
  server: { host: true, port: 5173 }
})
