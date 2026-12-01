import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { api, guardarToken, obtenerToken, registrarAlExpirar } from './api'

export type RolPersonal = 'ADMIN' | 'CAJERO'
export interface Me { idUsuario: number; correo: string; rol: string; personal?: { idPersonal: number; nombre: string; apellidos: string; telefono: string } | null }

interface Auth { usuario: Me | null; cargando: boolean; cerrarSesion: () => void }
const Ctx = createContext<Auth | null>(null)
export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error('AuthProvider ausente'); return c }

export const rutaInicio = (rol: string) => (rol === 'ADMIN' ? '/admin/inicio' : rol === 'CAJERO' ? '/caja/inicio' : rol === 'VETERINARIO' ? '/veterinario/inicio' : rol === 'CLIENTE' ? '/cliente/inicio' : '/login')

/** Navega recargando la página: así los estilos de la otra mitad de la app nunca se mezclan. */
export const irConRecarga = (ruta: string) => window.location.replace(ruta)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Me | null>(null)
  const [cargando, setCargando] = useState(Boolean(obtenerToken()))
  const cerrarSesion = useCallback(() => { guardarToken(null); setUsuario(null); irConRecarga('/login') }, [])

  useEffect(() => {
    registrarAlExpirar(cerrarSesion)
    if (!obtenerToken()) return
    api<Me>('/api/auth/me').then(setUsuario).catch(cerrarSesion).finally(() => setCargando(false))
  }, [cerrarSesion])


  const valor = useMemo(() => ({ usuario, cargando, cerrarSesion }), [usuario, cargando, cerrarSesion])
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

/** Protege un grupo de rutas por rol. */
export function RequireRol({ rol }: { rol: RolPersonal }) {
  const { usuario, cargando } = useAuth()
  if (cargando) return <p className="p-6 text-sm text-slate-500">Cargando…</p>
  if (!usuario) { irConRecarga('/login'); return null }
  if (usuario.rol !== rol) {
    if (usuario.rol === 'ADMIN' || usuario.rol === 'CAJERO') return <Navigate to={rutaInicio(usuario.rol)} replace />
    irConRecarga(rutaInicio(usuario.rol)); return null
  }
  return <Outlet />
}
