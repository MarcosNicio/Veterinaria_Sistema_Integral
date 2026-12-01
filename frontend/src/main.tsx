import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'

// Una sola app, dos "mitades" con estilos distintos (Tailwind para caja/admin, CSS propio para cliente/veterinario).
// Cada mitad se carga bajo demanda y trae sus propios estilos; un mismo login (/login) decide a cuál ir según el rol.
// Para que los estilos nunca se mezclen, al cambiar de mitad (login/logout del personal) se recarga la página.
const Personal = lazy(() => import('./PersonalApp'))
const Cliente = lazy(() => import('./cliente/ClienteApp.jsx'))

const esPersonal = /^\/(admin|caja)(\/|$)/.test(window.location.pathname)
const Raiz = esPersonal ? Personal : Cliente

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}><Raiz /></Suspense>
  </StrictMode>,
)
