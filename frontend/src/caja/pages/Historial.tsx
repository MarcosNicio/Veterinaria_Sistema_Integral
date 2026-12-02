import { useState } from 'react'
import { Eye, Printer } from 'lucide-react'
import { calcTotales, useStore } from '../store'
import { useLookups } from '../components/lookups'
import TicketModal from '../components/TicketModal'
import type { Orden } from '../types'
import { Badge, Button, Card, Empty, Modal, PageHeader, Table, fechaHora, inputCls, money } from '../../shared/ui'

export default function Historial() {
  const { ordenes, cancelarOrden } = useStore()
  const L = useLookups()
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [cliente, setCliente] = useState('')
  const [metodo, setMetodo] = useState('')
  const [folio, setFolio] = useState('')
  const [estado, setEstado] = useState('')
  const [ver, setVer] = useState<Orden | null>(null)
  const [cancelar, setCancelar] = useState<Orden | null>(null)

  const lista = ordenes
    .filter((o) => (!desde || o.fecha.slice(0, 10) >= desde) && (!hasta || o.fecha.slice(0, 10) <= hasta))
    .filter((o) => !cliente || (L.cliente(o.idCliente)?.nombre ?? '').toLowerCase().includes(cliente.toLowerCase()))
    .filter((o) => !metodo || o.pagos.some((p) => p.metodo === metodo))
    .filter((o) => !folio || (o.folioRecibo ?? '').toLowerCase().includes(folio.toLowerCase()))
    .filter((o) => !estado || o.estado === estado)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))

  return (
    <>
      <PageHeader title="Historial de pagos" subtitle="Órdenes liquidadas, canceladas y pendientes · los precios mostrados son los congelados al momento del cobro" />
      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <input type="date" className={inputCls} value={desde} onChange={(e) => setDesde(e.target.value)} aria-label="Desde" />
          <input type="date" className={inputCls} value={hasta} onChange={(e) => setHasta(e.target.value)} aria-label="Hasta" />
          <input className={inputCls} placeholder="Cliente" value={cliente} onChange={(e) => setCliente(e.target.value)} />
          <select className={inputCls} value={metodo} onChange={(e) => setMetodo(e.target.value)}><option value="">Método de pago</option><option>EFECTIVO</option><option>TARJETA</option><option>TRANSFERENCIA</option></select>
          <input className={inputCls} placeholder="Folio de recibo" value={folio} onChange={(e) => setFolio(e.target.value)} />
          <select className={inputCls} value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Todos los estados</option><option>PAGADA</option><option value="PENDIENTE_COBRO">PENDIENTE COBRO</option><option>CANCELADA</option></select>
        </div>
      </Card>
      <Card>
        {lista.length === 0 ? <Empty>Sin resultados para los filtros aplicados.</Empty> : (
          <Table head={['Folio', 'Fecha', 'Cliente', 'Origen', 'Método(s)', 'Total', 'Estado', '']}>
            {lista.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-3 py-3 font-mono text-xs">{o.folioRecibo ?? `#${o.id}`}</td>
                <td className="px-3 py-3 text-slate-500">{fechaHora(o.fecha)}</td>
                <td className="px-3 py-3">{L.cliente(o.idCliente)?.nombre ?? '—'}</td>
                <td className="px-3 py-3 text-slate-500">{o.idCita === null && o.idMascota === null ? 'Venta de tienda' : 'Consulta'}</td>
                <td className="px-3 py-3 text-xs">{[...new Set(o.pagos.map((p) => p.metodo))].join(' + ') || '—'}</td>
                <td className="px-3 py-3 font-semibold">{money(calcTotales(o.detalles).total)}</td>
                <td className="px-3 py-3"><Badge estado={o.estado} /></td>
                <td className="flex gap-1 px-3 py-3">
                  <Button variant="secondary" className="!px-2 !py-1" onClick={() => setVer(o)}><Eye size={16} /> Detalle</Button>
                  {o.estado === 'PAGADA' && <Button variant="secondary" className="!px-2 !py-1" onClick={() => setVer(o)}><Printer size={16} /> Recibo</Button>}
                  {o.estado === 'PENDIENTE_COBRO' && <Button variant="danger" className="!px-2 !py-1" onClick={() => setCancelar(o)}>Cancelar</Button>}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {ver && <TicketModal orden={ver} onClose={() => setVer(null)} />}
      {cancelar && (
        <Modal title="Cancelar orden pendiente" onClose={() => setCancelar(null)}>
          <p className="text-sm">¿Cancelar la orden #{cancelar.id} por {money(calcTotales(cancelar.detalles).total)}? Solo se pueden cancelar órdenes que aún no han sido cobradas.</p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCancelar(null)}>Volver</Button>
            <Button className="!bg-red-600 hover:!bg-red-700" onClick={async () => { await cancelarOrden(cancelar.id).catch(() => {}); setCancelar(null) }}>Cancelar orden</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
