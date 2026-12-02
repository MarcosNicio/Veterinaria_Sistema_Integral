import { useMemo, useState } from 'react'
import { AlertTriangle, Check } from 'lucide-react'
import { hoyISO, useStore } from '../store'
import { textoError } from '../../shared/api'
import type { Cita, Especie } from '../types'
import { Button, Field, Modal, inputCls, money , etiqueta } from '../../shared/ui'

export const toMin = (h: string) => parseInt(h.slice(0, 2), 10) * 60 + parseInt(h.slice(3), 10)
export const HORA_APERTURA = '08:00'
export const HORA_CIERRE = '19:00'

export function conflictos(citas: Cita[], nueva: { id?: number; fecha: string; hora: string; duracionMin: number; idVeterinario: number; idConsultorio: number | null }) {
  const ini = toMin(nueva.hora)
  const fin = ini + nueva.duracionMin
  const msgs: string[] = []
  if (ini < toMin(HORA_APERTURA) || fin > toMin(HORA_CIERRE)) msgs.push(`Fuera del horario de la clínica (${HORA_APERTURA}–${HORA_CIERRE}).`)
  for (const c of citas) {
    if (c.id === nueva.id || c.estado === 'CANCELADA' || c.fecha !== nueva.fecha) continue
    const a = toMin(c.hora)
    const b = a + c.duracionMin
    if (ini < b && a < fin) {
      if (c.idVeterinario === nueva.idVeterinario) msgs.push(`El veterinario ya tiene una cita de ${c.hora} a ${String(Math.floor(b / 60)).padStart(2, '0')}:${String(b % 60).padStart(2, '0')}.`)
      if (nueva.idConsultorio && c.idConsultorio === nueva.idConsultorio) msgs.push('El consultorio está ocupado en ese horario.')
    }
  }
  return [...new Set(msgs)]
}

