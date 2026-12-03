import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backend = {
  target: 'http://127.0.0.1:8000',
  changeOrigin: true,
}

const apiProxy = {
  '/api': backend,
  '/docs': backend,
  '/redoc': backend,
  '/openapi.json': backend,
  '/health': backend,
}

export default defineConfig({
  root: 'frontend',
  envDir: '..',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: apiProxy,
  },
  preview: {
    proxy: apiProxy,
  },
})
