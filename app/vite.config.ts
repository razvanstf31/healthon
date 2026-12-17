import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { rollupOptions: { input: { index: 'index.html', scan: 'scan.html' } } },
  server: { proxy: { '/api': 'http://localhost:4180' } }, // scanarea, din `npm run server`
})
