import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { PawPrint } from 'lucide-react'
import { rutaInicio, useAuth } from './auth'
import { textoError } from './api'
import { Button, Field, inputCls } from './ui'

/** Inicio de sesión del personal (cajero y administrador). El rol de la cuenta decide el portal. */
export default function Acceso() {
  const { usuario, cargando, iniciarSesion } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (!cargando && usuario) return <Navigate to={rutaInicio(usuario.rol)} replace />

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setEnviando(true); setError('')
    try {
      const me = await iniciarSesion(String(f.get('correo')).trim(), String(f.get('password')))
      navigate(rutaInicio(me.rol), { replace: true })
    } catch (err) {
      setError(textoError(err))
    } finally { setEnviando(false) }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-900 p-6">
      <form onSubmit={enviar} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-2 text-brand-700"><PawPrint /><h1 className="text-xl font-bold">VetClínica · Personal</h1></div>
        <p className="mb-5 text-sm text-slate-500">Acceso para cajeros, recepcionistas y administradores.</p>
        <div className="space-y-4">
          <Field label="Correo electrónico"><input className={inputCls} name="correo" type="email" required autoComplete="username" /></Field>
          <Field label="Contraseña"><input className={inputCls} name="password" type="password" required autoComplete="current-password" /></Field>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          <Button type="submit" className="w-full !py-2.5" disabled={enviando}>{enviando ? 'Entrando…' : 'Iniciar sesión'}</Button>
        </div>
      </form>
    </div>
  )
}
