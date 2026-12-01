import { useState } from 'react'
import { usuarioActual } from '../data/mock'
import { Button, Card, Field, PageHeader, inputCls } from '../components/ui'

export default function Perfil() {
  const [tel, setTel] = useState(usuarioActual.telefono)
  const [pw, setPw] = useState({ actual: '', nueva: '', confirmar: '' })
  const [msg, setMsg] = useState('')
  const pwValida = pw.actual && pw.nueva.length >= 8 && pw.nueva === pw.confirmar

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
          <Field label="Teléfono de contacto"><input className={inputCls} value={tel} onChange={(e) => setTel(e.target.value)} /></Field>
          <Button className="mt-3" onClick={() => setMsg('Teléfono actualizado correctamente.')}>Guardar teléfono</Button>
        </Card>
        <Card title="Cambiar contraseña">
          <div className="space-y-3">
            <Field label="Contraseña actual"><input type="password" className={inputCls} value={pw.actual} onChange={(e) => setPw({ ...pw, actual: e.target.value })} /></Field>
            <Field label="Nueva contraseña (mín. 8 caracteres)"><input type="password" className={inputCls} value={pw.nueva} onChange={(e) => setPw({ ...pw, nueva: e.target.value })} /></Field>
            <Field label="Confirmar nueva contraseña"><input type="password" className={inputCls} value={pw.confirmar} onChange={(e) => setPw({ ...pw, confirmar: e.target.value })} /></Field>
            {pw.confirmar && pw.nueva !== pw.confirmar && <p className="text-xs text-red-600">Las contraseñas no coinciden.</p>}
            <Button disabled={!pwValida} onClick={() => { setMsg('Contraseña actualizada correctamente.'); setPw({ actual: '', nueva: '', confirmar: '' }) }}>Actualizar contraseña</Button>
          </div>
        </Card>
      </div>
      {msg && <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{msg}</p>}
    </>
  )
}
