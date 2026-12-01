import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { api, guardarToken, obtenerToken, registrarAlExpirar } from './api'

export type RolPersonal = 'ADMIN' | 'CAJERO'
export interface Me { idUsuario: number; correo: string; rol: string; personal?: { idPersonal: number; nombre: string; apellidos: string; telefono: string } | null }

interface Auth { usuario: Me | null; cargando: boolean; iniciarSesion: (correo: string, password: string) => Promise<Me>; cerrarSesion: () => void }
const Ctx = createContext<Auth | null>(null)
export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error('AuthProvider ausente'); return c }

export const rutaInicio = (rol: string) => (rol === 'ADMIN' ? '/admin/inicio' : rol === 'CAJERO' ? '/caja/inicio' : '/')

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Me | null>(null)
  const [cargando, setCargando] = useState(Boolean(obtenerToken()))
  const cerrarSesion = useCallback(() => { guardarToken(null); setUsuario(null) }, [])

  useEffect(() => {
    registrarAlExpirar(cerrarSesion)
    if (!obtenerToken()) return
    api<Me>('/api/auth/me').then(setUsuario).catch(cerrarSesion).finally(() => setCargando(false))
  }, [cerrarSesion])

  const iniciarSesion = useCallback(async (correo: string, password: string) => {
    const auth = await api<{ token: string }>('/api/auth/login', { method: 'POST', body: { correo, password } })
    guardarToken(auth.token)
    const me = await api<Me>('/api/auth/me')
    if (me.rol !== 'ADMIN' && me.rol !== 'CAJERO') { guardarToken(null); throw new Error('Esta cuenta no pertenece al personal de caja o administración.') }
    setUsuario(me)
    return me
  }, [])

  const valor = useMemo(() => ({ usuario, cargando, iniciarSesion, cerrarSesion }), [usuario, cargando, iniciarSesion, cerrarSesion])
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

/** Protege un grupo de rutas por rol. */
export function RequireRol({ rol }: { rol: RolPersonal }) {
  const { usuario, cargando } = useAuth()
  if (cargando) return <p className="p-6 text-sm text-slate-500">Cargando…</p>
  if (!usuario) return <Navigate to="/" replace />
  if (usuario.rol !== rol) return <Navigate to={rutaInicio(usuario.rol)} replace />
  return <Outlet />
}
