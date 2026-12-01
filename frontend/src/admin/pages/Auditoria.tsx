import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Eye, RotateCw } from 'lucide-react'
import { useAdmin } from '../store'
import { totalOrden, IVA, type OrdenAdmin } from '../types'
import { fmtFechaHora } from '../util'
import { Badge, Button, Card, Empty, Modal, PageHeader, Pager, Pill, Table, Tabs, inputCls, money , etiqueta } from '../../shared/ui'
import { useToast } from '../../shared/toast'

const tonoNotif = { ENVIADA: 'green', PENDIENTE: 'amber', FALLIDA: 'red' } as const

function Ordenes() {
  const { ordenes } = useAdmin()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [estado, setEstado] = useState('')
  const [metodo, setMetodo] = useState('')
  const [ver, setVer] = useState<OrdenAdmin | null>(null)
  const [page, setPage] = useState(1)
  const lista = ordenes
    .filter((o) => (!estado || o.estado === estado) && (!metodo || o.pagos.some((p) => p.metodo === metodo)) && `${o.folio ?? ''} ${o.cliente} #${o.id}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
  const PS = 8
  const pages = Math.max(1, Math.ceil(lista.length / PS))
  const cobrado = lista.filter((o) => o.estado === 'PAGADA').reduce((s, o) => s + totalOrden(o), 0)

  return (
    <>
      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-3">
          <input className={inputCls} placeholder="Folio, cliente u orden…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
          <select className={inputCls} value={estado} onChange={(e) => { setEstado(e.target.value); setPage(1) }}><option value="">Todos los estados</option><option>PAGADA</option><option value="PENDIENTE_COBRO">PENDIENTE COBRO</option><option>CANCELADA</option></select>
          <select className={inputCls} value={metodo} onChange={(e) => { setMetodo(e.target.value); setPage(1) }}><option value="">Cualquier método</option><option>EFECTIVO</option><option>TARJETA</option><option>TRANSFERENCIA</option></select>
        </div>
        <p className="mt-3 text-xs text-slate-500">{lista.length} orden(es) · cobrado en el filtro: <b>{money(cobrado)}</b></p>
      </Card>
      <Card>
        {lista.length === 0 ? <Empty>Sin órdenes con esos filtros.</Empty> : (
          <Table head={['Orden', 'Folio', 'Fecha', 'Cliente', 'Origen', 'Métodos', 'Total', 'Estado', '']}>
            {lista.slice((page - 1) * PS, page * PS).map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-3 py-2.5 font-mono text-xs">#{o.id}</td>
                <td className="px-3 py-2.5 font-mono text-xs">{o.folio ?? '—'}</td>
                <td className="px-3 py-2.5 text-slate-500">{fmtFechaHora(o.fecha)}</td>
                <td className="px-3 py-2.5">{o.cliente}</td>
                <td className="px-3 py-2.5 text-slate-500">{o.idCita ? `Cita #${o.idCita}` : 'Venta de tienda'}</td>
                <td className="px-3 py-2.5 text-xs">{[...new Set(o.pagos.map((p) => p.metodo))].join(' + ') || '—'}</td>
                <td className="px-3 py-2.5 font-semibold">{money(totalOrden(o))}</td>
                <td className="px-3 py-2.5"><Badge estado={o.estado} /></td>
                <td className="px-3 py-2.5"><Button variant="secondary" className="!px-2 !py-1" onClick={() => setVer(o)}><Eye size={13} /> Detalle</Button></td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} pages={pages} onChange={setPage} />
      </Card>
      {ver && (
        <Modal title={`Orden #${ver.id}${ver.folio ? ` · ${ver.folio}` : ''}`} onClose={() => setVer(null)} wide>
          <div className="mb-3 flex items-center gap-2 text-sm"><Badge estado={ver.estado} /><span className="text-slate-500">{ver.cliente} · {fmtFechaHora(ver.fecha)}</span></div>
          <Table head={['Concepto (snapshot)', 'Tipo', 'Cant.', 'P. unit.', 'Importe']}>
            {ver.detalles.map((d, i) => <tr key={i}><td className="px-3 py-2">{d.desc}</td><td className="px-3 py-2 text-xs text-slate-500">{etiqueta(d.tipo)}</td><td className="px-3 py-2">{d.cant}</td><td className="px-3 py-2">{money(d.precio)}</td><td className="px-3 py-2 font-medium">{money(d.precio * d.cant)}</td></tr>)}
          </Table>
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(ver.detalles.reduce((s, d) => s + d.precio * d.cant, 0))}</dd></div>
            <div className="flex justify-between"><dt>IVA ({IVA * 100}%)</dt><dd>{money(totalOrden(ver) - ver.detalles.reduce((s, d) => s + d.precio * d.cant, 0))}</dd></div>
            <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{money(totalOrden(ver))}</dd></div>
          </dl>
          <h3 className="mb-2 mt-4 text-sm font-semibold">Pagos registrados</h3>
          {ver.pagos.length === 0 ? <p className="text-sm text-slate-400">Sin pagos.</p> : <ul className="divide-y text-sm">{ver.pagos.map((p, i) => <li key={i} className="flex justify-between py-1.5"><span>{p.metodo}{p.ref && <span className="ml-2 font-mono text-xs text-slate-400">{p.ref}</span>}</span><b>{money(p.monto)}</b></li>)}</ul>}
          <p className="mt-4 rounded-lg bg-sky-50 p-3 text-xs text-sky-800">Los conceptos y precios mostrados están congelados al momento del cobro; cambios posteriores en el catálogo no los alteran.</p>
        </Modal>
      )}
    </>
  )
}

