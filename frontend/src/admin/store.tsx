import { etiqueta } from '../shared/ui'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type {
  Bloqueo, Categoria, CitaAdmin, Consultorio, EstadoCita, HorarioClinica, HorarioPersonal, Movimiento, NotifAdmin, OrdenAdmin, Producto, Servicio, Tarifa, TipoConsultorio, Usuario,
} from './types'
import { api, textoError } from '../shared/api'
import { useAuth } from '../shared/auth'
import { diaSemana, toMin } from './util'

type Nuevo<T extends { id: number }> = Omit<T, 'id'> & { id?: number }

interface Datos {
  usuarios: Usuario[]; horariosPersonal: HorarioPersonal[]; bloqueos: Bloqueo[]; horariosClinica: HorarioClinica[]
  tipos: TipoConsultorio[]; consultorios: Consultorio[]; categorias: Categoria[]; servicios: Servicio[]; tarifas: Tarifa[]
  productos: Producto[]; movimientos: Movimiento[]; citas: CitaAdmin[]; ordenes: OrdenAdmin[]; notifs: NotifAdmin[]
}

/** Regla de negocio 3: toda reasignación pasa por la validación de disponibilidad. */
export function validarAsignacion(d: Pick<Datos, 'citas' | 'bloqueos' | 'horariosPersonal' | 'consultorios' | 'servicios'>, cita: CitaAdmin, idVet: number, idCons: number): string[] {
  const errs: string[] = []
  const fecha = cita.inicio.slice(0, 10)
  const ini = toMin(cita.inicio.slice(11, 16))
  const fin = ini + cita.duracion
  const dia = diaSemana(fecha)
  const svc = d.servicios.find((s) => s.id === cita.idServicio)
  const cons = d.consultorios.find((c) => c.id === idCons)
  if (cons && !cons.activo) errs.push('El consultorio está inactivo.')
  if (svc && cons && svc.idTipo !== cons.idTipo) errs.push('El tipo de consultorio no coincide con el que requiere el servicio.')
  const turnos = d.horariosPersonal.filter((h) => h.idUsuario === idVet && h.dia === dia)
  if (!turnos.some((h) => toMin(h.inicio) <= ini && toMin(h.fin) >= fin)) errs.push('El veterinario está fuera de turno en ese horario.')
  d.bloqueos.filter((b) => b.idUsuario === idVet && b.fecha === fecha && toMin(b.inicio) < fin && ini < toMin(b.fin)).forEach((b) => errs.push(`El veterinario tiene un bloqueo activo (${etiqueta(b.tipo)}: ${b.motivo}).`))
  d.citas.forEach((c) => {
    if (c.id === cita.id || c.estado === 'CANCELADA' || c.inicio.slice(0, 10) !== fecha) return
    const a = toMin(c.inicio.slice(11, 16))
    const b = a + c.duracion
    if (ini < b && a < fin) {
      if (c.idVet === idVet) errs.push(`El veterinario ya tiene la cita #${c.id} en ese horario.`)
      if (c.idConsultorio === idCons) errs.push(`El consultorio ya está ocupado por la cita #${c.id}.`)
    }
  })
  return [...new Set(errs)]
}

