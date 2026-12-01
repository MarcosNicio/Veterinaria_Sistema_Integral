import { Link, useNavigate } from 'react-router-dom'
import { Banknote, Clock, Stethoscope, Users } from 'lucide-react'
import { useStore, calcTotales } from '../store'
import { useLookups } from '../components/lookups'
import { hoyISO } from '../data/mock'
import { Badge, Button, Card, Empty, PageHeader, money } from '../components/ui'

export default function Inicio() {
  const { citas, ordenes } = useStore()
  const L = useLookups()
  const navigate = useNavigate()
  const hoy = citas.filter((c) => c.fecha === hoyISO())
  const espera = hoy.filter((c) => c.estado === 'EN_SALA_ESPERA')
  const atencion = hoy.filter((c) => c.estado === 'EN_ATENCION')
  const proximas = hoy.filter((c) => c.estado === 'PENDIENTE').sort((a, b) => a.hora.localeCompare(b.hora))
  const pendientes = ordenes.filter((o) => o.estado === 'PENDIENTE_COBRO')
  const pagadasHoy = ordenes.filter((o) => o.estado === 'PAGADA' && o.fecha.slice(0, 10) === new Date().toISOString().slice(0, 10))
  const cobrado = pagadasHoy.reduce((s, o) => s + o.pagos.reduce((a, p) => a + p.monto, 0), 0)
  const porMetodo = (m: string) => pagadasHoy.flatMap((o) => o.pagos).filter((p) => p.metodo === m).reduce((s, p) => s + p.monto, 0)

  const kpis = [
    { label: 'En sala de espera', valor: espera.length, icon: Users, color: 'text-sky-600 bg-sky-50' },
    { label: 'En atención', valor: atencion.length, icon: Stethoscope, color: 'text-violet-600 bg-violet-50' },
    { label: 'Órdenes por cobrar', valor: pendientes.length, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'Cobrado hoy', valor: money(cobrado), icon: Banknote, color: 'text-emerald-600 bg-emerald-50' },
  ]

  return (
    <>
      <PageHeader title="Panel operativo" subtitle={new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className={`rounded-lg p-3 ${k.color}`}><k.icon size={22} /></span>
            <div><p className="text-xs text-slate-500">{k.label}</p><p className="text-2xl font-bold">{k.valor}</p></div>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Órdenes pendientes de cobro" action={<Link to="/caja/ordenes" className="text-xs text-brand-600 hover:underline">Ver bandeja</Link>}>
          {pendientes.length === 0 ? <Empty>No hay órdenes por cobrar 🎉</Empty> : (
            <ul className="divide-y">
              {pendientes.map((o) => (
                <li key={o.id} className="flex items-center justify-between py-3">
                  <div className="text-sm"><b>{L.cliente(o.idCliente)?.nombre}</b><span className="block text-xs text-slate-500">{L.mascota(o.idMascota)?.nombre} · {L.vet(o.idVeterinario)?.nombre}</span></div>
                  <div className="flex items-center gap-3"><b>{money(calcTotales(o.detalles).total)}</b><Button onClick={() => navigate(`/caja/cobrar/${o.id}`)}>Cobrar</Button></div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Próximas citas por llegar" action={<Link to="/caja/recepcion" className="text-xs text-brand-600 hover:underline">Ir a recepción</Link>}>
          {proximas.length === 0 ? <Empty>No hay citas pendientes.</Empty> : (
            <ul className="divide-y">
              {proximas.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-3 text-sm">
                  <div><b>{c.hora}</b> · {L.mascota(c.idMascota)?.nombre} <span className="text-slate-500">({L.cliente(c.idCliente)?.nombre})</span><span className="block text-xs text-slate-500">{L.servicio(c.idServicio)?.nombre} · {L.vet(c.idVeterinario)?.nombre}</span></div>
                  <Badge estado={c.estado} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Resumen de cobros del día" className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-4">
            {[['Órdenes pagadas', String(pagadasHoy.length)], ['Efectivo', money(porMetodo('EFECTIVO'))], ['Tarjeta', money(porMetodo('TARJETA'))], ['Transferencia', money(porMetodo('TRANSFERENCIA'))]].map(([a, b]) => (
              <div key={a} className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">{a}</p><p className="text-lg font-semibold">{b}</p></div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}