function Notificaciones() {
  const { notifs, reintentarNotif } = useAdmin()
  const toast = useToast()
  const [params] = useSearchParams()
  const [estado, setEstado] = useState(params.get('estado') ?? '')
  const [canal, setCanal] = useState('')
  const [tipo, setTipo] = useState('')
  const tipos = [...new Set(notifs.map((n) => n.tipo))]
  const lista = notifs.filter((n) => (!estado || n.estado === estado) && (!canal || n.canal === canal) && (!tipo || n.tipo === tipo)).sort((a, b) => b.fecha.localeCompare(a.fecha))
  return (
    <>
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {(['ENVIADA', 'PENDIENTE', 'FALLIDA'] as const).map((e) => (
          <button key={e} onClick={() => setEstado(estado === e ? '' : e)} className={`rounded-xl border bg-white p-4 text-left shadow-sm ${estado === e ? 'border-brand-500 ring-2 ring-brand-100' : 'border-slate-200'}`}>
            <Pill tone={tonoNotif[e]}>{e}</Pill><p className="mt-1 text-2xl font-bold">{notifs.filter((n) => n.estado === e).length}</p>
          </button>
        ))}
      </div>
      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-3">
          <select className={inputCls} value={canal} onChange={(e) => setCanal(e.target.value)}><option value="">Todos los canales</option>{['EMAIL', 'PUSH', 'WHATSAPP', 'IN_APP'].map((c) => <option key={c} value={c}>{etiqueta(c)}</option>)}</select>
          <select className={inputCls} value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">Todos los tipos</option>{tipos.map((t) => <option key={t} value={t}>{etiqueta(t)}</option>)}</select>
          <select className={inputCls} value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Todos los estados</option><option>PENDIENTE</option><option>ENVIADA</option><option>FALLIDA</option></select>
        </div>
      </Card>
      <Card>
        {lista.length === 0 ? <Empty>Sin notificaciones con esos filtros.</Empty> : (
          <Table head={['Fecha', 'Canal', 'Tipo', 'Destinatario', 'Estado', 'Detalle', '']}>
            {lista.map((n) => (
              <tr key={n.id}>
                <td className="px-3 py-2.5 text-slate-500">{fmtFechaHora(n.fecha)}</td>
                <td className="px-3 py-2.5"><Pill tone="slate">{etiqueta(n.canal)}</Pill></td>
                <td className="px-3 py-2.5 text-xs">{etiqueta(n.tipo)}</td>
                <td className="px-3 py-2.5">{n.destinatario}</td>
                <td className="px-3 py-2.5"><Pill tone={tonoNotif[n.estado]}>{etiqueta(n.estado)}</Pill></td>
                <td className="px-3 py-2.5 text-xs text-red-600">{n.error}</td>
                <td className="px-3 py-2.5 text-right">{n.estado === 'FALLIDA' && <Button variant="secondary" className="!px-2 !py-1" onClick={() => { reintentarNotif(n.id); toast('Reintento en curso…') }}><RotateCw size={13} /> Reintentar</Button>}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}

export default function Auditoria() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'ordenes' | 'notif'>(params.get('tab') === 'notif' ? 'notif' : 'ordenes')
  return (
    <>
      <PageHeader title="Auditoría de Pagos y Notificaciones" subtitle="Consulta transversal de órdenes de cobro y del monitor de envíos" />
      <Tabs tabs={[{ id: 'ordenes', label: 'Órdenes y pagos' }, { id: 'notif', label: 'Monitor de notificaciones' }]} value={tab} onChange={setTab} />
      {tab === 'ordenes' ? <Ordenes /> : <Notificaciones />}
    </>
  )
}
