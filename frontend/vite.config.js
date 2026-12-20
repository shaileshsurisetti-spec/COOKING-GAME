import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // Allow the sandbox preview host (and any other host) through Vite's
    // host check so the app loads in the browser.
    allowedHosts: true,
    // Browser-facing calls use relative `/api/*` URLs; the dev server proxies
    // them to the FastAPI backend at http://localhost:8000.
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