// ---------- DTO del backend ----------
interface PersonalDTO { idPersonal: number; idUsuario: number; correo: string; rol: Usuario['rol']; activo: boolean; nombre: string; apellidos: string; telefono: string; cedulaProfesional: string | null; especialidadEspecies: string | null }
interface HorarioDTO { idHorario: number; idPersonal: number; diaSemana: number; horaInicio: string; horaFin: string }
interface BloqueoDTO { idBloqueo: number; idPersonal: number; fechaInicio: string; fechaFin: string; motivo: Bloqueo['tipo']; notas: string | null }
interface HorarioClinicaDTO { diaSemana: number; horaApertura: string; horaCierre: string; laborable: boolean }
interface TipoDTO { idTipoConsultorio: number; nombre: string; activo: boolean }
interface ConsultorioDTO { idConsultorio: number; nombre: string; idTipoConsultorio: number; activo: boolean }
interface CategoriaDTO { idCategoria: number; nombre: string; descripcion: string | null; activo: boolean }
interface ServicioDTO { idServicio: number; idCategoria: number; idTipoConsultorio: number; nombre: string; descripcion: string | null; duracionMinutos: number; precioBase: number; activo: boolean; tarifas: { idTarifa: number; especie: string; pesoMinKg: number; pesoMaxKg: number; precioCalculado: number }[] }
interface ProductoDTO { idProducto: number; sku: string; nombre: string; tipo: Producto['tipo']; unidadMedida: string; precioUnitario: number; stockActual: number; stockMinimo: number; activo: boolean }
interface MovDTO { idMovimiento: number; idProducto: number; idUsuario: number; tipoMovimiento: Movimiento['tipo']; cantidad: number; referencia: string | null; fechaMovimiento: string }
interface CitaDTO { idCita: number; estado: string; fechaHoraInicio: string; duracionMinutos: number; nombreCliente: string; nombreMascota: string; especieMascota: string; idServicio: number; idVeterinario: number; idConsultorio: number | null; costoEstimado: number; notas: string | null; motivoCancelacion: string | null; createdAt: string }
interface OrdenDTO { idOrden: number; estado: OrdenAdmin['estado']; fechaCreacion: string; idCita: number | null; nombreCliente: string; detalles: { descripcionSnapshot: string; precioUnitarioSnapshot: number; cantidad: number; tipoItem: string }[]; pagos: { metodoPago: string; monto: number; referenciaPago: string | null; folioRecibo: string; fechaPago: string }[] }
interface NotifDTO { idNotificacion: number; canal: NotifAdmin['canal']; tipo: string; correoUsuario: string; estado: NotifAdmin['estado']; fechaEnvio: string | null; fechaProgramada: string | null }

const hhmm = (v: string) => v.slice(0, 5)
const aCita = (c: CitaDTO): CitaAdmin => ({
  id: c.idCita, inicio: c.fechaHoraInicio.slice(0, 16), duracion: c.duracionMinutos, cliente: c.nombreCliente, mascota: c.nombreMascota, especie: c.especieMascota,
  idServicio: c.idServicio, idVet: c.idVeterinario, idConsultorio: c.idConsultorio ?? 0, costo: Number(c.costoEstimado),
  estado: (c.estado === 'COMPLETADA' ? 'FINALIZADA' : c.estado === 'NO_SHOW' ? 'CANCELADA' : c.estado) as EstadoCita,
  notas: [c.notas, c.motivoCancelacion && `Cancelada: ${c.motivoCancelacion}`].filter(Boolean).join(' · '),
  historial: [{ estado: 'PENDIENTE', fecha: c.createdAt, por: 'Sistema' }, ...(c.estado !== 'PENDIENTE' ? [{ estado: c.estado === 'COMPLETADA' ? 'FINALIZADA' : c.estado, fecha: c.createdAt, por: 'Sistema' }] : [])],
})
const aOrden = (o: OrdenDTO): OrdenAdmin => ({
  id: o.idOrden, folio: o.estado === 'PAGADA' && o.pagos.length ? o.pagos[o.pagos.length - 1].folioRecibo : undefined, cliente: o.nombreCliente,
  fecha: o.pagos.length ? o.pagos[o.pagos.length - 1].fechaPago : o.fechaCreacion, estado: o.estado, idCita: o.idCita ?? undefined,
  detalles: o.detalles.map((d) => ({ desc: d.descripcionSnapshot, precio: Number(d.precioUnitarioSnapshot), cant: d.cantidad, tipo: d.tipoItem })),
  pagos: o.pagos.map((p) => ({ metodo: p.metodoPago, monto: Number(p.monto), ref: p.referenciaPago ?? '' })),
})

