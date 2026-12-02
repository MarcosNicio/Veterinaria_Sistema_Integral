import { useState } from 'react'
import { CalendarClock, DoorOpen, LogIn, XCircle } from 'lucide-react'
import { hoyISO, useStore } from '../store'
import { useLookups } from '../components/lookups'
import { textoError } from '../../shared/api'
import { useAgendar } from '../components/AgendarContext'
import { toMin, HORA_APERTURA, HORA_CIERRE } from '../components/AgendarModal'
import type { Cita, EstadoCita } from '../types'
import { Badge, Button, Card, Empty, Modal, PageHeader, Tabs, money, inputCls } from '../../shared/ui'

const columnas: { estado: EstadoCita; titulo: string }[] = [
  { estado: 'PENDIENTE', titulo: 'Por llegar' },
  { estado: 'EN_SALA_ESPERA', titulo: 'En sala de espera' },
  { estado: 'EN_ATENCION', titulo: 'En atención' },
  { estado: 'FINALIZADA', titulo: 'Finalizadas' },
]

function PasarAConsultorio({ cita, onClose }: { cita: Cita; onClose: () => void }) {
  const { citas, actualizarCita, consultorios } = useStore()
  const [error, setError] = useState('')
  const [id, setId] = useState<number | ''>(cita.idConsultorio ?? '')
  const ocupados = new Set(citas.filter((c) => c.estado === 'EN_ATENCION' && c.id !== cita.id).map((c) => c.idConsultorio))
  return (
    <Modal title="Pasar a consultorio" onClose={onClose}>
      <p className="mb-3 text-sm text-slate-600">Verifica o asigna el consultorio antes de pasar al paciente.</p>
      <select className={inputCls} value={id} onChange={(e) => setId(Number(e.target.value))}>
        <option value="">Selecciona consultorio…</option>
        {consultorios.map((c) => <option key={c.id} value={c.id} disabled={ocupados.has(c.id)}>{c.nombre} · {c.tipo}{ocupados.has(c.id) ? ' (ocupado)' : ''}</option>)}
      </select>
      {error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button disabled={!id} onClick={async () => { try { await actualizarCita(cita.id, { estado: 'EN_ATENCION', idConsultorio: Number(id) }); onClose() } catch (e) { setError(textoError(e)) } }}>Pasar a atención</Button>
      </div>
    </Modal>
  )
}

function Tablero() {
  const { citas, actualizarCita } = useStore()
  const L = useLookups()
  const agendar = useAgendar()
  const [pasar, setPasar] = useState<Cita | null>(null)
  const [cancelar, setCancelar] = useState<Cita | null>(null)
  const [motivo, setMotivo] = useState('')
  const [aviso, setAviso] = useState('')
  const ejecutar = async (fn: () => Promise<void>) => { setAviso(''); try { await fn() } catch (e) { setAviso(textoError(e)) } }
  const hoy = citas.filter((c) => c.fecha === hoyISO() && c.estado !== 'CANCELADA').sort((a, b) => a.hora.localeCompare(b.hora))

  return (
    <>
      {aviso && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{aviso}</p>}
      <div className="grid gap-4 lg:grid-cols-4">
        {columnas.map((col) => {
          const items = hoy.filter((c) => c.estado === col.estado)
          return (
            <div key={col.estado} className="rounded-xl bg-slate-100 p-3">
              <h3 className="mb-3 flex items-center justify-between text-sm font-semibold text-slate-600">{col.titulo}<span className="rounded-full bg-white px-2 text-xs">{items.length}</span></h3>
              <div className="space-y-3">
                {items.length === 0 && <Empty>Sin citas</Empty>}
                {items.map((c) => (
                  <article key={c.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-sm">
                    <div className="flex items-start justify-between"><b>{c.hora} · {L.mascota(c.idMascota)?.nombre}</b>{c.origen === 'EN_LINEA' && <span className="rounded bg-sky-50 px-1.5 text-[10px] text-sky-700">en línea</span>}</div>
                    <p className="text-slate-500">{L.cliente(c.idCliente)?.nombre}</p>
                    <p className="mt-1 text-xs text-slate-500">{L.servicio(c.idServicio)?.nombre} · {L.vet(c.idVeterinario)?.nombre}</p>
                    {c.idConsultorio && <p className="text-xs text-slate-500">📍 {L.consultorio(c.idConsultorio)?.nombre}</p>}
                    <p className="text-xs text-slate-400">Estimado {money(c.costoEstimado)}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {c.estado === 'PENDIENTE' && <>
                        <Button className="!px-2 !py-1 text-xs" onClick={() => ejecutar(() => actualizarCita(c.id, { estado: 'EN_SALA_ESPERA' }))}><LogIn size={16} /> Marcar llegada</Button>
                        <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => agendar(c)}><CalendarClock size={16} /> Reagendar</Button>
                        <Button variant="danger" className="!px-2 !py-1 text-xs" onClick={() => setCancelar(c)}><XCircle size={16} /> Cancelar</Button>
                      </>}
                      {c.estado === 'EN_SALA_ESPERA' && <>
                        <Button className="!px-2 !py-1 text-xs" onClick={() => setPasar(c)}><DoorOpen size={16} /> Pasar a consultorio</Button>
                        <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => agendar(c)}><CalendarClock size={16} /> Reagendar</Button>
                        <Button variant="danger" className="!px-2 !py-1 text-xs" onClick={() => setCancelar(c)}><XCircle size={16} /> Cancelar</Button>
                      </>}
                      {c.estado === 'EN_ATENCION' && <Badge estado={c.estado} />}
                      {c.estado === 'FINALIZADA' && <Badge estado={c.estado} />}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      {pasar && <PasarAConsultorio cita={pasar} onClose={() => setPasar(null)} />}
      {cancelar && (
        <Modal title="Cancelar cita" onClose={() => setCancelar(null)}>
          <p className="text-sm">¿Cancelar la cita de <b>{L.mascota(cancelar.idMascota)?.nombre}</b> ({cancelar.hora})? Esta acción liberará el horario del veterinario.</p>
          <input className={`${inputCls} mt-3`} placeholder="Motivo de la cancelación" maxLength={255} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCancelar(null)}>Volver</Button>
            <Button disabled={!motivo.trim()} onClick={() => ejecutar(async () => { await actualizarCita(cancelar.id, { estado: 'CANCELADA', motivo }); setCancelar(null); setMotivo('') })} className="!bg-red-600 hover:!bg-red-700">Cancelar cita</Button>
          </div>
        </Modal>
      )}
    </>
  )
}

const bloqueos: { idVeterinario: number; desde: string; hasta: string; motivo: string }[] = []
const PX = 1.2 // px por minuto

function Agenda() {
  const { citas, veterinarios, consultorios } = useStore()
  const L = useLookups()
  const agendar = useAgendar()
  const [vista, setVista] = useState<'dia' | 'semana'>('dia')
  const [fecha, setFecha] = useState(hoyISO())
  const [vet, setVet] = useState('')
  const [cons, setCons] = useState('')
  const [estado, setEstado] = useState('')

  const filtradas = citas.filter((c) => (!vet || c.idVeterinario === Number(vet)) && (!cons || c.idConsultorio === Number(cons)) && (!estado || c.estado === estado))
  const vets = veterinarios.filter((v) => !vet || v.id === Number(vet))
  const horas = Array.from({ length: (toMin(HORA_CIERRE) - toMin(HORA_APERTURA)) / 60 }, (_, i) => toMin(HORA_APERTURA) / 60 + i)

  const dias = (() => {
    const d = new Date(fecha + 'T12:00:00')
    const lunes = new Date(d); lunes.setDate(d.getDate() - ((d.getDay() + 6) % 7))
    return Array.from({ length: 6 }, (_, i) => { const x = new Date(lunes); x.setDate(lunes.getDate() + i); return x.toISOString().slice(0, 10) })
  })()

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="flex overflow-hidden rounded-lg border border-slate-300 text-sm">
          {(['dia', 'semana'] as const).map((v) => <button key={v} onClick={() => setVista(v)} className={`px-4 py-2 ${vista === v ? 'bg-brand-600 text-white' : 'bg-white'}`}>{v === 'dia' ? 'Día' : 'Semana'}</button>)}
        </div>
        <input type="date" className={`${inputCls} !w-auto`} value={fecha} onChange={(e) => setFecha(e.target.value)} />
        <select className={`${inputCls} !w-auto`} value={vet} onChange={(e) => setVet(e.target.value)}><option value="">Todos los médicos</option>{veterinarios.map((v) => <option key={v.id} value={v.id}>{v.nombre}</option>)}</select>
        <select className={`${inputCls} !w-auto`} value={cons} onChange={(e) => setCons(e.target.value)}><option value="">Todos los consultorios</option>{consultorios.map((c) => <option key={c.id} value={c.id}>{c.nombre} · {c.tipo}</option>)}</select>
        <select className={`${inputCls} !w-auto`} value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Todos los estados</option>{columnas.map((c) => <option key={c.estado}>{c.estado}</option>)}<option>CANCELADA</option></select>
        <Button className="ml-auto" onClick={() => agendar()}>+ Agendar cita</Button>
      </div>
      <p className="mb-2 text-xs text-slate-500">Horario de la clínica: {HORA_APERTURA}–{HORA_CIERRE} · Franjas rayadas = bloqueos de disponibilidad.</p>

      {vista === 'dia' ? (
        <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
          <div className="grid min-w-[640px]" style={{ gridTemplateColumns: `60px repeat(${vets.length}, 1fr)` }}>
            <div className="border-b bg-slate-50" />
            {vets.map((v) => <div key={v.id} className="border-b border-l bg-slate-50 px-3 py-2 text-sm font-semibold">{v.nombre}<span className="block text-xs font-normal text-slate-500">{v.especialidad}</span></div>)}
            <div className="relative">{horas.map((h) => <div key={h} className="border-b px-2 text-xs text-slate-400" style={{ height: 60 * PX }}>{String(h).padStart(2, '0')}:00</div>)}</div>
            {vets.map((v) => (
              <div key={v.id} className="relative border-l" style={{ height: horas.length * 60 * PX }}>
                {horas.map((h) => <div key={h} className="border-b border-slate-100" style={{ height: 60 * PX }} />)}
                {bloqueos.filter((b) => b.idVeterinario === v.id).map((b) => (
                  <div key={b.desde} className="absolute inset-x-0 flex items-center justify-center bg-[repeating-linear-gradient(45deg,#f1f5f9,#f1f5f9_6px,#e2e8f0_6px,#e2e8f0_12px)] text-xs text-slate-500" style={{ top: (toMin(b.desde) - toMin(HORA_APERTURA)) * PX, height: (toMin(b.hasta) - toMin(b.desde)) * PX }}>{b.motivo}</div>
                ))}
                {filtradas.filter((c) => c.fecha === fecha && c.idVeterinario === v.id).map((c) => (
                  <button key={c.id} onClick={() => agendar(c)} title="Reagendar" className={`absolute inset-x-1 overflow-hidden rounded-md border-l-4 px-2 py-1 text-left text-xs shadow-sm ${c.estado === 'CANCELADA' ? 'border-slate-400 bg-slate-100 text-slate-400 line-through' : c.estado === 'FINALIZADA' ? 'border-emerald-500 bg-emerald-50' : c.estado === 'EN_ATENCION' ? 'border-violet-500 bg-violet-50' : c.estado === 'EN_SALA_ESPERA' ? 'border-sky-500 bg-sky-50' : 'border-amber-500 bg-amber-50'}`} style={{ top: (toMin(c.hora) - toMin(HORA_APERTURA)) * PX, height: c.duracionMin * PX - 2 }}>
                    <b>{c.hora} {L.mascota(c.idMascota)?.nombre}</b><span className="block truncate text-slate-500">{L.servicio(c.idServicio)?.nombre} · {L.consultorio(c.idConsultorio)?.nombre ?? 'sin consultorio'}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          {dias.map((d) => {
            const lista = filtradas.filter((c) => c.fecha === d).sort((a, b) => a.hora.localeCompare(b.hora))
            return (
              <Card key={d} title={new Date(d + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })} className={d === hoyISO() ? 'ring-2 ring-brand-200' : ''}>
                {lista.length === 0 ? <p className="text-xs text-slate-400">Sin citas</p> : (
                  <ul className="space-y-2">{lista.map((c) => (
                    <li key={c.id} className="rounded border-l-4 border-brand-500 bg-slate-50 px-2 py-1 text-xs"><b>{c.hora}</b> {L.mascota(c.idMascota)?.nombre}<span className="block text-slate-500">{L.vet(c.idVeterinario)?.nombre}</span></li>
                  ))}</ul>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function Recepcion() {
  const [tab, setTab] = useState<'sala' | 'agenda'>('sala')
  return (
    <>
      <PageHeader title="Recepción y Agenda" subtitle="Flujo de citas del día y calendario general de la clínica" />
      <Tabs tabs={[{ id: 'sala', label: 'Sala de espera' }, { id: 'agenda', label: 'Agenda general' }]} value={tab} onChange={setTab} />
      {tab === 'sala' ? <Tablero /> : <Agenda />}
    </>
  )
}
