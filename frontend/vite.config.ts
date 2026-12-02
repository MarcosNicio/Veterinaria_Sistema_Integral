import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Una sola app en el puerto 5173 (permitido en el CORS del backend).
// El proxy permite compartir la app por un único túnel: con VITE_API_URL vacío el navegador llama a /api y /uploads
// en el mismo origen y Vite los reenvía al backend (sin cabecera Origin, para no chocar con el CORS).
const quitarOrigin = (proxy: { on: (ev: string, fn: (req: { removeHeader: (h: string) => void }) => void) => void }) =>
  proxy.on('proxyReq', (req) => req.removeHeader('origin'))
const aBackend = { target: 'http://localhost:8080', changeOrigin: true, configure: quitarOrigin }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, allowedHosts: true, proxy: { '/api': aBackend, '/uploads': aBackend } },
})
