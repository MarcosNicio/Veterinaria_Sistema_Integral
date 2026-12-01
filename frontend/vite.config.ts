import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Una sola app en el puerto 5173 (permitido en el CORS del backend).
export default defineConfig({ plugins: [react(), tailwindcss()], server: { port: 5173, strictPort: true } })
