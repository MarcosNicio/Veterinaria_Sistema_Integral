import { useMemo, useState } from "react";
import { Bell, CalendarDays, CreditCard, Syringe } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { fechaHora } from "../../api/format.js";
import { PageHeader, Panel } from "../../components/InterfazUI.jsx";
import "./notificaciones.css";

const iconByType = {
  CONFIRMACION_CITA: CalendarDays,
  RECORDATORIO_24H: Bell,
  ALERTA_VACUNA: Syringe,
  RECIBO_PAGO: CreditCard,
};

// Cada pestaña filtra por la categoría que ya entrega el backend (CITAS agrupa confirmación y recordatorio)
const FILTROS = [["TODAS", "Todas"], ["CITAS", "Citas"], ["VACUNAS", "Vacunas"], ["PAGOS", "Pagos"]];

export default function CentroNotificaciones() {
  const [filter, setFilter] = useState("TODAS");
  const { datos, cargando, error } = useApi(() => api("/api/notificaciones/mis-notificaciones"), []);
  const filtered = useMemo(() => (datos ?? []).filter((item) => filter === "TODAS" || item.categoria === filter), [datos, filter]);

  return (
    <div className="interface-page">
      <PageHeader title="Centro de notificaciones" description="Avisos relacionados con tus citas, mascotas y pagos." />
      <div className="notification-filters">
        {FILTROS.map(([value, label]) => <button className={filter === value ? "notification-filter-active" : ""} key={value} onClick={() => setFilter(value)} type="button">{label}</button>)}
      </div>
      <Panel className="notification-list-panel">
        {cargando && <p className="empty-state">Cargando…</p>}
        {error && <p className="empty-state" role="alert">{error.message}</p>}
        {filtered.map((item) => {
          const Icon = iconByType[item.tipo] ?? Bell;
          return (
            <article className="notification-row" key={item.idNotificacion}>
              <span className={`notification-icon notification-${item.tipo.toLowerCase()}`}><Icon size={16} /></span>
              <div><h2>{item.titulo}</h2><p>{item.mensaje}</p><small>{fechaHora(item.fechaEnvio)}</small></div>
              <Link to={item.destino}>Abrir <span aria-hidden="true">→</span></Link>
            </article>
          );
        })}
        {datos && filtered.length === 0 && <p className="empty-state">No hay notificaciones en esta categoría.</p>}
      </Panel>
    </div>
  );
}
