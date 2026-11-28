import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const API = process.env.VITE_API_TARGET || 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // Proxy API calls to FastAPI so no CORS setup is needed in dev.
    proxy: { '/api': { target: API, rewrite: (p) => p.replace(/^\/api/, '') } },
  },
  test: { environment: 'node' },
})
