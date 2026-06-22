import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/analyze':  'http://localhost:8000',
      '/history':  'http://localhost:8000',
      '/news':     'http://localhost:8000',
      '/watchlist':'http://localhost:8000',
      '/chart':    'http://localhost:8000',
      '/rankings': { target: 'http://localhost:8000', changeOrigin: true },
      '/analyst':  'http://localhost:8000',
      '/markets':  'http://localhost:8000',
    },
  },
})
