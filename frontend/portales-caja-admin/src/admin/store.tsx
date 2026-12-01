import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type {
  Bloqueo, Categoria, CitaAdmin, Consultorio, HorarioClinica, HorarioPersonal, Movimiento, NotifAdmin, OrdenAdmin, Producto, Servicio, Tarifa, TipoConsultorio, Usuario,
} from './types'
import {
  ADMIN_ID, bloqueosIni, categoriasIni, consultoriosIni, horariosClinicaIni, horariosPersonalIni, movimientosIni, notifsIni, productosIni, seedCitasOrdenes, serviciosIni, tarifasIni, tiposIni, usuariosIni,
} from './data/mock'
import { diaSemana, toMin } from './util'

type Nuevo<T extends { id: number }> = Omit<T, 'id'> & { id?: number }
function upsert<T extends { id: number }>(list: T[], item: Nuevo<T>): T[] {
  if (item.id) return list.map((x) => (x.id === item.id ? ({ ...x, ...item } as T) : x))
  return [...list, { ...item, id: Math.max(0, ...list.map((x) => x.id)) + 1 } as T]
}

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
  d.bloqueos.filter((b) => b.idUsuario === idVet && b.fecha === fecha && toMin(b.inicio) < fin && ini < toMin(b.fin)).forEach((b) => errs.push(`El veterinario tiene un bloqueo activo (${b.tipo}: ${b.motivo}).`))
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

interface AdminStore extends Datos {
  passwordInicial: boolean
  saveUsuario: (u: Nuevo<Usuario>) => void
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
  const [seed] = useState(seedCitasOrdenes)
  const [usuarios, setUsuarios] = useState(usuariosIni)
  const [horariosPersonal, setHP] = useState(horariosPersonalIni)
  const [bloqueos, setBloqueos] = useState(bloqueosIni)
  const [horariosClinica, setHC] = useState(horariosClinicaIni)
  const [tipos, setTipos] = useState(tiposIni)
  const [consultorios, setConsultorios] = useState(consultoriosIni)
  const [categorias, setCategorias] = useState(categoriasIni)
  const [servicios, setServicios] = useState(serviciosIni)
  const [tarifas, setTarifas] = useState(tarifasIni)
  const [productos, setProductos] = useState(productosIni)
  const [movimientos, setMovimientos] = useState(movimientosIni)
  const [citas, setCitas] = useState(seed.citas)
  const [ordenes] = useState(seed.ordenes)
  const [notifs, setNotifs] = useState(notifsIni)
  const [passwordInicial, setPasswordInicial] = useState(true)

  const toggle = <T extends { id: number; activo: boolean }>(set: React.Dispatch<React.SetStateAction<T[]>>) => (id: number) =>
    set((l) => l.map((x) => (x.id === id ? { ...x, activo: !x.activo } : x)))

  const value: AdminStore = useMemo(() => ({
    usuarios, horariosPersonal, bloqueos, horariosClinica, tipos, consultorios, categorias, servicios, tarifas, productos, movimientos, citas, ordenes, notifs, passwordInicial,
    saveUsuario: (u) => setUsuarios((l) => upsert(l, u)),
    toggleUsuario: toggle(setUsuarios),
    setJornada: (idUsuario, turnos) => setHP((l) => {
      const resto = l.filter((h) => h.idUsuario !== idUsuario)
      let id = Math.max(0, ...l.map((h) => h.id))
      return [...resto, ...turnos.map((t) => ({ id: ++id, idUsuario, ...t }))]
    }),
    saveBloqueo: (b) => setBloqueos((l) => upsert(l, b)),
    deleteBloqueo: (id) => setBloqueos((l) => l.filter((b) => b.id !== id)),
    saveHorarioClinica: (h) => setHC((l) => l.map((x) => (x.dia === h.dia ? h : x))),
    saveTipo: (t) => setTipos((l) => upsert(l, t)),
    toggleTipo: toggle(setTipos),
    saveConsultorio: (c) => setConsultorios((l) => upsert(l, c)),
    toggleConsultorio: toggle(setConsultorios),
    saveCategoria: (c) => setCategorias((l) => upsert(l, c)),
    toggleCategoria: toggle(setCategorias),
    saveServicio: (s) => setServicios((l) => upsert(l, s)),
    toggleServicio: toggle(setServicios),
    saveTarifas: (idServicio, nuevas) => setTarifas((l) => {
      let id = Math.max(0, ...l.map((t) => t.id))
      return [...l.filter((t) => t.idServicio !== idServicio), ...nuevas.map((t) => ({ ...t, idServicio, id: ++id }))]
    }),
    saveProducto: (p) => setProductos((l) => (p.id ? l.map((x) => (x.id === p.id ? { ...x, ...p } : x)) : [...l, { ...p, stockActual: 0, id: Math.max(0, ...l.map((x) => x.id)) + 1 } as Producto])),
    toggleProducto: toggle(setProductos),
    registrarMovimiento: (m) => {
      setProductos((l) => l.map((p) => (p.id === m.idProducto ? { ...p, stockActual: p.stockActual + m.cantidad } : p)))
      setMovimientos((l) => [...l, { id: Math.max(0, ...l.map((x) => x.id)) + 1, ...m, idUsuario: ADMIN_ID, fecha: new Date().toISOString().slice(0, 16) }])
    },
    reasignarCita: (id, idVet, idConsultorio) => setCitas((l) => l.map((c) => (c.id === id ? { ...c, idVet, idConsultorio, historial: [...c.historial, { estado: `REASIGNADA (vet #${idVet}, cons. #${idConsultorio})`, fecha: new Date().toISOString().slice(0, 16), por: 'Administrador' }] } : c))),
    cancelarCita: (id, motivo) => setCitas((l) => l.map((c) => (c.id === id ? { ...c, estado: 'CANCELADA', notas: motivo ? `${c.notas ? c.notas + ' · ' : ''}Cancelada por administración: ${motivo}` : c.notas, historial: [...c.historial, { estado: 'CANCELADA', fecha: new Date().toISOString().slice(0, 16), por: 'Administrador' }] } : c))),
    reintentarNotif: (id) => {
      setNotifs((l) => l.map((n) => (n.id === id ? { ...n, estado: 'PENDIENTE', error: undefined } : n)))
      setTimeout(() => setNotifs((l) => l.map((n) => (n.id === id ? { ...n, estado: 'ENVIADA' } : n))), 1200)
    },
    cambiarPassword: () => setPasswordInicial(false),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [usuarios, horariosPersonal, bloqueos, horariosClinica, tipos, consultorios, categorias, servicios, tarifas, productos, movimientos, citas, ordenes, notifs, passwordInicial])

  const _unused = useCallback(() => {}, [])
  void _unused
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
