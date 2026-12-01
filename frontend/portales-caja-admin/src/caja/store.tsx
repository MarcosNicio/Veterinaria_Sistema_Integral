import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Cita, Cliente, Mascota, Notificacion, Orden, OrdenDetalle, Pago, Producto } from './types'
import { TASA_IVA } from './types'
import {
  citasIniciales, clientesIniciales, mascotasIniciales, notificacionesIniciales, ordenesIniciales, productosIniciales,
} from './data/mock'

export const calcTotales = (detalles: OrdenDetalle[]) => {
  const subtotal = detalles.reduce((s, d) => s + d.precioUnitarioSnapshot * d.cantidad, 0)
  const impuestos = +(subtotal * TASA_IVA).toFixed(2)
  return { subtotal, impuestos, total: +(subtotal + impuestos).toFixed(2) }
}

interface Store {
  citas: Cita[]
  clientes: Cliente[]
  mascotas: Mascota[]
  ordenes: Orden[]
  productos: Producto[]
  notificaciones: Notificacion[]
  actualizarCita: (id: number, cambios: Partial<Cita>) => void
  guardarCita: (c: Omit<Cita, 'id'> & { id?: number }) => void
  guardarCliente: (c: Omit<Cliente, 'id'> & { id?: number }) => number
  guardarMascota: (m: Omit<Mascota, 'id'> & { id?: number }) => number
  /** Liquida una orden (existente o nueva venta directa). Devuelve la orden pagada. */
  liquidarOrden: (orden: Orden, detalles: OrdenDetalle[], pagos: Pago[]) => Orden
  cancelarOrden: (id: number) => void
  marcarLeida: (id: number) => void
  marcarTodasLeidas: () => void
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider ausente')
  return s
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [citas, setCitas] = useState(citasIniciales)
  const [clientes, setClientes] = useState(clientesIniciales)
  const [mascotas, setMascotas] = useState(mascotasIniciales)
  const [ordenes, setOrdenes] = useState(ordenesIniciales)
  const [productos, setProductos] = useState(productosIniciales)
  const [notificaciones, setNotificaciones] = useState(notificacionesIniciales)

  const actualizarCita = useCallback((id: number, cambios: Partial<Cita>) => {
    setCitas((cs) => cs.map((c) => (c.id === id ? { ...c, ...cambios } : c)))
  }, [])

  const guardarCita: Store['guardarCita'] = useCallback((c) => {
    setCitas((cs) => (c.id ? cs.map((x) => (x.id === c.id ? ({ ...x, ...c } as Cita) : x)) : [...cs, { ...c, id: Math.max(0, ...cs.map((x) => x.id)) + 1 } as Cita]))
  }, [])

  const guardarCliente: Store['guardarCliente'] = useCallback((c) => {
    let id = c.id ?? 0
    setClientes((cs) => {
      if (c.id) return cs.map((x) => (x.id === c.id ? ({ ...x, ...c } as Cliente) : x))
      id = Math.max(0, ...cs.map((x) => x.id)) + 1
      return [...cs, { ...c, id } as Cliente]
    })
    // id calculado de forma síncrona para encadenar mascotas
    return c.id ?? Math.max(0, ...clientes.map((x) => x.id)) + 1
  }, [clientes])

  const guardarMascota: Store['guardarMascota'] = useCallback((m) => {
    setMascotas((ms) => (m.id ? ms.map((x) => (x.id === m.id ? ({ ...x, ...m } as Mascota) : x)) : [...ms, { ...m, id: Math.max(0, ...ms.map((x) => x.id)) + 1 } as Mascota]))
    return m.id ?? Math.max(0, ...mascotas.map((x) => x.id)) + 1
  }, [mascotas])

  const liquidarOrden: Store['liquidarOrden'] = useCallback((orden, detalles, pagos) => {
    const folio = `REC-${new Date().getFullYear()}-${String(Math.max(0, ...ordenes.map((o) => (o.folioRecibo ? parseInt(o.folioRecibo.split('-')[2], 10) : 0))) + 1).padStart(6, '0')}`
    const pagada: Orden = { ...orden, id: orden.id || Math.max(0, ...ordenes.map((o) => o.id)) + 1, detalles, pagos, estado: 'PAGADA', folioRecibo: folio, fecha: new Date().toISOString() }
    setOrdenes((os) => (os.some((o) => o.id === orden.id && orden.id !== 0) ? os.map((o) => (o.id === orden.id ? pagada : o)) : [pagada, ...os]))
    // SALIDA_VENTA: solo productos de tienda
    setProductos((ps) => ps.map((p) => {
      const vendidos = detalles.filter((d) => d.tipo === 'PRODUCTO_TIENDA' && d.idProducto === p.id).reduce((s, d) => s + d.cantidad, 0)
      return vendidos ? { ...p, stock: p.stock - vendidos } : p
    }))
    return pagada
  }, [ordenes])

  const cancelarOrden = useCallback((id: number) => {
    setOrdenes((os) => os.map((o) => (o.id === id && o.estado === 'PENDIENTE_COBRO' ? { ...o, estado: 'CANCELADA' } : o)))
  }, [])
  const marcarLeida = useCallback((id: number) => setNotificaciones((ns) => ns.map((n) => (n.id === id ? { ...n, leida: true } : n))), [])
  const marcarTodasLeidas = useCallback(() => setNotificaciones((ns) => ns.map((n) => ({ ...n, leida: true }))), [])

  const value = useMemo<Store>(() => ({
    citas, clientes, mascotas, ordenes, productos, notificaciones,
    actualizarCita, guardarCita, guardarCliente, guardarMascota, liquidarOrden, cancelarOrden, marcarLeida, marcarTodasLeidas,
  }), [citas, clientes, mascotas, ordenes, productos, notificaciones, actualizarCita, guardarCita, guardarCliente, guardarMascota, liquidarOrden, cancelarOrden, marcarLeida, marcarTodasLeidas])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
