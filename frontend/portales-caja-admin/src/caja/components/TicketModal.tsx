import { useState } from 'react'
import { Download, Mail, Printer } from 'lucide-react'
import type { Orden } from '../types'
import { TASA_IVA } from '../types'
import { calcTotales } from '../store'
import { useLookups } from './lookups'
import { Button, Modal, fechaHora, money } from '../../shared/ui'

export default function TicketModal({ orden, cambio = 0, onClose, titulo }: { orden: Orden; cambio?: number; onClose: () => void; titulo?: string }) {
  const L = useLookups()
  const [enviado, setEnviado] = useState(false)
  const t = calcTotales(orden.detalles)
  const cliente = L.cliente(orden.idCliente)
  const mascota = L.mascota(orden.idMascota)
  const pagado = orden.pagos.reduce((s, p) => s + p.monto, 0)

  return (
    <Modal title={titulo ?? (orden.folioRecibo ? 'Ticket / Recibo' : `Detalle de orden #${orden.id}`)} onClose={onClose}>
      <div className="print-area mx-auto max-w-sm rounded-lg border border-dashed border-slate-300 bg-white p-5 font-mono text-xs leading-relaxed">
        <div className="text-center">
          <p className="text-base font-bold">VetClínica</p>
          <p>Av. Universidad 123, Oaxaca, Oax.</p>
          <p>Tel. 951 000 0000 · RFC VET010101XX0</p>
        </div>
        <hr className="my-3 border-dashed" />
        <p><b>Folio:</b> {orden.folioRecibo ?? 'Sin emitir'}</p>
        <p><b>Orden:</b> #{orden.id} · <b>Estado:</b> {orden.estado.replaceAll('_', ' ')}</p>
        <p><b>Fecha:</b> {fechaHora(orden.fecha)}</p>
        <p><b>Cliente:</b> {cliente?.nombre ?? 'Público en general'}</p>
        {mascota && <p><b>Paciente:</b> {mascota.nombre}</p>}
        <hr className="my-3 border-dashed" />
        {orden.detalles.map((d) => (
          <div key={d.id} className="mb-1 flex justify-between gap-2">
            <span>{d.cantidad} × {d.descripcionSnapshot}</span>
            <span className="whitespace-nowrap">{money(d.cantidad * d.precioUnitarioSnapshot)}</span>
          </div>
        ))}
        <hr className="my-3 border-dashed" />
        <div className="flex justify-between"><span>Subtotal</span><span>{money(t.subtotal)}</span></div>
        <div className="flex justify-between"><span>IVA ({TASA_IVA * 100}%)</span><span>{money(t.impuestos)}</span></div>
        <div className="flex justify-between text-sm font-bold"><span>TOTAL</span><span>{money(t.total)}</span></div>
        {orden.pagos.length > 0 && (
          <>
            <hr className="my-3 border-dashed" />
            {orden.pagos.map((p) => (
              <div key={p.id} className="flex justify-between"><span>{p.metodo}{p.referencia && ` (${p.referencia})`}</span><span>{money(p.monto)}</span></div>
            ))}
            <div className="flex justify-between"><span>Total pagado</span><span>{money(pagado)}</span></div>
            {cambio > 0 && <div className="flex justify-between"><span>Cambio</span><span>{money(cambio)}</span></div>}
          </>
        )}
        <p className="mt-4 text-center">¡Gracias por cuidar a tu mascota con nosotros!</p>
      </div>

      {orden.folioRecibo && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button onClick={() => window.print()}><Printer size={15} /> Imprimir ticket</Button>
          <Button variant="secondary" onClick={() => window.print()}><Download size={15} /> Descargar PDF</Button>
          <Button variant="secondary" disabled={!cliente?.email || enviado} onClick={() => setEnviado(true)}><Mail size={15} /> {enviado ? `Enviado a ${cliente?.email}` : 'Reenviar por correo'}</Button>
        </div>
      )}
      {orden.folioRecibo && <p className="mt-2 text-center text-xs text-slate-400">En “Imprimir” elige “Guardar como PDF” para descargar el comprobante.</p>}
    </Modal>
  )
}
