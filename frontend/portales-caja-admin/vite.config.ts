import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// El portal del personal usa el puerto 5174 (el del cliente/veterinario es el 5173); ambos están permitidos en el CORS del backend.
export default defineConfig({ plugins: [react(), tailwindcss()], server: { port: 5174, strictPort: true } })
