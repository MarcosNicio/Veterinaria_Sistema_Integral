import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Ban, Check, Download, ExternalLink, Eye, Shuffle } from 'lucide-react'
import { useAdmin, validarAsignacion } from '../store'
import { totalOrden, type CitaAdmin } from '../types'
import { DIAS, descargarCSV, diaSemana, fmtFechaHora, fromMin, hoy, toMin } from '../util'
import { Badge, Button, Card, Drawer, Empty, Field, Kpi, PageHeader, Pager, Pill, Table, Tabs, inputCls, money , etiqueta } from '../../shared/ui'
import { useToast } from '../../shared/toast'

const fin = (c: CitaAdmin) => fromMin(toMin(c.inicio.slice(11, 16)) + c.duracion)

function DetalleCita({ citaId, onClose }: { citaId: number; onClose: () => void }) {
  const store = useAdmin()
  const { citas, usuarios, consultorios, servicios, categorias, ordenes, reasignarCita, cancelarCita } = store
  const toast = useToast()
  const cita = citas.find((c) => c.id === citaId)!
  const vets = usuarios.filter((u) => u.rol === 'VETERINARIO' && u.activo)
  const [idVet, setIdVet] = useState(cita.idVet)
  const [idCons, setIdCons] = useState(cita.idConsultorio)
  const [motivo, setMotivo] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const svc = servicios.find((s) => s.id === cita.idServicio)
  const orden = ordenes.find((o) => o.id === cita.idOrden)
  const vetNombre = (id: number) => { const u = usuarios.find((x) => x.id === id); return u ? `${u.nombre} ${u.apellidos}` : '—' }
  const errores = validarAsignacion(store, cita, idVet, idCons)
  const sinCambio = idVet === cita.idVet && idCons === cita.idConsultorio
  const editable = cita.estado === 'PENDIENTE' || cita.estado === 'EN_SALA_ESPERA'

  return (
    <Drawer title={`Cita #${cita.id}`} onClose={onClose}>
      <div className="space-y-5 text-sm">
        <div className="flex items-center gap-2"><Badge estado={cita.estado} />{orden && <Badge estado={orden.estado} />}</div>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            ['Fecha y hora', `${fmtFechaHora(cita.inicio)} – ${fin(cita)}`], ['Cliente', cita.cliente], ['Mascota', `${cita.mascota} (${cita.especie})`],
            ['Servicio', `${svc?.nombre} · ${categorias.find((c) => c.id === svc?.idCategoria)?.nombre}`], ['Veterinario', vetNombre(cita.idVet)], ['Consultorio', consultorios.find((c) => c.id === cita.idConsultorio)?.nombre ?? '—'], ['Costo estimado', money(cita.costo)], ['Duración', `${cita.duracion} min`],
          ].map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}
        </dl>
        {cita.notas && <p className="rounded-lg bg-slate-50 p-3 text-slate-600"><b>Notas:</b> {cita.notas}</p>}
        <p className="rounded-lg bg-sky-50 p-3 text-xs text-sky-800">Vista administrativa: no incluye contenido clínico (consultas SOAP ni recetas).</p>

        <section>
          <h3 className="mb-2 font-semibold">Orden de cobro</h3>
          {orden ? (
            <div className="rounded-lg border border-slate-200 p-3">
              <p>Orden #{orden.id}{orden.folio && <> · <span className="font-mono text-xs">{orden.folio}</span></>} · <b>{money(totalOrden(orden))}</b></p>
              <Link to={`/admin/auditoria?tab=ordenes&q=${orden.folio ?? ''}`} className="mt-1 inline-flex items-center gap-1 text-xs text-brand-600 hover:underline"><ExternalLink size={16} /> Ver en auditoría de pagos</Link>
            </div>
          ) : <p className="text-slate-400">Aún no existe una orden asociada.</p>}
        </section>

        <section>
          <h3 className="mb-2 font-semibold">Historial de estado</h3>
          <ol className="space-y-2 border-l-2 border-slate-200 pl-4">
            {cita.historial.map((h, i) => <li key={i} className="relative"><span className="absolute -left-[22px] top-1.5 h-2 w-2 rounded-full bg-brand-500" /><b>{h.estado.replaceAll('_', ' ')}</b><span className="block text-xs text-slate-500">{fmtFechaHora(h.fecha)} · {h.por}</span></li>)}
          </ol>
        </section>

        <section className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
          <h3 className="mb-3 flex items-center gap-2 font-semibold"><Shuffle size={16} /> Rescate operativo</h3>
          {!editable ? <p className="text-slate-500">Solo se pueden intervenir citas PENDIENTE o EN SALA DE ESPERA.</p> : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Veterinario"><select className={inputCls} value={idVet} onChange={(e) => setIdVet(Number(e.target.value))}>{vets.map((v) => <option key={v.id} value={v.id}>{v.nombre} {v.apellidos}</option>)}</select></Field>
                <Field label="Consultorio"><select className={inputCls} value={idCons} onChange={(e) => setIdCons(Number(e.target.value))}>{consultorios.map((c) => <option key={c.id} value={c.id}>{c.nombre}{c.activo ? '' : ' (inactivo)'}</option>)}</select></Field>
              </div>
              {!sinCambio && (errores.length > 0
                ? <ul className="mt-3 space-y-1 text-xs text-red-600">{errores.map((e) => <li key={e} className="flex gap-1.5"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{e}</li>)}</ul>
                : <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-600"><Check size={16} /> Disponibilidad validada: sin traslapes ni bloqueos.</p>)}
              <div className="mt-3 flex justify-end"><Button disabled={sinCambio || errores.length > 0} onClick={() => { reasignarCita(cita.id, idVet, idCons); toast('Cita reasignada.') }}>Reasignar</Button></div>
              <hr className="my-4" />
              {!confirmando ? <Button variant="danger" onClick={() => setConfirmando(true)}><Ban size={16} /> Cancelar cita por contingencia</Button> : (
                <div className="space-y-2">
                  <Field label="Motivo de la cancelación"><input className={inputCls} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></Field>
                  <div className="flex gap-2"><Button variant="ghost" onClick={() => setConfirmando(false)}>Volver</Button><Button className="!bg-red-600 hover:!bg-red-700" disabled={!motivo.trim()} onClick={() => { cancelarCita(cita.id, motivo); toast('Cita cancelada.'); onClose() }}>Confirmar cancelación</Button></div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </Drawer>
  )
}

function Tabla({ onOpen }: { onOpen: (id: number) => void }) {
  const { citas, usuarios, consultorios, servicios, categorias, ordenes } = useAdmin()
  const [params] = useSearchParams()
  const [f, setF] = useState({ desde: '', hasta: '', vet: '', cons: '', cat: '', svc: '', estado: '', q: params.get('q') ?? '' })
  const [page, setPage] = useState(1)
  const set = (c: Partial<typeof f>) => { setF({ ...f, ...c }); setPage(1) }
  const vets = usuarios.filter((u) => u.rol === 'VETERINARIO')
  const nomVet = (id: number) => { const u = usuarios.find((x) => x.id === id); return u ? `${u.nombre} ${u.apellidos}` : '—' }

  const lista = useMemo(() => citas.filter((c) => {
    const svc = servicios.find((s) => s.id === c.idServicio)
    const fecha = c.inicio.slice(0, 10)
    return (!f.desde || fecha >= f.desde) && (!f.hasta || fecha <= f.hasta) && (!f.vet || c.idVet === Number(f.vet)) && (!f.cons || c.idConsultorio === Number(f.cons))
      && (!f.cat || svc?.idCategoria === Number(f.cat)) && (!f.svc || c.idServicio === Number(f.svc)) && (!f.estado || c.estado === f.estado)
      && (!f.q || `${c.cliente} ${c.mascota} #${c.id}`.toLowerCase().includes(f.q.toLowerCase()))
  }).sort((a, b) => b.inicio.localeCompare(a.inicio)), [citas, servicios, f])

  const total = lista.length
  const compl = lista.filter((c) => c.estado === 'FINALIZADA').length
  const proceso = lista.filter((c) => ['PENDIENTE', 'EN_SALA_ESPERA', 'EN_ATENCION'].includes(c.estado)).length
  const canc = lista.filter((c) => c.estado === 'CANCELADA').length
  const PS = 8
  const pages = Math.max(1, Math.ceil(total / PS))

  const exportar = () => descargarCSV('citas.csv', [
    ['ID', 'Inicio', 'Fin', 'Cliente', 'Mascota', 'Especie', 'Servicio', 'Veterinario', 'Consultorio', 'Costo estimado', 'Estado cita', 'Estado cobro'],
    ...lista.map((c) => [c.id, c.inicio.replace('T', ' '), fin(c), c.cliente, c.mascota, c.especie, servicios.find((s) => s.id === c.idServicio)?.nombre ?? '', nomVet(c.idVet), consultorios.find((x) => x.id === c.idConsultorio)?.nombre ?? '', c.costo, c.estado, ordenes.find((o) => o.id === c.idOrden)?.estado ?? 'SIN ORDEN']),
  ])

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Total de citas" value={total} hint="del filtro activo" />
        <Kpi label="Completadas" value={compl} tone="green" />
        <Kpi label="En proceso" value={proceso} tone="sky" hint="Pendiente · Sala · Atención" />
        <Kpi label="Cancelación" value={`${total ? ((canc / total) * 100).toFixed(1) : '0.0'}%`} tone={canc ? 'red' : 'slate'} hint={`${canc} cancelada(s)`} />
      </div>
      <Card className="mb-4">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-slate-900">Filtros y exportación a CSV</h2>
          <p className="text-sm text-slate-500">Filtra las citas por fechas, veterinario, consultorio, servicio, estado o cliente. Los indicadores y la tabla se ajustan a tu selección, y el botón «Exportar CSV» descarga un archivo con exactamente las citas filtradas.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-4">
          <input type="date" className={inputCls} value={f.desde} onChange={(e) => set({ desde: e.target.value })} aria-label="Desde" />
          <input type="date" className={inputCls} value={f.hasta} onChange={(e) => set({ hasta: e.target.value })} aria-label="Hasta" />
          <select className={inputCls} value={f.vet} onChange={(e) => set({ vet: e.target.value })}><option value="">Todos los veterinarios</option>{vets.map((v) => <option key={v.id} value={v.id}>{v.nombre} {v.apellidos}</option>)}</select>
          <select className={inputCls} value={f.cons} onChange={(e) => set({ cons: e.target.value })}><option value="">Todos los consultorios</option>{consultorios.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
          <select className={inputCls} value={f.cat} onChange={(e) => set({ cat: e.target.value, svc: '' })}><option value="">Todas las categorías</option>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
          <select className={inputCls} value={f.svc} onChange={(e) => set({ svc: e.target.value })}><option value="">Todos los servicios</option>{servicios.filter((s) => !f.cat || s.idCategoria === Number(f.cat)).map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select>
          <select className={inputCls} value={f.estado} onChange={(e) => set({ estado: e.target.value })}><option value="">Todos los estados</option>{['PENDIENTE', 'EN_SALA_ESPERA', 'EN_ATENCION', 'FINALIZADA', 'CANCELADA'].map((e) => <option key={e} value={e}>{etiqueta(e)}</option>)}</select>
          <input className={inputCls} placeholder="Buscar cliente o mascota…" value={f.q} onChange={(e) => set({ q: e.target.value })} />
        </div>
        <div className="mt-3 flex justify-end"><Button variant="secondary" onClick={exportar}><Download size={16} /> Exportar CSV</Button></div>
      </Card>
      <Card>
        {total === 0 ? <Empty>Sin citas con esos filtros.</Empty> : (
          <Table head={['ID', 'Fecha y hora', 'Cliente', 'Mascota', 'Servicio', 'Veterinario', 'Consultorio', 'Costo est.', 'Estado cita', 'Estado cobro', 'Acciones']}>
            {lista.slice((page - 1) * PS, page * PS).map((c) => {
              const o = ordenes.find((x) => x.id === c.idOrden)
              return (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-mono text-xs">#{c.id}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">{fmtFechaHora(c.inicio)}<span className="block text-xs text-slate-400">hasta {fin(c)}</span></td>
                  <td className="px-3 py-2.5">{c.cliente}</td>
                  <td className="px-3 py-2.5">{c.mascota}<span className="block text-xs text-slate-400">{c.especie}</span></td>
                  <td className="px-3 py-2.5">{servicios.find((s) => s.id === c.idServicio)?.nombre}</td>
                  <td className="px-3 py-2.5">{nomVet(c.idVet)}</td>
                  <td className="px-3 py-2.5">{consultorios.find((x) => x.id === c.idConsultorio)?.nombre}</td>
                  <td className="px-3 py-2.5">{money(c.costo)}</td>
                  <td className="px-3 py-2.5"><Badge estado={c.estado} /></td>
                  <td className="px-3 py-2.5">{o ? <Badge estado={o.estado} /> : <span className="text-xs text-slate-400">Sin orden</span>}</td>
                  <td className="px-3 py-2.5"><div className="flex gap-1"><Button variant="secondary" className="!px-2 !py-1" onClick={() => onOpen(c.id)}><Eye size={16} /> Ver</Button></div></td>
                </tr>
              )
            })}
          </Table>
        )}
        <Pager page={page} pages={pages} onChange={setPage} />
      </Card>
    </>
  )
}

const PX = 2.6
const colorEstado: Record<string, string> = { PENDIENTE: 'border-amber-500 bg-amber-100', EN_SALA_ESPERA: 'border-sky-500 bg-sky-100', EN_ATENCION: 'border-violet-500 bg-violet-100', FINALIZADA: 'border-emerald-500 bg-emerald-100', CANCELADA: 'border-slate-400 bg-slate-100 opacity-60' }

function Ocupacion({ onOpen }: { onOpen: (id: number) => void }) {
  const { citas, bloqueos, horariosPersonal, horariosClinica, consultorios, usuarios } = useAdmin()
  const [fecha, setFecha] = useState(hoy())
  const [modo, setModo] = useState<'cons' | 'vet'>('cons')
  const dia = diaSemana(fecha)
  const hc = horariosClinica.find((h) => h.dia === dia)!
  const abre = toMin(hc.apertura)
  const cierra = toMin(hc.cierre)
  const horas = Array.from({ length: Math.ceil((cierra - abre) / 60) }, (_, i) => abre + i * 60)
  const filas = modo === 'cons'
    ? consultorios.filter((c) => c.activo).map((c) => ({ id: c.id, label: c.nombre, sub: '' }))
    : usuarios.filter((u) => u.rol === 'VETERINARIO' && u.activo).map((u) => ({ id: u.id, label: `${u.nombre} ${u.apellidos}`, sub: '' }))
  const delDia = citas.filter((c) => c.inicio.startsWith(fecha) && c.estado !== 'CANCELADA')
  const minutosOcupados = (id: number) => delDia.filter((c) => (modo === 'cons' ? c.idConsultorio : c.idVet) === id).reduce((s, c) => s + c.duracion, 0)

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input type="date" className={`${inputCls} !w-auto`} value={fecha} onChange={(e) => setFecha(e.target.value)} />
        <div className="flex overflow-hidden rounded-lg border border-slate-300 text-sm">
          {([['cons', 'Por consultorio'], ['vet', 'Por veterinario']] as const).map(([k, l]) => <button key={k} onClick={() => setModo(k)} className={`px-4 py-2 ${modo === k ? 'bg-brand-600 text-white' : 'bg-white'}`}>{l}</button>)}
        </div>
        <span className="text-sm text-slate-500">{DIAS[dia]} · {hc.laborable ? `${hc.apertura}–${hc.cierre}` : 'Clínica cerrada'}</span>
      </div>
      <div className="mb-3 flex flex-wrap gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded border-l-4 border-amber-500 bg-amber-100" /> Cita</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 bg-[repeating-linear-gradient(45deg,#fecaca,#fecaca_3px,#fee2e2_3px,#fee2e2_6px)]" /> Bloqueo</span>
        {modo === 'vet' && <span className="flex items-center gap-1"><i className="h-3 w-3 bg-slate-200" /> Fuera de turno</span>}
        <span className="flex items-center gap-1"><i className="h-3 w-3 border bg-white" /> Hueco disponible</span>
      </div>
      {!hc.laborable ? <Card><Empty>La clínica no labora este día.</Empty></Card> : (
        <Card className="overflow-x-auto !p-0">
          <div style={{ minWidth: 170 + (cierra - abre) * PX }}>
            <div className="flex border-b bg-slate-50 text-xs text-slate-500">
              <div className="w-[170px] shrink-0 px-3 py-2 font-semibold">{modo === 'cons' ? 'Consultorio' : 'Veterinario'}</div>
              <div className="relative h-8 flex-1">{horas.map((h) => <span key={h} className="absolute top-2 border-l border-slate-200 pl-1" style={{ left: (h - abre) * PX }}>{fromMin(h)}</span>)}</div>
            </div>
            {filas.map((r) => {
              const turnos = modo === 'vet' ? horariosPersonal.filter((h) => h.idUsuario === r.id && h.dia === dia) : []
              const pct = Math.round((minutosOcupados(r.id) / (cierra - abre)) * 100)
              return (
                <div key={r.id} className="flex border-b last:border-0">
                  <div className="w-[170px] shrink-0 px-3 py-3 text-sm"><b>{r.label}</b><span className="block text-xs text-slate-400">Ocupación {pct}%</span></div>
                  <div className={`relative h-14 flex-1 ${modo === 'vet' ? 'bg-slate-200' : 'bg-white'}`} style={{ width: (cierra - abre) * PX }}>
                    {modo === 'vet' && turnos.map((t) => <div key={t.id} className="absolute inset-y-0 bg-white" style={{ left: (Math.max(toMin(t.inicio), abre) - abre) * PX, width: (Math.min(toMin(t.fin), cierra) - Math.max(toMin(t.inicio), abre)) * PX }} />)}
                    {horas.map((h) => <div key={h} className="absolute inset-y-0 border-l border-slate-100" style={{ left: (h - abre) * PX }} />)}
                    {modo === 'vet' && bloqueos.filter((b) => b.idUsuario === r.id && b.fecha === fecha).map((b) => <div key={b.id} title={`${etiqueta(b.tipo)}: ${b.motivo}`} className="absolute inset-y-0 flex items-center justify-center overflow-hidden bg-[repeating-linear-gradient(45deg,#fecaca,#fecaca_5px,#fee2e2_5px,#fee2e2_10px)] text-[10px] text-red-800" style={{ left: (toMin(b.inicio) - abre) * PX, width: (toMin(b.fin) - toMin(b.inicio)) * PX }}>{etiqueta(b.tipo)}</div>)}
                    {delDia.filter((c) => (modo === 'cons' ? c.idConsultorio : c.idVet) === r.id).map((c) => (
                      <button key={c.id} onClick={() => onOpen(c.id)} title={`#${c.id} ${c.mascota} · ${c.cliente}`} className={`absolute inset-y-1 overflow-hidden rounded border-l-4 px-1.5 text-left text-[11px] leading-tight shadow-sm ${colorEstado[c.estado]}`} style={{ left: (toMin(c.inicio.slice(11, 16)) - abre) * PX, width: c.duracion * PX - 2 }}>
                        <b>{c.inicio.slice(11, 16)} {c.mascota}</b><span className="block truncate text-slate-600">{modo === 'cons' ? usuarios.find((u) => u.id === c.idVet)?.nombre : consultorios.find((x) => x.id === c.idConsultorio)?.nombre}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}
      <p className="mt-2 text-xs text-slate-400"><Pill tone="sky">Tip</Pill> Haz clic en un bloque para ver el detalle e intervenir la cita.</p>
    </>
  )
}

export default function MonitorCitas() {
  const [tab, setTab] = useState<'tabla' | 'ocupacion'>('tabla')
  const [abierta, setAbierta] = useState<number | null>(null)
  return (
    <>
      <PageHeader title="Monitor Global de Citas" subtitle="Supervisión, capacidad y resolución de excepciones de toda la clínica" />
      <Tabs tabs={[{ id: 'tabla', label: 'Tabla de auditoría' }, { id: 'ocupacion', label: 'Ocupación por recursos' }]} value={tab} onChange={setTab} />
      {tab === 'tabla' ? <Tabla onOpen={setAbierta} /> : <Ocupacion onOpen={setAbierta} />}
      {abierta !== null && <DetalleCita key={abierta} citaId={abierta} onClose={() => setAbierta(null)} />}
    </>
  )
}
