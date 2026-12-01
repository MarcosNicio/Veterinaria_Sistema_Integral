import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Cita, Cliente, Consultorio, EstadoCita, Mascota, Notificacion, Orden, OrdenDetalle, Pago, Personal, Producto, Servicio, TarifaServicio } from './types'
import { TASA_IVA } from './types'
import { api, textoError } from '../shared/api'

export const hoyISO = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export const calcTotales = (detalles: OrdenDetalle[]) => {
  const subtotal = detalles.reduce((s, d) => s + d.precioUnitarioSnapshot * d.cantidad, 0)
  const impuestos = +(subtotal * TASA_IVA).toFixed(2)
  return { subtotal, impuestos, total: +(subtotal + impuestos).toFixed(2) }
}

// ---------- DTO del backend ----------
interface CitaDTO { idCita: number; estado: string; fechaHoraInicio: string; costoEstimado: number; duracionMinutos: number; idMascota: number; idCliente: number; idServicio: number; idVeterinario: number; idConsultorio: number | null }
interface DetalleDTO { idDetalle: number; tipoItem: OrdenDetalle['tipo']; idProducto: number | null; descripcionSnapshot: string; cantidad: number; precioUnitarioSnapshot: number }
interface PagoDTO { idPago: number; metodoPago: Pago['metodo']; monto: number; referenciaPago: string | null; folioRecibo: string; fechaPago: string }
interface OrdenDTO { idOrden: number; estado: Orden['estado']; fechaCreacion: string; idCita: number | null; idCliente: number; idMascota: number | null; idVeterinario: number | null; detalles: DetalleDTO[]; pagos: PagoDTO[] }
interface MascotaDTO { idMascota: number; idCliente: number; nombre: string; especie: string; raza: string | null; pesoActualKg: number | null; fechaNacimiento: string | null; sexo: 'MACHO' | 'HEMBRA'; activo: boolean }
interface ResponsableDTO { idResponsable: number; nombreCompleto: string; telefono: string; parentesco: string | null }
interface ClienteDTO { idCliente: number; idUsuario: number | null; nombre: string; apellidos: string; telefono: string; responsivaUrl: string | null; responsablesExtra: ResponsableDTO[] | null }
interface ServicioDTO { idServicio: number; nombreCategoria: string; nombre: string; duracionMinutos: number; precioBase: number; tarifas: { idServicio: number; especie: string; pesoMinKg: number; pesoMaxKg: number; precioCalculado: number }[] }
interface VetDTO { idPersonal: number; nombreCompleto: string; especialidadEspecies: string | null; cedulaProfesional: string | null }
interface ConsultorioDTO { idConsultorio: number; nombre: string; nombreTipo: string; activo: boolean }
interface ProductoDTO { idProducto: number; sku: string; nombre: string; tipo: string; precioUnitario: number; stockActual: number }
interface NotifDTO { idNotificacion: number; tipo: string; mensaje: string; fechaEnvio: string }
interface PersonalDTO { idPersonal: number; nombre: string; apellidos: string; telefono: string; correo: string }

const edadTexto = (f: string | null) => {
  if (!f) return '—'
  const nac = new Date(`${f}T12:00:00`); const hoy = new Date()
  let m = (hoy.getFullYear() - nac.getFullYear()) * 12 + hoy.getMonth() - nac.getMonth()
  if (hoy.getDate() < nac.getDate()) m -= 1
  return m < 12 ? `${Math.max(m, 0)} meses` : `${Math.floor(m / 12)} años`
}

