import { useState } from "react";
import { ArrowLeft, Download, ReceiptText } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { api, descargarPdf } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { fechaCorta, moneda, textoError } from "../../api/format.js";
import { PageHeader, Panel, StatusBadge } from "../../components/InterfazUI.jsx";
import "./pagos.css";
import "../mascotas/mascotas.css";

const METODOS = { EFECTIVO: "Efectivo", TARJETA: "Tarjeta", TRANSFERENCIA: "Transferencia" };

export default function DetallePago() {
  const { id } = useParams();
  const { datos: order, cargando, error, recargar } = useApi(() => api(`/api/caja/ordenes/${id}`), [id]);
  const [message, setMessage] = useState("");
  const [modal, setModal] = useState(false);
  const [pagando, setPagando] = useState(false);
  const [errorPago, setErrorPago] = useState("");

  if (cargando) return <p className="demo-notice" role="status">Cargando orden…</p>;
  if (error) return <p className="demo-notice" role="alert">{error.status === 403 || error.status === 404 ? "No se encontró la orden." : error.message}</p>;

  const isPaid = order.estado === "PAGADA";
  const cancelada = order.estado === "CANCELADA";
  const puedePagar = order.estado === "PENDIENTE_COBRO" && Number(order.saldoPendiente) > 0;

  async function pagar(evento) {
    evento.preventDefault();
    const form = new FormData(evento.currentTarget);
    setPagando(true);
    setErrorPago("");
    try {
      await api(`/api/caja/ordenes/${order.idOrden}/pagar-en-linea`, {
        method: "POST",
        body: {
          montoConfirmado: order.saldoPendiente,
          ultimos4Digitos: String(form.get("tarjeta")).replace(/\D/g, "").slice(-4),
          nombreTitular: form.get("titular").trim(),
        },
      });
      setModal(false);
      setMessage("¡Pago realizado! Tu recibo ya está disponible.");
      recargar();
    } catch (e) {
      setErrorPago(textoError(e));
      if (e.status === 409) recargar();
    } finally {
      setPagando(false);
    }
  }

  async function bajarRecibo(pago) {
    try { await descargarPdf(`/api/pagos/${pago.idPago}/pdf`, `recibo-${pago.folioRecibo}.pdf`); }
    catch (e) { setMessage(e.message); }
  }

  return (
    <div className="interface-page">
      <PageHeader eyebrow={<Link to="/cliente/pagos">Mis pagos</Link>} title="Detalle de orden" description={`Folio ${order.codigoOrden} · ${fechaCorta(order.fechaCreacion)}`} action={<StatusBadge status={order.estado} />} />
      <div className="payment-detail-grid">
        <Panel title="Desglose de cargos">
          <div className="responsive-table"><table><thead><tr><th>Concepto</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th></tr></thead><tbody>
            {order.detalles.map((d) => <tr key={d.idDetalle}><td>{d.descripcionSnapshot}</td><td>{d.cantidad}</td><td>{moneda(d.precioUnitarioSnapshot)}</td><td>{moneda(d.subtotal)}</td></tr>)}
          </tbody></table></div>
          <div className="payment-totals"><p><span>Subtotal</span><strong>{moneda(order.subtotal)}</strong></p><p><span>Impuestos</span><strong>{moneda(order.impuestos)}</strong></p><p className="total-line"><span>Total</span><strong>{moneda(order.total)} MXN</strong></p></div>
          <p className="field-hint">Los conceptos reflejan el desglose histórico de la orden.</p>
        </Panel>
        <div className="payment-detail-aside">
          <Panel title={isPaid ? "Pago realizado" : "Resumen del pago"}>
            <p className="detail-total">{moneda(isPaid ? order.totalPagado : order.saldoPendiente)}<small> MXN</small></p>
            <p className="muted-copy">
              {isPaid && "Orden liquidada."}
              {cancelada && "Esta orden fue cancelada."}
              {puedePagar && `Saldo pendiente. Pagado hasta ahora: ${moneda(order.totalPagado)}.`}
            </p>
            {isPaid && order.pagos.length > 0 && <button className="secondary-button full-button" onClick={() => bajarRecibo(order.pagos[order.pagos.length - 1])} type="button"><Download size={16} /> Descargar recibo</button>}
            {puedePagar && <button className="primary-button full-button" onClick={() => { setErrorPago(""); setModal(true); }} type="button">Pagar ahora</button>}
          </Panel>
          <Panel title="Pagos relacionados">
            {order.pagos.length === 0
              ? <p className="muted-copy">Aún no hay pagos registrados en esta orden.</p>
              : order.pagos.map((p) => (
                <div className="related-payment" key={p.idPago}>
                  <ReceiptText size={16} />
                  <span><strong>{p.folioRecibo}</strong><small>{METODOS[p.metodoPago]} · {moneda(p.monto)} · {fechaCorta(p.fechaPago)}{p.referenciaPago?.startsWith("ONLINE-") ? " · Pago en línea" : ""}</small></span>
                  <button className="text-link" onClick={() => bajarRecibo(p)} type="button">PDF</button>
                </div>
              ))}
          </Panel>
          <Link className="secondary-button" to="/cliente/pagos"><ArrowLeft size={16} /> Regresar a mis pagos</Link>
        </div>
      </div>
      {message && <p className="demo-notice" role="status">{message}</p>}

      {modal && (
        <div className="pet-modal-backdrop">
          <section aria-modal="true" className="pet-modal" role="dialog" aria-label="Pagar orden">
            <header className="pet-modal-heading"><div><h1>Pagar {order.codigoOrden}</h1><p>Pago simulado con tarjeta de prueba. No se almacena el número completo ni el CVV.</p></div></header>
            <form className="pet-modal-form" onSubmit={pagar}>
              <p className="detail-total">{moneda(order.saldoPendiente)}<small> MXN</small></p>
              <label className="pet-modal-field"><span>Nombre del titular</span><input maxLength={80} name="titular" required /></label>
              <label className="pet-modal-field"><span>Número de tarjeta de prueba</span><input inputMode="numeric" maxLength={19} minLength={4} name="tarjeta" placeholder="4242 4242 4242 4242" required /></label>
              {errorPago && <p className="demo-notice" role="alert">{errorPago}</p>}
              <div className="pet-modal-actions">
                <button className="secondary-button" onClick={() => setModal(false)} type="button">Cancelar</button>
                <button className="primary-button" disabled={pagando} type="submit">{pagando ? "Procesando…" : `Pagar ${moneda(order.saldoPendiente)}`}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
