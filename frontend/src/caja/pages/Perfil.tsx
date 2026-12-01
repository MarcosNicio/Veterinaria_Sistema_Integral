import { useState } from 'react'
import { useStore } from '../store'
import { api, textoError } from '../../shared/api'
import { Button, Card, Field, PageHeader, inputCls } from '../../shared/ui'

export default function Perfil() {
  const { usuario: usuarioActual } = useStore()
  const [tel] = useState(usuarioActual.telefono)
  const [pw, setPw] = useState({ actual: '', nueva: '', confirmar: '' })
  const [msg, setMsg] = useState('')
  const pwValida = pw.actual && /^(?=.*\p{L})(?=.*\d).{8,72}$/u.test(pw.nueva) && pw.nueva === pw.confirmar

  return (
    <>
      <PageHeader title="Mi perfil y seguridad" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Datos laborales">
          <dl className="mb-4 grid grid-cols-2 gap-3 text-sm">
            {[['Nombre', usuarioActual.nombre], ['Puesto', 'Cajero / Recepcionista'], ['No. de empleado', usuarioActual.numEmpleado], ['Correo', usuarioActual.email], ['Ingreso', new Date(usuarioActual.fechaIngreso + 'T12:00:00').toLocaleDateString('es-MX', { dateStyle: 'long' })]].map(([k, v]) => (
              <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          <Field label="Teléfono de contacto"><input className={inputCls} value={tel} readOnly /></Field>
          <p className="mt-2 text-xs text-slate-500">Tus datos laborales los administra el administrador de la clínica.</p>
        </Card>
        <Card title="Cambiar contraseña">
          <div className="space-y-3">
            <Field label="Contraseña actual"><input type="password" className={inputCls} value={pw.actual} onChange={(e) => setPw({ ...pw, actual: e.target.value })} /></Field>
            <Field label="Nueva contraseña (8-72 caracteres, con letra y número)"><input type="password" className={inputCls} value={pw.nueva} onChange={(e) => setPw({ ...pw, nueva: e.target.value })} /></Field>
            <Field label="Confirmar nueva contraseña"><input type="password" className={inputCls} value={pw.confirmar} onChange={(e) => setPw({ ...pw, confirmar: e.target.value })} /></Field>
            {pw.confirmar && pw.nueva !== pw.confirmar && <p className="text-xs text-red-600">Las contraseñas no coinciden.</p>}
            <Button disabled={!pwValida} onClick={async () => { try { await api('/api/auth/cambiar-password', { method: 'PATCH', body: { passwordActual: pw.actual, nuevaPassword: pw.nueva } }); setMsg('Contraseña actualizada correctamente.'); setPw({ actual: '', nueva: '', confirmar: '' }) } catch (e) { setMsg(textoError(e)) } }}>Actualizar contraseña</Button>
          </div>
        </Card>
      </div>
      {msg && <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{msg}</p>}
    </>
  )
}