const aCita = (c: CitaDTO): Cita => ({
  id: c.idCita, fecha: c.fechaHoraInicio.slice(0, 10), hora: c.fechaHoraInicio.slice(11, 16), duracionMin: c.duracionMinutos,
  idCliente: c.idCliente, idMascota: c.idMascota, idServicio: c.idServicio, idVeterinario: c.idVeterinario, idConsultorio: c.idConsultorio,
  estado: (c.estado === 'COMPLETADA' ? 'FINALIZADA' : c.estado === 'NO_SHOW' ? 'CANCELADA' : c.estado) as EstadoCita, costoEstimado: Number(c.costoEstimado), origen: 'MOSTRADOR',
})
const aOrden = (o: OrdenDTO): Orden => {
  const pagos = o.pagos ?? []
  return {
    id: o.idOrden, idCita: o.idCita, idCliente: o.idCliente, idMascota: o.idMascota, idVeterinario: o.idVeterinario, estado: o.estado,
    fecha: pagos.length ? pagos[pagos.length - 1].fechaPago : o.fechaCreacion,
    detalles: o.detalles.map((d) => ({ id: d.idDetalle, tipo: d.tipoItem, descripcionSnapshot: d.descripcionSnapshot, precioUnitarioSnapshot: Number(d.precioUnitarioSnapshot), cantidad: d.cantidad, idProducto: d.idProducto ?? undefined })),
    pagos: pagos.map((p) => ({ id: p.idPago, metodo: p.metodoPago, monto: Number(p.monto), referencia: p.referenciaPago ?? '' })),
    folioRecibo: pagos.length && o.estado === 'PAGADA' ? pagos[pagos.length - 1].folioRecibo : undefined,
  }
}
const aMascota = (m: MascotaDTO): Mascota => ({ id: m.idMascota, idCliente: m.idCliente, nombre: m.nombre, especie: m.especie as Mascota['especie'], raza: m.raza ?? 'Sin especificar', pesoKg: Number(m.pesoActualKg ?? 0), edad: edadTexto(m.fechaNacimiento), sexo: m.sexo })
const aCliente = (c: ClienteDTO): Cliente => ({
  id: c.idCliente, nombre: `${c.nombre} ${c.apellidos}`.trim(), telefono: c.telefono, email: '', idUsuario: c.idUsuario, responsivaUrl: c.responsivaUrl ?? undefined,
  responsables: (c.responsablesExtra ?? []).map((r) => ({ id: r.idResponsable, nombre: r.nombreCompleto, parentesco: r.parentesco ?? '', telefono: r.telefono })),
})
const partirNombre = (nombre: string) => { const [n, ...r] = nombre.trim().split(/\s+/); return { nombre: n, apellidos: r.join(' ') || '-' } }

interface Store {
  cargando: boolean
  error: string
  usuario: Personal
  citas: Cita[]
  clientes: Cliente[]
  mascotas: Mascota[]
  ordenes: Orden[]
  productos: Producto[]
  notificaciones: Notificacion[]
  veterinarios: Personal[]
  consultorios: Consultorio[]
  servicios: Servicio[]
  tarifas: TarifaServicio[]
  precioPara: (idServicio: number, especie: string, pesoKg: number) => number
  recargar: () => Promise<void>
  /** Transiciones de recepción: llegada, pasar a consultorio o cancelar (con motivo). */
  actualizarCita: (id: number, cambios: Partial<Cita> & { motivo?: string }) => Promise<void>
  guardarCita: (c: Omit<Cita, 'id'> & { id?: number }) => Promise<void>
  guardarCliente: (c: Omit<Cliente, 'id'> & { id?: number }) => Promise<number>
  guardarMascota: (m: Omit<Mascota, 'id'> & { id?: number }) => Promise<number>
  /** Liquida una orden (existente o nueva venta directa). Devuelve la orden pagada. */
  liquidarOrden: (orden: Orden, detalles: OrdenDetalle[], pagos: Pago[]) => Promise<Orden>
  cancelarOrden: (id: number) => Promise<void>
  marcarLeida: (id: number) => void
  marcarTodasLeidas: () => void
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider ausente')
  return s
}

const usuarioVacio: Personal = { id: 0, nombre: '', rol: 'CAJERO', telefono: '', email: '', numEmpleado: '', fechaIngreso: '' }

