import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { KeyRound, Pencil, Plus, Power } from 'lucide-react'
import { useAdmin } from '../store'
import type { Rol, Usuario } from '../types'
import { Button, Card, Confirm, Empty, Field, Modal, PageHeader, Pill, Table, inputCls , etiqueta } from '../../shared/ui'
import { useToast } from '../../shared/toast'
import PersonalTabs from './PersonalTabs'

const roles: Rol[] = ['VETERINARIO', 'CAJERO']
const rolTone = { ADMIN: 'violet', VETERINARIO: 'sky', CAJERO: 'amber', CLIENTE: 'slate' } as const

function UsuarioModal({ usuario, onClose }: { usuario?: Usuario; onClose: () => void }) {
  const { usuarios, saveUsuario } = useAdmin()
  const toast = useToast()
  const [f, setF] = useState({
    correo: usuario?.correo ?? '', password: '', rol: (usuario?.rol ?? 'CAJERO') as Rol, activo: usuario?.activo ?? true,
    nombre: usuario?.nombre ?? '', apellidos: usuario?.apellidos ?? '', telefono: usuario?.telefono ?? '', cedula: usuario?.cedula ?? '', especialidades: usuario?.especialidades ?? '',
  })
  const esPersonal = f.rol === 'VETERINARIO' || f.rol === 'CAJERO'
  const errores: string[] = []
  if (!/^\S+@\S+\.\S+$/.test(f.correo)) errores.push('Correo inválido.')
  if (usuarios.some((u) => u.correo.toLowerCase() === f.correo.toLowerCase() && u.id !== usuario?.id)) errores.push('Ya existe una cuenta con ese correo.')
  if (!usuario && f.password.length < 8) errores.push('La contraseña debe tener al menos 8 caracteres.')
  if (usuario && f.password && f.password.length < 8) errores.push('La nueva contraseña debe tener al menos 8 caracteres.')
  if (!f.nombre.trim() || !f.apellidos.trim()) errores.push('Nombre y apellidos son obligatorios.')
  if (esPersonal && !f.telefono.trim()) errores.push('El teléfono es obligatorio para el personal.')
  if (f.rol === 'VETERINARIO' && (!f.cedula.trim() || !f.especialidades.trim())) errores.push('Veterinario: cédula profesional y especies que atiende son obligatorias.')
  const set = (c: Partial<typeof f>) => setF({ ...f, ...c })
  const [errorServ, setErrorServ] = useState('')
  const [guardando, setGuardando] = useState(false)

  return (
    <Modal title={usuario ? 'Editar usuario' : 'Nuevo usuario'} onClose={onClose} wide>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Correo (inicio de sesión)"><input className={inputCls} value={f.correo} onChange={(e) => set({ correo: e.target.value })} /></Field></div>
        <Field label={usuario ? 'Nueva contraseña (opcional)' : 'Contraseña'}><input type="password" className={inputCls} value={f.password} onChange={(e) => set({ password: e.target.value })} /></Field>
        <Field label="Rol"><select className={inputCls} value={f.rol} onChange={(e) => set({ rol: e.target.value as Rol })}>{roles.map((r) => <option key={r} value={r}>{etiqueta(r)}</option>)}</select></Field>
        <Field label="Nombre"><input className={inputCls} value={f.nombre} onChange={(e) => set({ nombre: e.target.value })} /></Field>
        <Field label="Apellidos"><input className={inputCls} value={f.apellidos} onChange={(e) => set({ apellidos: e.target.value })} /></Field>
        <Field label="Teléfono"><input className={inputCls} value={f.telefono} onChange={(e) => set({ telefono: e.target.value })} /></Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={f.activo} onChange={(e) => set({ activo: e.target.checked })} /> Cuenta activa</label>
        {esPersonal && (
          <div className="sm:col-span-2 rounded-lg border border-sky-200 bg-sky-50/50 p-3">
            <p className="mb-2 text-xs font-semibold text-sky-800">Datos de personal ({f.rol})</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={`Cédula profesional${f.rol === 'VETERINARIO' ? '' : ' (opcional)'}`}><input className={inputCls} value={f.cedula} onChange={(e) => set({ cedula: e.target.value })} /></Field>
              <Field label="Especies que atiende"><input className={inputCls} placeholder="Perros, Gatos…" value={f.especialidades} onChange={(e) => set({ especialidades: e.target.value })} /></Field>
            </div>
          </div>
        )}
      </div>
      {errores.length > 0 && <ul className="mt-3 list-disc pl-5 text-xs text-red-600">{errores.map((e) => <li key={e}>{e}</li>)}</ul>}
      {errorServ && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{errorServ}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button disabled={errores.length > 0 || guardando} onClick={async () => {
          setGuardando(true); setErrorServ('')
          const err = await saveUsuario({ id: usuario?.id, password: f.password || undefined, correo: f.correo, rol: f.rol, activo: f.activo, nombre: f.nombre, apellidos: f.apellidos, telefono: f.telefono, cedula: esPersonal ? f.cedula : undefined, especialidades: esPersonal ? f.especialidades : undefined })
          setGuardando(false)
          if (err) { setErrorServ(err); return } // se conserva el formulario con lo capturado
          toast(usuario ? 'Usuario actualizado.' : 'Usuario creado.')
          onClose()
        }}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
      </div>
    </Modal>
  )
}

export default function Usuarios() {
  const { usuarios, toggleUsuario } = useAdmin()
  const toast = useToast()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [rol, setRol] = useState('')
  const [estado, setEstado] = useState('')
  const [modal, setModal] = useState<{ u?: Usuario } | null>(null)
  const [baja, setBaja] = useState<Usuario | null>(null)
  const [reset, setReset] = useState<{ u: Usuario; pw: string } | null>(null)

  const lista = usuarios
    .filter((u) => (!rol || u.rol === rol) && (!estado || String(u.activo) === estado))
    .filter((u) => `${u.nombre} ${u.apellidos} ${u.correo}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <PageHeader title="Usuarios y Personal" subtitle="Cuentas, roles y accesos · la baja es lógica (activo = FALSE), nunca borrado físico" actions={<Button onClick={() => setModal({})}><Plus size={16} /> Nuevo usuario</Button>} />
      <PersonalTabs />
      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-3">
          <input className={inputCls} placeholder="Buscar por nombre o correo…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={inputCls} value={rol} onChange={(e) => setRol(e.target.value)}><option value="">Todos los roles</option>{roles.map((r) => <option key={r} value={r}>{etiqueta(r)}</option>)}</select>
          <select className={inputCls} value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Activos e inactivos</option><option value="true">Solo activos</option><option value="false">Solo inactivos</option></select>
        </div>
      </Card>
      <Card>
        {lista.length === 0 ? <Empty>Sin usuarios con esos filtros.</Empty> : (
          <Table head={['Nombre', 'Correo', 'Rol', 'Teléfono', 'Estado', '']}>
            {lista.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-3 py-3 font-medium">{u.nombre} {u.apellidos}{u.cedula && <span className="block text-xs font-normal text-slate-400">Céd. {u.cedula}</span>}</td>
                <td className="px-3 py-3 text-slate-600">{u.correo}</td>
                <td className="px-3 py-3"><Pill tone={rolTone[u.rol]}>{u.rol}</Pill></td>
                <td className="px-3 py-3 text-slate-600">{u.telefono}</td>
                <td className="px-3 py-3"><Pill tone={u.activo ? 'green' : 'slate'}>{u.activo ? 'Activo' : 'Inactivo'}</Pill></td>
                <td className="px-3 py-3"><div className="flex justify-end gap-1">
                  <Button variant="secondary" className="!px-2 !py-1" onClick={() => setModal({ u })}><Pencil size={16} /> Editar</Button>
                  <Button variant="secondary" className="!px-2 !py-1" onClick={() => setReset({ u, pw: `Tmp-${Math.random().toString(36).slice(2, 8)}!` })}><KeyRound size={16} /> Restablecer</Button>
                  {u.activo ? <Button variant="danger" className="!px-2 !py-1" onClick={() => setBaja(u)}><Power size={16} /> Dar de baja</Button> : <Button variant="secondary" className="!px-2 !py-1" onClick={() => { toggleUsuario(u.id); toast('Usuario reactivado.') }}>Reactivar</Button>}
                </div></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {modal && <UsuarioModal usuario={modal.u} onClose={() => setModal(null)} />}
      {baja && <Confirm title="Dar de baja usuario" danger confirmText="Dar de baja" onConfirm={() => { toggleUsuario(baja.id); toast('Usuario desactivado.') }} onClose={() => setBaja(null)}>La cuenta de <b>{baja.nombre} {baja.apellidos}</b> quedará inactiva y no podrá iniciar sesión. Su historial (citas, expedientes, auditoría) se conserva.</Confirm>}
      {reset && (
        <Modal title="Contraseña restablecida" onClose={() => setReset(null)}>
          <p className="text-sm">Se generó una contraseña temporal para <b>{reset.u.correo}</b>. Compártela de forma segura; se pedirá cambiarla al iniciar sesión.</p>
          <p className="my-4 rounded-lg bg-slate-100 p-3 text-center font-mono text-lg">{reset.pw}</p>
          <div className="flex justify-end"><Button onClick={() => setReset(null)}>Entendido</Button></div>
        </Modal>
      )}
    </>
  )
}
