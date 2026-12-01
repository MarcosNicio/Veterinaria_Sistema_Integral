import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, ShieldAlert } from 'lucide-react'
import { useAdmin } from '../store'
import { Button, Card, Field, PageHeader, inputCls } from '../../shared/ui'
import { api, textoError } from '../../shared/api'
import { useAuth } from '../../shared/auth'
import { useToast } from '../../shared/toast'

export default function Perfil() {
  const { passwordInicial } = useAdmin()
  const { usuario, cerrarSesion } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
    const [pw, setPw] = useState({ actual: '', nueva: '', confirmar: '' })
  const errores: string[] = []
  if (pw.nueva && pw.nueva.length < 8) errores.push('Mínimo 8 caracteres.')
  if (pw.nueva && !/[A-Z]/.test(pw.nueva)) errores.push('Incluye al menos una mayúscula.')
  if (pw.nueva && !/\d/.test(pw.nueva)) errores.push('Incluye al menos un número.')
  if (pw.nueva && pw.nueva === 'Admin123!') errores.push('No puedes reutilizar la contraseña inicial.')
  if (pw.confirmar && pw.nueva !== pw.confirmar) errores.push('Las contraseñas no coinciden.')
  const valido = pw.actual && pw.nueva && pw.confirmar && errores.length === 0

  return (
    <>
      <PageHeader title="Mi perfil y seguridad" subtitle="Credenciales de la cuenta administradora" />
      {passwordInicial && (
        <div className="mb-6 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <ShieldAlert className="shrink-0" />
          <div><b>Cambio de contraseña requerido.</b> La cuenta aún usa la contraseña de desarrollo del script inicial. En entornos productivos debes rotarla en el primer inicio de sesión.</div>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Datos de la cuenta">
          <div className="space-y-3">
            <Field label="Correo de acceso"><input className={`${inputCls} bg-slate-100`} value={usuario?.correo ?? ''} readOnly /></Field>
            <Field label="Rol"><input className={`${inputCls} bg-slate-100`} value="ADMIN" disabled /></Field>
          </div>
        </Card>
        <Card title="Cambiar contraseña">
          <div className="space-y-3">
            <Field label="Contraseña actual"><input type="password" className={inputCls} value={pw.actual} onChange={(e) => setPw({ ...pw, actual: e.target.value })} /></Field>
            <Field label="Nueva contraseña"><input type="password" className={inputCls} value={pw.nueva} onChange={(e) => setPw({ ...pw, nueva: e.target.value })} /></Field>
            <Field label="Confirmar nueva contraseña"><input type="password" className={inputCls} value={pw.confirmar} onChange={(e) => setPw({ ...pw, confirmar: e.target.value })} /></Field>
            {errores.length > 0 && <ul className="list-disc pl-5 text-xs text-red-600">{errores.map((e) => <li key={e}>{e}</li>)}</ul>}
            <Button disabled={!valido} onClick={async () => { try { await api('/api/auth/cambiar-password', { method: 'PATCH', body: { passwordActual: pw.actual, nuevaPassword: pw.nueva } }); setPw({ actual: '', nueva: '', confirmar: '' }); toast('Contraseña actualizada.') } catch (e) { toast(textoError(e)) } }}>Actualizar contraseña</Button>
          </div>
        </Card>
      </div>
      <div className="mt-6"><Button variant="danger" onClick={() => { cerrarSesion(); navigate('/') }}><LogOut size={15} /> Cerrar sesión</Button></div>
    </>
  )
}
