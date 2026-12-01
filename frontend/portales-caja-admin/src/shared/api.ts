// Cliente HTTP del portal del personal: agrega el JWT y normaliza los errores del backend.
export const API_URL: string = (import.meta as unknown as { env: Record<string, string | undefined> }).env.VITE_API_URL ?? 'http://localhost:8080'
const CLAVE_TOKEN = 'veterinaria.staff.token'

export const obtenerToken = (): string | null => { try { return localStorage.getItem(CLAVE_TOKEN) } catch { return null } }
export const guardarToken = (t: string | null) => { try { if (t) localStorage.setItem(CLAVE_TOKEN, t); else localStorage.removeItem(CLAVE_TOKEN) } catch { /* sin almacenamiento */ } }

export class ApiError extends Error {
  status: number
  detalles?: Record<string, string>
  constructor(status: number, message: string, detalles?: Record<string, string>) { super(message); this.status = status; this.detalles = detalles }
}

let alExpirar: () => void = () => {}
export const registrarAlExpirar = (fn: () => void) => { alExpirar = fn }

interface Opciones { method?: string; body?: unknown; query?: Record<string, string | number | boolean | undefined | null>; blob?: boolean }

export async function api<T = unknown>(ruta: string, { method = 'GET', body, query, blob }: Opciones = {}): Promise<T> {
  const params = query ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])).toString() : ''
  const headers: Record<string, string> = {}
  const token = obtenerToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  let r: Response
  try { r = await fetch(`${API_URL}${ruta}${params}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined }) }
  catch { throw new ApiError(0, 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.') }
  if (r.ok) {
    if (blob) return (await r.blob()) as T
    if (r.status === 204) return null as T
    const t = await r.text()
    return (t ? JSON.parse(t) : null) as T
  }
  let d: { message?: string; errors?: Record<string, string> } | null = null
  try { d = await r.json() } catch { /* sin cuerpo */ }
  if (r.status === 401 && token && !ruta.startsWith('/api/auth/login')) alExpirar()
  throw new ApiError(r.status, d?.message ?? `Error ${r.status}`, d?.errors)
}

export const textoError = (e: unknown): string => {
  if (e instanceof ApiError) return e.detalles ? Object.values(e.detalles).join(' · ') : e.message
  return e instanceof Error ? e.message : 'Ocurrió un error inesperado'
}

export async function descargarPdf(ruta: string, nombre: string) {
  const blob = await api<Blob>(ruta, { blob: true })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = nombre; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
