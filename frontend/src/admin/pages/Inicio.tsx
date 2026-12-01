import { Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { useAdmin } from '../store'
import { totalOrden } from '../types'
import { DIAS, diaSemana, hoy } from '../util'
import { Card, Empty, Kpi, PageHeader, Pill, money } from '../../shared/ui'

export default function Inicio() {
  const { usuarios, productos, citas, ordenes, notifs, horariosClinica, horariosPersonal } = useAdmin()
  const fecha = hoy()
  const citasHoy = citas.filter((c) => c.inicio.startsWith(fecha))
  const porEstado = (e: string) => citasHoy.filter((c) => c.estado === e).length
  const ingresos = ordenes.filter((o) => o.estado === 'PAGADA' && o.fecha.startsWith(fecha)).reduce((s, o) => s + totalOrden(o), 0)
  const bajos = productos.filter((p) => p.activo && p.stockActual <= p.stockMinimo)
  const personalActivo = usuarios.filter((u) => u.activo && (u.rol === 'VETERINARIO' || u.rol === 'CAJERO'))
  const dia = diaSemana(fecha)
  const hc = horariosClinica.find((h) => h.dia === dia)
  const enTurno = personalActivo.filter((u) => horariosPersonal.some((h) => h.idUsuario === u.id && h.dia === dia))
  const estados = [['PENDIENTE', 'Pendientes', 'bg-amber-400'], ['EN_SALA_ESPERA', 'En sala de espera', 'bg-sky-400'], ['EN_ATENCION', 'En atención', 'bg-violet-400'], ['FINALIZADA', 'Finalizadas', 'bg-emerald-400'], ['CANCELADA', 'Canceladas', 'bg-slate-300']] as const
  const maxE = Math.max(1, ...estados.map(([e]) => porEstado(e)))

  return (
    <>
      <PageHeader title="Panel de control" subtitle={new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Usuarios activos" value={usuarios.filter((u) => u.activo).length} hint={`${usuarios.length} cuentas en total`} />
        <Kpi label="Personal activo" value={personalActivo.length} hint={`${enTurno.length} en turno hoy`} />
        <Kpi label="Citas de hoy" value={citasHoy.length} hint={`${porEstado('FINALIZADA')} finalizadas`} tone="sky" />
        <Kpi label="Ingresos liquidados hoy" value={money(ingresos)} tone="green" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Alertas de stock mínimo" action={<Link to="/admin/inventario?bajo=1" className="text-xs text-brand-600 hover:underline">Ver inventario</Link>}>
          {bajos.length === 0 ? <Empty>Todo el inventario está por encima del mínimo.</Empty> : (
            <ul className="divide-y">
              {bajos.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="flex items-center gap-2"><AlertTriangle size={15} className={p.stockActual === 0 ? 'text-red-500' : 'text-amber-500'} /><span><b>{p.nombre}</b><span className="block text-xs text-slate-500">{p.sku}</span></span></span>
                  <Pill tone={p.stockActual === 0 ? 'red' : 'amber'}>{p.stockActual} / mín. {p.stockMinimo}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Citas del día por estado" action={<Link to="/admin/citas" className="text-xs text-brand-600 hover:underline">Monitor de citas</Link>}>
          <ul className="space-y-3">
            {estados.map(([e, label, color]) => (
              <li key={e} className="text-sm">
                <div className="mb-1 flex justify-between"><span>{label}</span><b>{porEstado(e)}</b></div>
                <div className="h-2 rounded bg-slate-100"><div className={`h-2 rounded ${color}`} style={{ width: `${(porEstado(e) / maxE) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Estado de la jornada">
          {hc?.laborable ? (
            <p className="text-sm">Hoy es <b>{DIAS[dia]}</b>: la clínica atiende de <b>{hc.apertura}</b> a <b>{hc.cierre}</b>.</p>
          ) : <p className="text-sm text-amber-600">Hoy la clínica no es día laborable.</p>}
          <ul className="mt-3 divide-y text-sm">
            {enTurno.map((u) => {
              const t = horariosPersonal.find((h) => h.idUsuario === u.id && h.dia === dia)!
              return <li key={u.id} className="flex justify-between py-2"><span>{u.nombre} {u.apellidos} <span className="text-xs text-slate-400">({u.rol})</span></span><span className="text-slate-500">{t.inicio}–{t.fin}</span></li>
            })}
            {enTurno.length === 0 && <li className="py-2 text-slate-400">Nadie con turno hoy.</li>}
          </ul>
        </Card>
        <Card title="Envío de notificaciones" action={<Link to="/admin/auditoria?tab=notif" className="text-xs text-brand-600 hover:underline">Ver monitor</Link>}>
          <div className="grid grid-cols-3 gap-3 text-center">
            {([['ENVIADA', 'green'], ['PENDIENTE', 'amber'], ['FALLIDA', 'red']] as const).map(([e, tone]) => (
              <div key={e} className="rounded-lg bg-slate-50 p-3"><p className="text-2xl font-bold">{notifs.filter((n) => n.estado === e).length}</p><Pill tone={tone}>{e}</Pill></div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}
