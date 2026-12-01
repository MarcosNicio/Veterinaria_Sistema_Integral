import { CalendarPlus, CalendarX, Receipt } from 'lucide-react'
import { useStore } from '../store'
import { Button, Card, Empty, PageHeader, fechaHora } from '../components/ui'

const icons = { ORDEN_COBRO: Receipt, CITA_EN_LINEA: CalendarPlus, CITA_CANCELADA: CalendarX }

export default function Notificaciones() {
  const { notificaciones, marcarLeida, marcarTodasLeidas } = useStore()
  return (
    <>
      <PageHeader title="Centro de notificaciones" subtitle="Avisos IN_APP para recepción y caja" actions={<Button variant="secondary" onClick={marcarTodasLeidas}>Marcar todas como leídas</Button>} />
      <Card>
        {notificaciones.length === 0 ? <Empty>No tienes notificaciones.</Empty> : (
          <ul className="divide-y">
            {notificaciones.map((n) => {
              const Icon = icons[n.tipo]
              return (
                <li key={n.id} className={`flex items-start gap-3 px-2 py-3 ${n.leida ? '' : 'bg-brand-50/50'}`}>
                  <span className="mt-0.5 rounded-lg bg-slate-100 p-2 text-slate-600"><Icon size={16} /></span>
                  <div className="flex-1 text-sm"><p className={n.leida ? 'text-slate-500' : 'font-medium'}>{n.mensaje}</p><p className="text-xs text-slate-400">{fechaHora(n.fecha)}</p></div>
                  {!n.leida && <button onClick={() => marcarLeida(n.id)} className="text-xs text-brand-600 hover:underline">Marcar leída</button>}
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </>
  )
}
