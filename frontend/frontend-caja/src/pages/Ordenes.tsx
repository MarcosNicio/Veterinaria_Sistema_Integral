import { useNavigate } from 'react-router-dom'
import { ShoppingCart } from 'lucide-react'
import { useStore, calcTotales } from '../store'
import { useLookups } from '../components/lookups'
import { Button, Card, Empty, PageHeader, Table, fechaHora, money } from '../components/ui'

export default function Ordenes() {
  const { ordenes } = useStore()
  const L = useLookups()
  const navigate = useNavigate()
  const pend = ordenes.filter((o) => o.estado === 'PENDIENTE_COBRO').sort((a, b) => a.fecha.localeCompare(b.fecha))
  return (
    <>
      <PageHeader title="Caja y Cobros" subtitle="Órdenes enviadas por los veterinarios al cerrar consulta" actions={<Button onClick={() => navigate('/caja/venta-directa')}><ShoppingCart size={16} /> Nueva venta de tienda</Button>} />
      <Card title={`Pendientes de cobro (${pend.length})`}>
        {pend.length === 0 ? <Empty>No hay órdenes pendientes.</Empty> : (
          <Table head={['Orden', 'Recibida', 'Cliente', 'Mascota', 'Veterinario', 'Total', '']}>
            {pend.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-3 py-3 font-medium">#{o.id}</td>
                <td className="px-3 py-3 text-slate-500">{fechaHora(o.fecha)}</td>
                <td className="px-3 py-3">{L.cliente(o.idCliente)?.nombre}</td>
                <td className="px-3 py-3">{L.mascota(o.idMascota)?.nombre}</td>
                <td className="px-3 py-3">{L.vet(o.idVeterinario)?.nombre}</td>
                <td className="px-3 py-3 font-semibold">{money(calcTotales(o.detalles).total)}</td>
                <td className="px-3 py-3 text-right"><Button onClick={() => navigate(`/caja/cobrar/${o.id}`)}>Cobrar</Button></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}