interface AdminStore extends Datos {
  passwordInicial: boolean
  cargando: boolean
  aviso: string
  /** Devuelve null si se guardó o el mensaje de error del servidor (el formulario sigue abierto con sus datos). */
  saveUsuario: (u: Nuevo<Usuario> & { password?: string }) => Promise<string | null>
  toggleUsuario: (id: number) => void
  setJornada: (idUsuario: number, turnos: { dia: number; inicio: string; fin: string }[]) => void
  saveBloqueo: (b: Nuevo<Bloqueo>) => void
  deleteBloqueo: (id: number) => void
  saveHorarioClinica: (h: HorarioClinica) => void
  saveTipo: (t: Nuevo<TipoConsultorio>) => void
  toggleTipo: (id: number) => void
  saveConsultorio: (c: Nuevo<Consultorio>) => void
  toggleConsultorio: (id: number) => void
  saveCategoria: (c: Nuevo<Categoria>) => void
  toggleCategoria: (id: number) => void
  saveServicio: (s: Nuevo<Servicio>) => void
  toggleServicio: (id: number) => void
  saveTarifas: (idServicio: number, t: Omit<Tarifa, 'id' | 'idServicio'>[]) => void
  /** El stock_actual NO se edita aquí (regla 7): solo se fija en 0 al crear. */
  saveProducto: (p: Nuevo<Omit<Producto, 'stockActual'>>) => void
  toggleProducto: (id: number) => void
  registrarMovimiento: (m: { idProducto: number; tipo: 'ENTRADA' | 'AJUSTE'; cantidad: number; referencia: string }) => void
  reasignarCita: (id: number, idVet: number, idConsultorio: number) => void
  cancelarCita: (id: number, motivo: string) => void
  reintentarNotif: (id: number) => void
  cambiarPassword: () => void
}