export default function AgendarModal({ cita, onClose }: { cita?: Cita; onClose: () => void }) {
  const { clientes, mascotas, citas, guardarCita, guardarCliente, guardarMascota, servicios, veterinarios, consultorios, precioPara } = useStore()
  const [errorEnvio, setErrorEnvio] = useState('')
  const [guardando, setGuardando] = useState(false)
  const editando = !!cita
  const [paso, setPaso] = useState(editando ? 3 : 1)

  // Paso 1
  const [idCliente, setIdCliente] = useState<number | ''>(cita?.idCliente ?? '')
  const [idMascota, setIdMascota] = useState<number | ''>(cita?.idMascota ?? '')
  const [busq, setBusq] = useState('')
  const [alta, setAlta] = useState(false)
  const [nuevoCli, setNuevoCli] = useState({ nombre: '', telefono: '', email: '' })
  const [nuevaMasc, setNuevaMasc] = useState<{ nombre: string; especie: Especie; raza: string; pesoKg: string; sexo: 'MACHO' | 'HEMBRA' }>({ nombre: '', especie: 'Perro', raza: '', pesoKg: '', sexo: 'MACHO' })

  // Paso 2
  const [idServicio, setIdServicio] = useState<number>(cita?.idServicio ?? servicios[0]?.id ?? 0)
  // Paso 3
  const [fecha, setFecha] = useState(cita?.fecha ?? hoyISO())
  const [hora, setHora] = useState(cita?.hora ?? '12:00')
  const [idVet, setIdVet] = useState<number>(cita?.idVeterinario ?? veterinarios[0]?.id ?? 0)
  const [idCons, setIdCons] = useState<number | ''>(cita?.idConsultorio ?? '')

  const resultados = useMemo(() => clientes.filter((c) => (c.nombre + c.telefono).toLowerCase().includes(busq.toLowerCase())), [clientes, busq])
  const mascotasCli = mascotas.filter((m) => m.idCliente === idCliente)
  const mascota = mascotas.find((m) => m.id === idMascota)
  const servicio = servicios.find((s) => s.id === idServicio) ?? servicios[0]
  if (!servicio) return <Modal title="Agendar cita" onClose={onClose}><p className="text-sm">No hay servicios registrados.</p></Modal>
  const costo = mascota ? precioPara(idServicio, mascota.especie, mascota.pesoKg) : servicio.precioBase

  const errores = conflictos(citas, { id: cita?.id, fecha, hora, duracionMin: servicio.duracionMin, idVeterinario: idVet, idConsultorio: idCons || null })

  const paso1Valido = alta ? nuevoCli.nombre && nuevoCli.telefono && nuevaMasc.nombre && nuevaMasc.pesoKg : idCliente && idMascota

  async function siguiente() {
    setErrorEnvio('')
    if (paso === 1 && alta) {
      try {
        const cid = await guardarCliente({ ...nuevoCli, idUsuario: null, responsables: [] })
        const mid = await guardarMascota({ idCliente: cid, nombre: nuevaMasc.nombre, especie: nuevaMasc.especie, raza: nuevaMasc.raza || 'Mestizo', pesoKg: Number(nuevaMasc.pesoKg), edad: '—', sexo: nuevaMasc.sexo })
        setIdCliente(cid); setIdMascota(mid); setAlta(false)
      } catch (e) { setErrorEnvio(textoError(e)); return }
    }
    setPaso(paso + 1)
  }

  async function guardar() {
    setGuardando(true); setErrorEnvio('')
    try {
    await guardarCita({
      id: cita?.id, fecha, hora, duracionMin: servicio.duracionMin, idCliente: Number(idCliente), idMascota: Number(idMascota),
      idServicio, idVeterinario: idVet, idConsultorio: idCons || null, estado: cita?.estado ?? 'PENDIENTE', costoEstimado: costo, origen: cita?.origen ?? 'MOSTRADOR',
    })
    onClose()
    } catch (e) { setErrorEnvio(textoError(e)) } finally { setGuardando(false) }
  }

  return (
    <Modal title={editando ? 'Reagendar cita' : 'Agendar cita en mostrador'} onClose={onClose} wide>
      <ol className="mb-5 flex items-center gap-2 text-xs font-medium">
        {['Cliente y mascota', 'Servicio', 'Fecha y disponibilidad'].map((t, i) => (
          <li key={t} className={`flex items-center gap-1.5 rounded-full px-3 py-1 ${paso === i + 1 ? 'bg-brand-600 text-white' : paso > i + 1 ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500'}`}>
            {paso > i + 1 ? <Check size={16} /> : i + 1}. {t}
          </li>
        ))}
      </ol>

      {paso === 1 && (
        <div className="space-y-4">
          {!alta ? (
            <>
              <Field label="Buscar cliente (nombre o teléfono)">
                <input className={inputCls} value={busq} onChange={(e) => setBusq(e.target.value)} placeholder="Ej. Guadalupe" />
              </Field>
              <div className="max-h-40 divide-y overflow-auto rounded-lg border border-slate-200">
                {resultados.map((c) => (
                  <button key={c.id} onClick={() => { setIdCliente(c.id); setIdMascota('') }} className={`flex w-full justify-between px-3 py-2 text-left text-sm hover:bg-slate-50 ${idCliente === c.id ? 'bg-brand-50' : ''}`}>
                    <span>{c.nombre}</span><span className="text-slate-400">{c.telefono}</span>
                  </button>
                ))}
              </div>
              {idCliente !== '' && (
                <Field label="Mascota">
                  <select className={inputCls} value={idMascota} onChange={(e) => setIdMascota(Number(e.target.value))}>
                    <option value="">Selecciona…</option>
                    {mascotasCli.map((m) => <option key={m.id} value={m.id}>{m.nombre} · {m.especie} · {m.pesoKg} kg</option>)}
                  </select>
                </Field>
              )}
              <Button variant="secondary" onClick={() => setAlta(true)}>+ Alta rápida de cliente y mascota</Button>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Nombre del cliente"><input className={inputCls} value={nuevoCli.nombre} onChange={(e) => setNuevoCli({ ...nuevoCli, nombre: e.target.value })} /></Field>
                <Field label="Teléfono"><input className={inputCls} value={nuevoCli.telefono} onChange={(e) => setNuevoCli({ ...nuevoCli, telefono: e.target.value })} /></Field>
                <div className="sm:col-span-2"><Field label="Correo (para enviar recibos)"><input className={inputCls} type="email" value={nuevoCli.email} onChange={(e) => setNuevoCli({ ...nuevoCli, email: e.target.value })} /></Field></div>
                <Field label="Nombre de la mascota"><input className={inputCls} value={nuevaMasc.nombre} onChange={(e) => setNuevaMasc({ ...nuevaMasc, nombre: e.target.value })} /></Field>
                <Field label="Especie">
                  <select className={inputCls} value={nuevaMasc.especie} onChange={(e) => setNuevaMasc({ ...nuevaMasc, especie: e.target.value as Especie })}>
                    {['Perro', 'Gato', 'Otra'].map((x) => <option key={x} value={x}>{etiqueta(x)}</option>)}
                  </select>
                </Field>
                <Field label="Sexo"><select className={inputCls} value={nuevaMasc.sexo} onChange={(e) => setNuevaMasc({ ...nuevaMasc, sexo: e.target.value as 'MACHO' | 'HEMBRA' })}><option value="MACHO">Macho</option><option value="HEMBRA">Hembra</option></select></Field>
                <Field label="Raza"><input className={inputCls} value={nuevaMasc.raza} onChange={(e) => setNuevaMasc({ ...nuevaMasc, raza: e.target.value })} /></Field>
                <Field label="Peso (kg)"><input className={inputCls} type="number" min="0" step="0.1" value={nuevaMasc.pesoKg} onChange={(e) => setNuevaMasc({ ...nuevaMasc, pesoKg: e.target.value })} /></Field>
              </div>
              <Button variant="ghost" onClick={() => setAlta(false)}>← Volver a buscar cliente existente</Button>
            </>
          )}
        </div>
      )}

      {paso === 2 && (
        <div className="space-y-4">
          <Field label="Servicio">
            <select className={inputCls} value={idServicio} onChange={(e) => setIdServicio(Number(e.target.value))}>
              {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre} ({s.duracionMin} min)</option>)}
            </select>
          </Field>
          <div className="rounded-lg bg-brand-50 p-4 text-sm">
            <p className="text-slate-600">Costo estimado{mascota && <> para <b>{mascota.nombre}</b> ({mascota.especie}, {mascota.pesoKg} kg)</>}</p>
            <p className="text-2xl font-bold text-brand-700">{money(costo)}</p>
            <p className="text-xs text-slate-500">Calculado según tarifa por especie y peso. Duración: {servicio.duracionMin} min.</p>
          </div>
        </div>
      )}

      {paso === 3 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Fecha"><input type="date" className={inputCls} value={fecha} onChange={(e) => setFecha(e.target.value)} /></Field>
            <Field label="Hora"><input type="time" step={900} className={inputCls} value={hora} onChange={(e) => setHora(e.target.value)} /></Field>
            <Field label="Veterinario">
              <select className={inputCls} value={idVet} onChange={(e) => setIdVet(Number(e.target.value))}>
                {veterinarios.map((v) => <option key={v.id} value={v.id}>{v.nombre}</option>)}
              </select>
            </Field>
            <Field label="Consultorio (opcional)">
              <select className={inputCls} value={idCons} onChange={(e) => setIdCons(e.target.value ? Number(e.target.value) : '')}>
                <option value="">Asignar al llegar</option>
                {consultorios.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </Field>
          </div>
          {errores.length > 0 ? (
            <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <ul className="list-disc pl-4">{errores.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
          ) : (
            <p className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"><Check size={16} /> Horario disponible · Costo estimado {money(costo)}</p>
          )}
        </div>
      )}

      {errorEnvio && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{errorEnvio}</p>}
      <div className="mt-6 flex justify-between">
        <Button variant="ghost" onClick={() => (paso === 1 || (editando && paso === 3) ? onClose() : setPaso(paso - 1))}>{paso === 1 || (editando && paso === 3) ? 'Cancelar' : '← Atrás'}</Button>
        {paso < 3 ? (
          <Button onClick={siguiente} disabled={paso === 1 && !paso1Valido}>Siguiente →</Button>
        ) : (
          <Button onClick={guardar} disabled={guardando || errores.length > 0 || !idCliente || !idMascota}>{editando ? 'Guardar cambios' : 'Confirmar cita'}</Button>
        )}
      </div>
    </Modal>
  )
}
