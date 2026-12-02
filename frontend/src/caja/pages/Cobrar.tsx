import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Lock, Minus, Plus, Search, Trash2 } from 'lucide-react'
import { calcTotales, useStore } from '../store'
import { useLookups } from '../components/lookups'
import TicketModal from '../components/TicketModal'
import type { MetodoPago, Orden, OrdenDetalle, Pago } from '../types'
import { TASA_IVA } from '../types'
import { Button, Card, Empty, PageHeader, inputCls, money , etiqueta } from '../../shared/ui'
import { textoError } from '../../shared/api'

const metodos: MetodoPago[] = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA']
interface LineaPago { uid: number; metodo: MetodoPago; monto: string; referencia: string }

export default function Cobrar() {
  const { idOrden } = useParams()
  const navigate = useNavigate()
  const { ordenes, productos, clientes, liquidarOrden } = useStore()
  const [errorCobro, setErrorCobro] = useState('')
  const [cobrando, setCobrando] = useState(false)
  const L = useLookups()

  const ordenBase = useMemo<Orden | undefined>(() => (idOrden ? ordenes.find((o) => o.id === Number(idOrden)) : undefined), [idOrden, ordenes])
  const directa = !idOrden
  const [detalles, setDetalles] = useState<OrdenDetalle[]>(ordenBase?.detalles ?? [])
  const [idCliente, setIdCliente] = useState<number | ''>(ordenBase?.idCliente ?? '')
  const [busq, setBusq] = useState('')
  const [pagos, setPagos] = useState<LineaPago[]>([{ uid: 1, metodo: 'EFECTIVO', monto: '', referencia: '' }])
  const [pagada, setPagada] = useState<{ orden: Orden; cambio: number } | null>(null)

  if (!directa && (!ordenBase || ordenBase.estado !== 'PENDIENTE_COBRO') && !pagada) {
    return <Empty>La orden no existe o ya fue liquidada. <button className="text-brand-600 underline" onClick={() => navigate('/caja/ordenes')}>Volver a la bandeja</button></Empty>
  }

  const t = calcTotales(detalles)
  const capturado = pagos.reduce((s, p) => s + (Number(p.monto) || 0), 0)
  const saldo = +(t.total - capturado).toFixed(2)
  const efectivo = pagos.filter((p) => p.metodo === 'EFECTIVO').reduce((s, p) => s + (Number(p.monto) || 0), 0)
  const exceso = Math.max(0, -saldo)
  const cambio = exceso <= efectivo + 0.005 ? exceso : 0
  const excesoInvalido = exceso > 0.005 && exceso > efectivo + 0.005
  const refFaltante = pagos.some((p) => p.metodo !== 'EFECTIVO' && Number(p.monto) > 0 && !p.referencia.trim())
  const puedeCerrar = detalles.length > 0 && saldo <= 0.005 && !excesoInvalido && !refFaltante && (!directa || idCliente !== '') && capturado > 0

  const resultados = productos.filter((p) => (p.nombre + p.sku).toLowerCase().includes(busq.toLowerCase()))
  const enCarrito = (idProducto: number) => detalles.find((d) => d.idProducto === idProducto)?.cantidad ?? 0

  function agregar(idP: number) {
    const p = productos.find((x) => x.id === idP)!
    if (enCarrito(idP) >= p.stock) return
    setDetalles((ds) => {
      const ex = ds.find((d) => d.idProducto === idP)
      if (ex) return ds.map((d) => (d.idProducto === idP ? { ...d, cantidad: d.cantidad + 1 } : d))
      return [...ds, { id: Date.now(), tipo: 'PRODUCTO_TIENDA', descripcionSnapshot: p.nombre, precioUnitarioSnapshot: p.precioUnitario, cantidad: 1, idProducto: idP }]
    })
  }
  function cambiarCant(id: number, delta: number) {
    setDetalles((ds) => ds.flatMap((d) => {
      if (d.id !== id) return [d]
      const p = productos.find((x) => x.id === d.idProducto)
      const nueva = Math.min(d.cantidad + delta, p?.stock ?? d.cantidad)
      return nueva <= 0 ? [] : [{ ...d, cantidad: nueva }]
    }))
  }
  const setPago = (uid: number, c: Partial<LineaPago>) => setPagos((ps) => ps.map((p) => (p.uid === uid ? { ...p, ...c } : p)))

  async function confirmar() {
    // El cambio se descuenta del efectivo para que la suma de pagos = total
    let resto = cambio
    const aplicados: Pago[] = pagos.filter((p) => Number(p.monto) > 0).map((p, i) => {
      let monto = Number(p.monto)
      if (p.metodo === 'EFECTIVO' && resto > 0) { const r = Math.min(resto, monto); monto -= r; resto -= r }
      return { id: i + 1, metodo: p.metodo, monto: +monto.toFixed(2), referencia: p.referencia }
    }).filter((p) => p.monto > 0)
    const base: Orden = ordenBase ?? { id: 0, idCita: null, idCliente: Number(idCliente), idMascota: null, idVeterinario: null, estado: 'PENDIENTE_COBRO', fecha: new Date().toISOString(), detalles: [], pagos: [] }
    setCobrando(true); setErrorCobro('')
    try { setPagada({ orden: await liquidarOrden(base, detalles, aplicados), cambio }) }
    catch (e) { setErrorCobro(textoError(e)) }
    finally { setCobrando(false) }
  }

  return (
    <>
      <PageHeader title={directa ? 'Venta directa de tienda' : `Cobrar orden #${ordenBase?.id}`} subtitle={directa ? 'Sin cita · solo productos de tienda' : `${L.cliente(ordenBase?.idCliente)?.nombre} · ${L.mascota(ordenBase?.idMascota)?.nombre} · ${L.vet(ordenBase?.idVeterinario)?.nombre}`} actions={<Button variant="secondary" onClick={() => navigate(-1)}>← Volver</Button>} />
      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-4 xl:col-span-3">
          {directa && (
            <Card title="Cliente">
              <select className={inputCls} value={idCliente} onChange={(e) => setIdCliente(e.target.value ? Number(e.target.value) : '')}>
                <option value="">Selecciona cliente…</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre} · {c.telefono}</option>)}
              </select>
            </Card>
          )}
          <Card title="Detalle de la cuenta">
            {detalles.length === 0 ? <Empty>Agrega productos de tienda para comenzar.</Empty> : (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs uppercase text-slate-500"><th className="py-2">Concepto</th><th>Tipo</th><th className="text-center">Cant.</th><th className="text-right">P. unit.</th><th className="text-right">Importe</th><th /></tr></thead>
                <tbody className="divide-y">
                  {detalles.map((d) => {
                    const clinico = d.tipo !== 'PRODUCTO_TIENDA'
                    return (
                      <tr key={d.id}>
                        <td className="py-2">{d.descripcionSnapshot}</td>
                        <td><span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${clinico ? 'bg-slate-100 text-slate-600' : 'bg-brand-100 text-brand-700'}`}>{d.tipo.replace('_', ' ')}</span></td>
                        <td className="text-center">
                          {clinico ? d.cantidad : (
                            <span className="inline-flex items-center gap-1">
                              <button onClick={() => cambiarCant(d.id, -1)} className="rounded border p-0.5 hover:bg-slate-100"><Minus size={16} /></button>{d.cantidad}
                              <button onClick={() => cambiarCant(d.id, 1)} className="rounded border p-0.5 hover:bg-slate-100"><Plus size={16} /></button>
                            </span>
                          )}
                        </td>
                        <td className="text-right">{money(d.precioUnitarioSnapshot)}</td>
                        <td className="text-right font-medium">{money(d.precioUnitarioSnapshot * d.cantidad)}</td>
                        <td className="pl-2 text-right">
                          {clinico ? <span title="Partida clínica: no se puede modificar" className="text-slate-300"><Lock size={16} /></span> : (
                            <button onClick={() => setDetalles((ds) => ds.filter((x) => x.id !== d.id))} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
            <dl className="mt-4 space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(t.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Impuestos (IVA {TASA_IVA * 100}%)</dt><dd>{money(t.impuestos)}</dd></div>
              <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{money(t.total)}</dd></div>
            </dl>
          </Card>
          <Card title="Agregar producto de tienda">
            <div className="relative mb-3"><Search size={16} className="absolute left-3 top-2.5 text-slate-400" /><input className={`${inputCls} pl-9`} placeholder="Buscar por nombre o SKU…" value={busq} onChange={(e) => setBusq(e.target.value)} /></div>
            <ul className="max-h-56 divide-y overflow-auto rounded-lg border">
              {resultados.map((p) => {
                const disp = p.stock - enCarrito(p.id)
                return (
                  <li key={p.id} className="flex items-center justify-between px-3 py-2 text-sm">
                    <div><b>{p.nombre}</b><span className="block text-xs text-slate-500">{p.sku} · {money(p.precioUnitario)} · <span className={disp <= 0 ? 'font-medium text-red-600' : p.stock <= 3 ? 'text-amber-600' : ''}>{disp <= 0 ? 'Sin stock disponible' : `Stock: ${disp}`}</span></span></div>
                    <Button variant="secondary" disabled={disp <= 0} onClick={() => agregar(p.id)}><Plus size={16} /> Agregar</Button>
                  </li>
                )
              })}
            </ul>
          </Card>
        </div>

        <Card title="Panel de pago" className="h-fit xl:col-span-2">
          <div className="space-y-3">
            {pagos.map((p, i) => (
              <div key={p.uid} className="rounded-lg border border-slate-200 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <select className={inputCls} value={p.metodo} onChange={(e) => setPago(p.uid, { metodo: e.target.value as MetodoPago })}>{metodos.map((m) => <option key={m} value={m}>{etiqueta(m)}</option>)}</select>
                  {pagos.length > 1 && <button onClick={() => setPagos((ps) => ps.filter((x) => x.uid !== p.uid))} className="text-red-500"><Trash2 size={16} /></button>}
                </div>
                <div className="flex gap-2">
                  <input type="number" min="0" step="0.01" placeholder="Monto" className={inputCls} value={p.monto} onChange={(e) => setPago(p.uid, { monto: e.target.value })} />
                  <Button variant="secondary" onClick={() => setPago(p.uid, { monto: String(Math.max(0, +(t.total - (capturado - (Number(p.monto) || 0))).toFixed(2))) })} title={`Línea ${i + 1}`}>Saldo</Button>
                </div>
                {p.metodo !== 'EFECTIVO' && <input className={`${inputCls} mt-2`} placeholder={p.metodo === 'TARJETA' ? 'Autorización / referencia' : 'Clave de rastreo / referencia'} value={p.referencia} onChange={(e) => setPago(p.uid, { referencia: e.target.value })} />}
              </div>
            ))}
            <Button variant="secondary" className="w-full" onClick={() => setPagos((ps) => [...ps, { uid: Date.now(), metodo: 'TARJETA', monto: '', referencia: '' }])}><Plus size={16} /> Agregar pago (pago mixto)</Button>
          </div>

          <dl className="mt-4 space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between"><dt>Total a cobrar</dt><dd className="font-semibold">{money(t.total)}</dd></div>
            <div className="flex justify-between"><dt>Pagos capturados</dt><dd>{money(capturado)}</dd></div>
            {saldo > 0.005 && <div className="flex justify-between font-semibold text-amber-600"><dt>Saldo pendiente</dt><dd>{money(saldo)}</dd></div>}
            {cambio > 0 && <div className="flex justify-between font-semibold text-emerald-600"><dt>Cambio</dt><dd>{money(cambio)}</dd></div>}
          </dl>
          {excesoInvalido && <p className="mt-2 text-xs text-red-600">El excedente solo puede devolverse como cambio de pagos en efectivo.</p>}
          {refFaltante && <p className="mt-2 text-xs text-red-600">Captura la referencia de los pagos con tarjeta o transferencia.</p>}
          {directa && idCliente === '' && <p className="mt-2 text-xs text-amber-600">Selecciona un cliente para asociar la venta.</p>}
          {errorCobro && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{errorCobro}</p>}
          <Button className="mt-4 w-full !py-3" disabled={!puedeCerrar || cobrando} onClick={confirmar}>Cobrar y emitir recibo</Button>
        </Card>
      </div>
      {pagada && <TicketModal orden={pagada.orden} cambio={pagada.cambio} titulo="Cobro exitoso · Ticket / Recibo" onClose={() => navigate('/caja/ordenes')} />}
    </>
  )
}
