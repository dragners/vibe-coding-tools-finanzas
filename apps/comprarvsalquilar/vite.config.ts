import { toolSeo } from '../shared/toolSeo';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/comprarvsalquilar/',
  plugins: [react(), toolSeo()]
});
