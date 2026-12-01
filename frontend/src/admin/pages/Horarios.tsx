import { useEffect, useState } from 'react'
import { AlertTriangle, Plus, Trash2 } from 'lucide-react'
import { useAdmin } from '../store'
import type { TipoBloqueo } from '../types'
import { DIAS, diaSemana, fmtFecha, hoy, toMin } from '../util'
import { Button, Card, Empty, Field, Modal, PageHeader, Pill, Table, inputCls , etiqueta } from '../../shared/ui'
import { useToast } from '../../shared/toast'
import PersonalTabs from './PersonalTabs'

interface Turno { activo: boolean; inicio: string; fin: string }

function Jornada() {
  const { usuarios, horariosPersonal, horariosClinica, setJornada } = useAdmin()
  const toast = useToast()
  const personal = usuarios.filter((u) => u.activo && (u.rol === 'VETERINARIO' || u.rol === 'CAJERO'))
  const [id, setId] = useState(personal[0]?.id ?? 0)
  const construir = (uid: number): Turno[] => DIAS.map((_, dia) => {
    const h = horariosPersonal.find((x) => x.idUsuario === uid && x.dia === dia)
    return h ? { activo: true, inicio: h.inicio, fin: h.fin } : { activo: false, inicio: '08:00', fin: '16:00' }
  })
  const [turnos, setTurnos] = useState<Turno[]>(() => construir(id))
  useEffect(() => { setTurnos(construir(id)) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const errorDe = (dia: number, t: Turno): string | null => {
    if (!t.activo) return null
    const hc = horariosClinica.find((h) => h.dia === dia)!
    if (!hc.laborable) return 'La clínica no labora este día.'
    if (toMin(t.inicio) >= toMin(t.fin)) return 'La hora de inicio debe ser menor al fin.'
    if (toMin(t.inicio) < toMin(hc.apertura) || toMin(t.fin) > toMin(hc.cierre)) return `Fuera del horario de la clínica (${hc.apertura}–${hc.cierre}).`
    return null
  }
  const hayErrores = turnos.some((t, d) => errorDe(d, t))

  return (
    <Card title="Jornada semanal">
      <div className="mb-4 max-w-sm"><Field label="Miembro del personal"><select className={inputCls} value={id} onChange={(e) => setId(Number(e.target.value))}>{personal.map((u) => <option key={u.id} value={u.id}>{u.nombre} {u.apellidos} · {u.rol}</option>)}</select></Field></div>
      <Table head={['Día', 'Horario de la clínica', 'Trabaja', 'Inicio', 'Fin', '']}>
        {turnos.map((t, dia) => {
          const hc = horariosClinica.find((h) => h.dia === dia)!
          const err = errorDe(dia, t)
          const upd = (c: Partial<Turno>) => setTurnos(turnos.map((x, i) => (i === dia ? { ...x, ...c } : x)))
          return (
            <tr key={dia} className={!hc.laborable ? 'bg-slate-50 text-slate-400' : ''}>
              <td className="px-3 py-2 font-medium">{DIAS[dia]}</td>
              <td className="px-3 py-2 text-xs">{hc.laborable ? `${hc.apertura} – ${hc.cierre}` : 'Cerrado'}</td>
              <td className="px-3 py-2"><input type="checkbox" checked={t.activo} disabled={!hc.laborable} onChange={(e) => upd({ activo: e.target.checked })} /></td>
              <td className="px-3 py-2"><input type="time" className={`${inputCls} !w-28`} disabled={!t.activo} value={t.inicio} onChange={(e) => upd({ inicio: e.target.value })} /></td>
              <td className="px-3 py-2"><input type="time" className={`${inputCls} !w-28`} disabled={!t.activo} value={t.fin} onChange={(e) => upd({ fin: e.target.value })} /></td>
              <td className="px-3 py-2 text-xs text-red-600">{err}</td>
            </tr>
          )
        })}
      </Table>
      <div className="mt-4 flex justify-end"><Button disabled={hayErrores || !id} onClick={() => { setJornada(id, turnos.map((t, dia) => ({ ...t, dia })).filter((t) => t.activo).map(({ dia, inicio, fin }) => ({ dia, inicio, fin }))); toast('Jornada guardada.') }}>Guardar jornada</Button></div>
    </Card>
  )
}

function BloqueoModal({ onClose }: { onClose: () => void }) {
  const { usuarios, saveBloqueo } = useAdmin()
  const toast = useToast()
  const vets = usuarios.filter((u) => u.rol === 'VETERINARIO' && u.activo)
  const [f, setF] = useState({ idUsuario: vets[0]?.id ?? 0, tipo: 'PERSONAL' as TipoBloqueo, fecha: hoy(), inicio: '09:00', fin: '10:00', motivo: '' })
  const invalido = toMin(f.inicio) >= toMin(f.fin) || !f.motivo.trim()
  return (
    <Modal title="Nuevo bloqueo de disponibilidad" onClose={onClose}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Veterinario"><select className={inputCls} value={f.idUsuario} onChange={(e) => setF({ ...f, idUsuario: Number(e.target.value) })}>{vets.map((u) => <option key={u.id} value={u.id}>{u.nombre} {u.apellidos}</option>)}</select></Field></div>
        <Field label="Tipo"><select className={inputCls} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as TipoBloqueo })}><option>PERSONAL</option><option>CIRUGIA</option><option value="DIA_LIBRE">DIA LIBRE</option></select></Field>
        <Field label="Fecha"><input type="date" className={inputCls} value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} /></Field>
        <Field label="Inicio"><input type="time" className={inputCls} value={f.inicio} onChange={(e) => setF({ ...f, inicio: e.target.value })} /></Field>
        <Field label="Fin"><input type="time" className={inputCls} value={f.fin} onChange={(e) => setF({ ...f, fin: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Motivo"><input className={inputCls} value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} /></Field></div>
      </div>
      {toMin(f.inicio) >= toMin(f.fin) && <p className="mt-2 text-xs text-red-600">El inicio debe ser menor al fin.</p>}
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={invalido} onClick={() => { saveBloqueo(f); toast('Bloqueo registrado.'); onClose() }}>Guardar</Button></div>
    </Modal>
  )
}

function Bloqueos() {
  const { bloqueos, usuarios, citas, deleteBloqueo } = useAdmin()
  const toast = useToast()
  const [modal, setModal] = useState(false)
  const nombre = (id: number) => { const u = usuarios.find((x) => x.id === id); return u ? `${u.nombre} ${u.apellidos}` : '—' }
  const conflictos = (b: (typeof bloqueos)[number]) => citas.filter((c) => c.idVet === b.idUsuario && c.estado !== 'CANCELADA' && c.inicio.startsWith(b.fecha) && toMin(c.inicio.slice(11, 16)) < toMin(b.fin) && toMin(b.inicio) < toMin(c.inicio.slice(11, 16)) + c.duracion)
  return (
    <Card title="Bloqueos de disponibilidad" action={<Button className="!py-1" onClick={() => setModal(true)}><Plus size={14} /> Nuevo bloqueo</Button>}>
      {bloqueos.length === 0 ? <Empty>No hay bloqueos registrados.</Empty> : (
        <Table head={['Veterinario', 'Tipo', 'Fecha', 'Horario', 'Motivo', 'Conflictos de agenda', '']}>
          {[...bloqueos].sort((a, b) => a.fecha.localeCompare(b.fecha)).map((b) => {
            const cf = conflictos(b)
            return (
              <tr key={b.id}>
                <td className="px-3 py-3 font-medium">{nombre(b.idUsuario)}</td>
                <td className="px-3 py-3"><Pill tone={b.tipo === 'CIRUGIA' ? 'violet' : b.tipo === 'DIA_LIBRE' ? 'sky' : 'slate'}>{etiqueta(b.tipo)}</Pill></td>
                <td className="px-3 py-3">{fmtFecha(b.fecha)} <span className="text-xs text-slate-400">({DIAS[diaSemana(b.fecha)]})</span></td>
                <td className="px-3 py-3">{b.inicio}–{b.fin}</td>
                <td className="px-3 py-3 text-slate-600">{b.motivo}</td>
                <td className="px-3 py-3">{cf.length ? <span className="flex items-center gap-1 text-xs text-amber-700"><AlertTriangle size={13} /> {cf.length} cita(s): {cf.map((c) => `#${c.id}`).join(', ')}</span> : <span className="text-xs text-emerald-600">Sin conflictos</span>}</td>
                <td className="px-3 py-3 text-right"><button onClick={() => { deleteBloqueo(b.id); toast('Bloqueo eliminado.') }} className="text-red-500 hover:text-red-700" aria-label="Eliminar bloqueo"><Trash2 size={15} /></button></td>
              </tr>
            )
          })}
        </Table>
      )}
      {modal && <BloqueoModal onClose={() => setModal(false)} />}
    </Card>
  )
}

export default function Horarios() {
  return (
    <>
      <PageHeader title="Usuarios y Personal" subtitle="Turnos laborales y bloqueos de disponibilidad para resolver conflictos de agenda" />
      <PersonalTabs />
      <div className="space-y-6"><Jornada /><Bloqueos /></div>
    </>
  )
}