const Ctx = createContext<AdminStore | null>(null)
export const useAdmin = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('AdminProvider ausente')
  return s
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const { usuario: yo } = useAuth()
  const [cargando, setCargando] = useState(true)
  const [aviso, setAviso] = useState('')
  const [d, setD] = useState<Datos>({ usuarios: [], horariosPersonal: [], bloqueos: [], horariosClinica: [], tipos: [], consultorios: [], categorias: [], servicios: [], tarifas: [], productos: [], movimientos: [], citas: [], ordenes: [], notifs: [] })

  const recargar = useCallback(async () => {
    try {
      const hoy = new Date()
      const iso = (x: Date) => x.toISOString().slice(0, 10)
      const desde = new Date(hoy); desde.setDate(hoy.getDate() - 60)
      const hasta = new Date(hoy); hasta.setDate(hoy.getDate() + 90)
      const [personal, hc, tipos, cons, cats, svs, prods, movs, citas, ords, nots] = await Promise.all([
        api<PersonalDTO[]>('/api/personal'),
        api<HorarioClinicaDTO[]>('/api/config/horarios-clinica'),
        api<TipoDTO[]>('/api/consultorios/tipos'),
        api<ConsultorioDTO[]>('/api/consultorios'),
        api<CategoriaDTO[]>('/api/categorias-servicio', { query: { incluirInactivas: true } }),
        api<ServicioDTO[]>('/api/servicios', { query: { incluirInactivos: true } }),
        api<ProductoDTO[]>('/api/inventario/productos', { query: { incluirInactivos: true } }),
        api<MovDTO[]>('/api/inventario/movimientos'),
        api<CitaDTO[]>('/api/recepcion/citas', { query: { desde: iso(desde), hasta: iso(hasta) } }),
        api<OrdenDTO[]>('/api/caja/ordenes'),
        api<NotifDTO[]>('/api/notificaciones'),
      ])
      // Turnos y bloqueos se consultan por empleado
      const porPersonal = await Promise.all(personal.map(async (p) => ({
        horarios: await api<HorarioDTO[]>(`/api/personal/${p.idPersonal}/horarios`),
        bloqueos: await api<BloqueoDTO[]>(`/api/personal/${p.idPersonal}/bloqueos`),
      })))
      setD({
        usuarios: personal.map((p) => ({ id: p.idPersonal, idUsuario: p.idUsuario, correo: p.correo, rol: p.rol, activo: p.activo, nombre: p.nombre, apellidos: p.apellidos, telefono: p.telefono, cedula: p.cedulaProfesional ?? undefined, especialidades: p.especialidadEspecies ?? undefined })),
        horariosPersonal: porPersonal.flatMap((x) => x.horarios).map((h) => ({ id: h.idHorario, idUsuario: h.idPersonal, dia: h.diaSemana, inicio: hhmm(h.horaInicio), fin: hhmm(h.horaFin) })),
        bloqueos: porPersonal.flatMap((x) => x.bloqueos).map((b) => ({ id: b.idBloqueo, idUsuario: b.idPersonal, tipo: b.motivo, fecha: b.fechaInicio.slice(0, 10), inicio: b.fechaInicio.slice(11, 16), fin: b.fechaFin.slice(11, 16), motivo: b.notas ?? '' })),
        horariosClinica: hc.map((h) => ({ dia: h.diaSemana, apertura: hhmm(h.horaApertura), cierre: hhmm(h.horaCierre), laborable: h.laborable })),
        tipos: tipos.map((t) => ({ id: t.idTipoConsultorio, nombre: t.nombre, activo: t.activo })),
        consultorios: cons.map((c) => ({ id: c.idConsultorio, nombre: c.nombre, idTipo: c.idTipoConsultorio, activo: c.activo })),
        categorias: cats.map((c) => ({ id: c.idCategoria, nombre: c.nombre, descripcion: c.descripcion ?? '', activo: c.activo })),
        servicios: svs.map((s) => ({ id: s.idServicio, idCategoria: s.idCategoria, idTipo: s.idTipoConsultorio, nombre: s.nombre, duracion: s.duracionMinutos, precioBase: Number(s.precioBase), descripcion: s.descripcion ?? '', activo: s.activo })),
        tarifas: svs.flatMap((s) => (s.tarifas ?? []).map((t) => ({ id: t.idTarifa, idServicio: s.idServicio, especie: t.especie, pesoMin: Number(t.pesoMinKg), pesoMax: Number(t.pesoMaxKg), precio: Number(t.precioCalculado) }))),
        productos: prods.map((p) => ({ id: p.idProducto, sku: p.sku, nombre: p.nombre, tipo: p.tipo, unidad: p.unidadMedida, precio: Number(p.precioUnitario), stockActual: p.stockActual, stockMinimo: p.stockMinimo, activo: p.activo })),
        movimientos: movs.map((m) => ({ id: m.idMovimiento, idProducto: m.idProducto, tipo: m.tipoMovimiento, cantidad: m.cantidad, referencia: m.referencia ?? '', idUsuario: m.idUsuario, fecha: m.fechaMovimiento.slice(0, 16) })),
        citas: citas.map(aCita),
        ordenes: ords.map(aOrden),
        notifs: nots.map((n) => ({ id: n.idNotificacion, canal: n.canal, tipo: n.tipo, destinatario: n.correoUsuario, estado: n.estado, fecha: n.fechaEnvio ?? n.fechaProgramada ?? '' })),
      })
    } catch (e) {
      setAviso(textoError(e))
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { void recargar() }, [recargar])

  /** Ejecuta una operación contra la API, avisa si falla y vuelve a cargar para reflejar el estado real. */
  const run = useCallback((fn: () => Promise<unknown>) => {
    setAviso('')
    fn().catch((e) => setAviso(textoError(e))).finally(() => { void recargar() })
  }, [recargar])

  /** Como `run`, pero devuelve el error para mostrarlo dentro del formulario sin cerrarlo. */
  const runRes = useCallback(async (fn: () => Promise<unknown>): Promise<string | null> => {
    setAviso('')
    try { await fn(); return null } catch (e) { return textoError(e) } finally { void recargar() }
  }, [recargar])

  const value: AdminStore = useMemo(() => ({
    ...d, passwordInicial: false, cargando, aviso,
    saveUsuario: (u) => runRes(async () => {
      if (u.id) await api(`/api/personal/${u.id}`, { method: 'PUT', body: { nombre: u.nombre, apellidos: u.apellidos, telefono: u.telefono, cedulaProfesional: u.cedula ?? null, especialidadEspecies: u.especialidades ?? null } })
      else await api('/api/personal', { method: 'POST', body: { correo: u.correo, password: u.password, rol: u.rol, nombre: u.nombre, apellidos: u.apellidos, telefono: u.telefono, cedulaProfesional: u.cedula ?? null, especialidadEspecies: u.especialidades ?? null } })
    }),
    toggleUsuario: (id) => run(() => api(`/api/personal/${id}/${d.usuarios.find((x) => x.id === id)?.activo ? 'desactivar' : 'reactivar'}`, { method: 'PATCH' })),
    setJornada: (idUsuario, turnos) => run(async () => {
      for (const h of d.horariosPersonal.filter((x) => x.idUsuario === idUsuario)) await api(`/api/personal/${idUsuario}/horarios/${h.id}`, { method: 'DELETE' })
      for (const t of turnos) await api(`/api/personal/${idUsuario}/horarios`, { method: 'POST', body: { diaSemana: t.dia, horaInicio: t.inicio, horaFin: t.fin } })
    }),
    saveBloqueo: (b) => run(async () => {
      const body = { fechaInicio: `${b.fecha}T${b.inicio}:00`, fechaFin: `${b.fecha}T${b.fin}:00`, motivo: b.tipo, notas: b.motivo || null }
      if (b.id) await api(`/api/personal/${b.idUsuario}/bloqueos/${b.id}`, { method: 'PUT', body })
      else await api(`/api/personal/${b.idUsuario}/bloqueos`, { method: 'POST', body })
    }),
    deleteBloqueo: (id) => run(() => api(`/api/personal/${d.bloqueos.find((x) => x.id === id)?.idUsuario}/bloqueos/${id}`, { method: 'DELETE' })),
    saveHorarioClinica: (h) => run(() => api('/api/config/horarios-clinica', {
      method: 'PUT',
      body: d.horariosClinica.map((x) => (x.dia === h.dia ? h : x)).map((x) => ({ diaSemana: x.dia, horaApertura: x.apertura, horaCierre: x.cierre, laborable: x.laborable })),
    })),
    saveTipo: (t) => run(() => (t.id ? api(`/api/consultorios/tipos/${t.id}`, { method: 'PUT', body: { nombre: t.nombre, descripcion: null } }) : api('/api/consultorios/tipos', { method: 'POST', body: { nombre: t.nombre, descripcion: null } }))),
    toggleTipo: (id) => run(() => api(`/api/consultorios/tipos/${id}/${d.tipos.find((x) => x.id === id)?.activo ? 'desactivar' : 'reactivar'}`, { method: 'PATCH' })),
    saveConsultorio: (c) => run(() => (c.id ? api(`/api/consultorios/${c.id}`, { method: 'PUT', body: { nombre: c.nombre, idTipoConsultorio: c.idTipo } }) : api('/api/consultorios', { method: 'POST', body: { nombre: c.nombre, idTipoConsultorio: c.idTipo } }))),
    toggleConsultorio: (id) => run(() => api(`/api/consultorios/${id}/${d.consultorios.find((x) => x.id === id)?.activo ? 'desactivar' : 'reactivar'}`, { method: 'PATCH' })),
    saveCategoria: (c) => run(() => (c.id ? api(`/api/categorias-servicio/${c.id}`, { method: 'PUT', body: { nombre: c.nombre, descripcion: c.descripcion || null } }) : api('/api/categorias-servicio', { method: 'POST', body: { nombre: c.nombre, descripcion: c.descripcion || null } }))),
    toggleCategoria: (id) => run(() => (d.categorias.find((x) => x.id === id)?.activo ? api(`/api/categorias-servicio/${id}`, { method: 'DELETE' }) : api(`/api/categorias-servicio/${id}/reactivar`, { method: 'PATCH' }))),
    saveServicio: (s) => run(() => {
      const body = { idCategoria: s.idCategoria, idTipoConsultorio: s.idTipo, nombre: s.nombre, descripcion: s.descripcion || null, duracionMinutos: s.duracion, precioBase: s.precioBase }
      return s.id ? api(`/api/servicios/${s.id}`, { method: 'PUT', body }) : api('/api/servicios', { method: 'POST', body })
    }),
    toggleServicio: (id) => run(() => (d.servicios.find((x) => x.id === id)?.activo ? api(`/api/servicios/${id}`, { method: 'DELETE' }) : api(`/api/servicios/${id}/reactivar`, { method: 'PATCH' }))),
    saveTarifas: (idServicio, nuevas) => run(async () => {
      for (const t of d.tarifas.filter((x) => x.idServicio === idServicio)) await api(`/api/servicios/${idServicio}/tarifas/${t.id}`, { method: 'DELETE' })
      for (const t of nuevas) await api(`/api/servicios/${idServicio}/tarifas`, { method: 'POST', body: { especie: t.especie, pesoMinKg: t.pesoMin, pesoMaxKg: t.pesoMax, precioCalculado: t.precio } })
    }),
    saveProducto: (p) => run(() => {
      const body = { sku: p.sku, nombre: p.nombre, tipo: p.tipo, unidadMedida: p.unidad, precioUnitario: p.precio, stockMinimo: p.stockMinimo }
      return p.id ? api(`/api/inventario/productos/${p.id}`, { method: 'PUT', body }) : api('/api/inventario/productos', { method: 'POST', body: { ...body, stockInicial: 0 } })
    }),
    toggleProducto: (id) => run(() => (d.productos.find((x) => x.id === id)?.activo ? api(`/api/inventario/productos/${id}`, { method: 'DELETE' }) : api(`/api/inventario/productos/${id}/reactivar`, { method: 'PATCH' }))),
    registrarMovimiento: (m) => run(() => api(m.tipo === 'ENTRADA' ? '/api/inventario/movimientos/entradas' : '/api/inventario/movimientos/ajustes', { method: 'POST', body: { idProducto: m.idProducto, cantidad: m.cantidad, referencia: m.referencia || null } })),
    reasignarCita: (id, idVet, idConsultorio) => run(async () => {
      const c = d.citas.find((x) => x.id === id)
      if (c && c.idVet !== idVet) await api(`/api/citas/${id}/reagendar`, { method: 'PUT', body: { fechaHoraInicio: `${c.inicio}:00`, idVeterinario: idVet } })
      await api(`/api/recepcion/citas/${id}/consultorio`, { method: 'PATCH', body: { idConsultorio } })
    }),
    cancelarCita: (id, motivo) => run(() => api(`/api/recepcion/citas/${id}/cancelar`, { method: 'PATCH', body: { motivo: motivo.trim() || 'Cancelada por administración' } })),
    reintentarNotif: () => run(() => api('/api/notificaciones/ejecutar-recordatorios', { method: 'POST' })),
    cambiarPassword: () => { void yo },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [d, cargando, aviso, run, yo])

  return (
    <Ctx.Provider value={value}>
      {aviso && <p className="fixed left-1/2 top-3 z-[70] -translate-x-1/2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white shadow-lg" role="alert">{aviso}</p>}
      {cargando ? <p className="p-6 text-sm text-slate-500">Cargando…</p> : children}
    </Ctx.Provider>
  )
}