export function StoreProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState({ cargando: true, error: '' })
  const [usuario, setUsuario] = useState<Personal>(usuarioVacio)
  const [citas, setCitas] = useState<Cita[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [mascotas, setMascotas] = useState<Mascota[]>([])
  const [ordenes, setOrdenes] = useState<Orden[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([])
  const [veterinarios, setVeterinarios] = useState<Personal[]>([])
  const [consultorios, setConsultorios] = useState<Consultorio[]>([])
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [tarifas, setTarifas] = useState<TarifaServicio[]>([])

  const recargar = useCallback(async () => {
    try {
      const hoy = new Date()
      const desde = new Date(hoy); desde.setDate(hoy.getDate() - 7)
      const hasta = new Date(hoy); hasta.setDate(hoy.getDate() + 45)
      const iso = (d: Date) => d.toISOString().slice(0, 10)
      const [perfil, cs, ords, cls, ms, ps, svs, vets, cons, avisos] = await Promise.all([
        api<PersonalDTO>('/api/personal/mi-perfil'),
        api<CitaDTO[]>('/api/recepcion/citas', { query: { desde: iso(desde), hasta: iso(hasta) } }),
        api<OrdenDTO[]>('/api/caja/ordenes'),
        api<ClienteDTO[]>('/api/clientes'),
        api<MascotaDTO[]>('/api/mascotas'),
        api<ProductoDTO[]>('/api/inventario/productos', { query: { tipo: 'TIENDA' } }),
        api<ServicioDTO[]>('/api/servicios'),
        api<VetDTO[]>('/api/personal/veterinarios'),
        api<ConsultorioDTO[]>('/api/consultorios'),
        api<NotifDTO[]>('/api/notificaciones/mis-notificaciones'),
      ])
      setUsuario({ id: perfil.idPersonal, nombre: `${perfil.nombre} ${perfil.apellidos}`, rol: 'CAJERO', telefono: perfil.telefono, email: perfil.correo, numEmpleado: `EMP-${String(perfil.idPersonal).padStart(4, '0')}`, fechaIngreso: '' })
      setCitas(cs.map(aCita))
      setOrdenes(ords.map(aOrden))
      setClientes(cls.map(aCliente))
      setMascotas(ms.map(aMascota))
      setProductos(ps.filter((p) => p.tipo === 'TIENDA').map((p) => ({ id: p.idProducto, sku: p.sku, nombre: p.nombre, precioUnitario: Number(p.precioUnitario), stock: p.stockActual })))
      setServicios(svs.map((s) => ({ id: s.idServicio, nombre: s.nombre, categoria: s.nombreCategoria, duracionMin: s.duracionMinutos, precioBase: Number(s.precioBase) })))
      setTarifas(svs.flatMap((s) => (s.tarifas ?? []).map((t) => ({ idServicio: s.idServicio, especie: t.especie as TarifaServicio['especie'], pesoMin: Number(t.pesoMinKg), pesoMax: Number(t.pesoMaxKg), precio: Number(t.precioCalculado) }))))
      setVeterinarios(vets.map((v) => ({ id: v.idPersonal, nombre: v.nombreCompleto, rol: 'VETERINARIO' as const, especialidad: v.especialidadEspecies ?? 'Medicina general', telefono: '', email: '', numEmpleado: '', fechaIngreso: '' })))
      setConsultorios(cons.filter((c) => c.activo).map((c) => ({ id: c.idConsultorio, nombre: c.nombre, tipo: c.nombreTipo })))
      setNotificaciones(avisos.map((n) => ({ id: n.idNotificacion, tipo: n.tipo === 'RECIBO_PAGO' ? 'ORDEN_COBRO' as const : 'CITA_EN_LINEA' as const, mensaje: n.mensaje, fecha: n.fechaEnvio, leida: false })))
      setEstado({ cargando: false, error: '' })
    } catch (e) {
      setEstado({ cargando: false, error: textoError(e) })
    }
  }, [])

  useEffect(() => { void recargar() }, [recargar])

  const precioPara = useCallback((idServicio: number, especie: string, pesoKg: number) => {
    const base = servicios.find((s) => s.id === idServicio)?.precioBase ?? 0
    const t = tarifas.find((x) => x.idServicio === idServicio && x.especie.toLowerCase() === especie.toLowerCase() && pesoKg >= x.pesoMin && pesoKg <= x.pesoMax)
    return t ? t.precio : base
  }, [servicios, tarifas])

  const actualizarCita: Store['actualizarCita'] = useCallback(async (id, cambios) => {
    if (cambios.estado === 'EN_SALA_ESPERA') await api(`/api/recepcion/citas/${id}/llegada`, { method: 'PATCH' })
    else if (cambios.estado === 'EN_ATENCION') await api(`/api/recepcion/citas/${id}/atencion`, { method: 'PATCH', body: cambios.idConsultorio ? { idConsultorio: cambios.idConsultorio } : undefined })
    else if (cambios.estado === 'CANCELADA') await api(`/api/recepcion/citas/${id}/cancelar`, { method: 'PATCH', body: { motivo: cambios.motivo?.trim() || 'Cancelada en recepción' } })
    await recargar()
  }, [recargar])

  const guardarCita: Store['guardarCita'] = useCallback(async (c) => {
    const fechaHoraInicio = `${c.fecha}T${c.hora}:00`
    if (c.id) {
      await api(`/api/citas/${c.id}/reagendar`, { method: 'PUT', body: { fechaHoraInicio, idVeterinario: c.idVeterinario } })
    } else {
      await api('/api/citas', { method: 'POST', body: { idMascota: c.idMascota, idServicio: c.idServicio, idVeterinario: c.idVeterinario, fechaHoraInicio } })
    }
    await recargar()
  }, [recargar])

  const guardarCliente: Store['guardarCliente'] = useCallback(async (c) => {
    const n = partirNombre(c.nombre)
    const cuerpo = { idUsuario: c.idUsuario, nombre: n.nombre, apellidos: n.apellidos, telefono: c.telefono, direccion: null, responsivaUrl: c.responsivaUrl ?? null }
    const res = c.id
      ? await api<ClienteDTO>(`/api/clientes/${c.id}`, { method: 'PUT', body: cuerpo })
      : await api<ClienteDTO>('/api/clientes', { method: 'POST', body: cuerpo })
    // Sincroniza responsables extra: altas y bajas respecto a lo que ya existe en el servidor
    const previos = c.id ? (clientes.find((x) => x.id === c.id)?.responsables ?? []) : []
    for (const r of previos.filter((p) => !c.responsables.some((x) => x.id === p.id))) await api(`/api/clientes/${res.idCliente}/responsables/${r.id}`, { method: 'DELETE' })
    for (const r of c.responsables) {
      const body = { nombreCompleto: r.nombre, telefono: r.telefono, parentesco: r.parentesco || null }
      if (previos.some((p) => p.id === r.id)) await api(`/api/clientes/${res.idCliente}/responsables/${r.id}`, { method: 'PUT', body })
      else if (r.nombre.trim() && r.telefono.trim()) await api(`/api/clientes/${res.idCliente}/responsables`, { method: 'POST', body })
    }
    await recargar()
    return res.idCliente
  }, [clientes, recargar])

  const guardarMascota: Store['guardarMascota'] = useCallback(async (m) => {
    const cuerpo = { idCliente: m.idCliente, nombre: m.nombre, especie: m.especie, raza: m.raza && m.raza !== 'Sin especificar' ? m.raza : null, sexo: m.sexo ?? 'MACHO', esterilizado: false, pesoActualKg: m.pesoKg > 0 ? m.pesoKg : null }
    let res: MascotaDTO
    if (m.id) {
      const actual = await api<MascotaDTO & { esterilizado: boolean; fechaNacimiento: string | null; fotoUrl: string | null }>(`/api/mascotas/${m.id}`)
      res = await api<MascotaDTO>(`/api/mascotas/${m.id}`, { method: 'PUT', body: { ...cuerpo, esterilizado: actual.esterilizado, fechaNacimiento: actual.fechaNacimiento, fotoUrl: actual.fotoUrl, sexo: actual.sexo } })
    } else {
      res = await api<MascotaDTO>('/api/mascotas', { method: 'POST', body: cuerpo })
    }
    await recargar()
    return res.idMascota
  }, [recargar])

  const liquidarOrden: Store['liquidarOrden'] = useCallback(async (orden, detalles, pagos) => {
    let idOrden = orden.id
    if (!idOrden) {
      // Venta directa: se crea la orden con los productos de tienda
      const items = detalles.filter((d) => d.tipo === 'PRODUCTO_TIENDA' && d.idProducto).map((d) => ({ idProducto: d.idProducto, cantidad: d.cantidad }))
      const creada = await api<OrdenDTO>('/api/caja/ordenes', { method: 'POST', body: { idCliente: orden.idCliente, items } })
      idOrden = creada.idOrden
    } else {
      // Orden de consulta: solo cambian las partidas de tienda (las clínicas están bloqueadas)
      const servidor = orden.detalles.filter((d) => d.tipo === 'PRODUCTO_TIENDA')
      for (const d of servidor) {
        const local = detalles.find((x) => x.id === d.id)
        if (!local || local.cantidad !== d.cantidad) await api(`/api/caja/ordenes/${idOrden}/detalles/${d.id}`, { method: 'DELETE' })
      }
      for (const d of detalles.filter((x) => x.tipo === 'PRODUCTO_TIENDA')) {
        const previo = servidor.find((s) => s.id === d.id)
        if (!previo || previo.cantidad !== d.cantidad) await api(`/api/caja/ordenes/${idOrden}/detalles`, { method: 'POST', body: { tipoItem: 'PRODUCTO_TIENDA', idProducto: d.idProducto, cantidad: d.cantidad } })
      }
    }
    const res = await api<OrdenDTO>(`/api/caja/ordenes/${idOrden}/cobrar`, {
      method: 'POST', body: { pagos: pagos.map((p) => ({ metodoPago: p.metodo, monto: p.monto, referenciaPago: p.referencia || null })) },
    })
    await recargar()
    return aOrden(res)
  }, [recargar])

  const cancelarOrden: Store['cancelarOrden'] = useCallback(async (id) => {
    await api(`/api/caja/ordenes/${id}/cancelar`, { method: 'PATCH' })
    await recargar()
  }, [recargar])

  const marcarLeida = useCallback((id: number) => setNotificaciones((ns) => ns.map((n) => (n.id === id ? { ...n, leida: true } : n))), [])
  const marcarTodasLeidas = useCallback(() => setNotificaciones((ns) => ns.map((n) => ({ ...n, leida: true }))), [])

  const value = useMemo<Store>(() => ({
    ...estado, usuario, citas, clientes, mascotas, ordenes, productos, notificaciones, veterinarios, consultorios, servicios, tarifas, precioPara, recargar,
    actualizarCita, guardarCita, guardarCliente, guardarMascota, liquidarOrden, cancelarOrden, marcarLeida, marcarTodasLeidas,
  }), [estado, usuario, citas, clientes, mascotas, ordenes, productos, notificaciones, veterinarios, consultorios, servicios, tarifas, precioPara, recargar, actualizarCita, guardarCita, guardarCliente, guardarMascota, liquidarOrden, cancelarOrden, marcarLeida, marcarTodasLeidas])

  if (estado.cargando) return <p className="p-6 text-sm text-slate-500">Cargando…</p>
  if (estado.error) return <p className="p-6 text-sm text-red-600" role="alert">{estado.error}</p>
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
