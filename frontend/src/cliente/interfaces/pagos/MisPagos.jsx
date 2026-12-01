import { useState } from "react";
import { CreditCard, ReceiptText } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { fechaCorta, moneda } from "../../api/format.js";
import { PageHeader, StatusBadge } from "../../components/InterfazUI.jsx";
import "./pagos.css";

export default function MisPagos() {
  const [filter, setFilter] = useState("TODAS");
  const [search, setSearch] = useState("");
  const { datos: resumen } = useApi(() => api("/api/caja/mis-ordenes/resumen"), []);
  // El filtrado por estado y búsqueda lo resuelve el servidor
  const { datos: ordenes, cargando, error } = useApi(
    () => api("/api/caja/mis-ordenes", { query: { estado: filter === "TODAS" ? undefined : filter, busqueda: search.trim() } }),
    [filter, search],
  );

  return (
    <div className="interface-page">
      <PageHeader title="Mis pagos y recibos" description="Consulta el estado de tus órdenes y descarga los recibos disponibles." />
      <div className="payment-metrics">
        <article><span className="metric-icon pending"><CreditCard size={17} /></span><div><small>Pendientes</small><strong>{resumen?.ordenesPendientes ?? "—"}</strong></div></article>
        <article><span className="metric-icon paid"><ReceiptText size={17} /></span><div><small>Pagadas</small><strong>{resumen?.ordenesPagadas ?? "—"}</strong></div></article>
        <article><span className="metric-icon total">$</span><div><small>Total del mes</small><strong>{resumen ? moneda(resumen.totalPagadoMesActual) : "—"}</strong></div></article>
      </div>
      <div className="filter-toolbar">
        <label className="filter-select">Estado<select onChange={(event) => setFilter(event.target.value)} value={filter}><option value="TODAS">Todas las órdenes</option><option value="PENDIENTE_COBRO">Pendiente</option><option value="PAGADA">Pagada</option><option value="CANCELADA">Cancelada</option></select></label>
        <label className="payment-search">Buscar orden<input onChange={(event) => setSearch(event.target.value)} placeholder="Folio, concepto o recibo" type="search" value={search} /></label>
      </div>
      <section className="payment-list">
        <div className="payment-list-header"><span>Orden</span><span>Fecha</span><span>Concepto</span><span>Total</span><span>Estado</span><span /></div>
        {cargando && <p className="empty-state">Cargando…</p>}
        {error && <p className="empty-state" role="alert">{error.message}</p>}
        {(ordenes ?? []).map((order) => (
          <Link className="payment-row" key={order.idOrden} to={`/cliente/pagos/${order.idOrden}`}>
            <strong>{order.codigoOrden}</strong><span>{fechaCorta(order.fechaCreacion)}</span><span>{order.concepto}</span><strong>{moneda(order.total)}</strong><StatusBadge status={order.estado} /><span aria-hidden="true">→</span>
          </Link>
        ))}
        {ordenes?.length === 0 && <p className="empty-state">No hay órdenes para este filtro.</p>}
      </section>
    </div>
  );
}
