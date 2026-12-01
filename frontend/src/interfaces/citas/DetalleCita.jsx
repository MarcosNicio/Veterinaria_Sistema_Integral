import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { CalendarDays, Clock3, FileText, MapPin, ReceiptText, Stethoscope } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { fechaHora, folio, horaCorta, moneda, textoError } from "../../api/format.js";
import { PageHeader, Panel, StatusBadge } from "../../components/InterfazUI.jsx";
import "./citas.css";

export default function DetalleCita() {
  const { id } = useParams();
  const { datos, cargando, error, recargar } = useApi(async () => {
    const [cita, ordenes] = await Promise.all([api(`/api/recepcion/citas/${id}`), api("/api/caja/mis-ordenes")]);
    return { cita, orden: ordenes.find((o) => o.idCita === Number(id) && o.estado !== "CANCELADA") ?? null };
  }, [id]);
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [errorCancelar, setErrorCancelar] = useState("");

  if (cargando) return <p className="demo-notice" role="status">Cargando cita…</p>;
  if (error) return <p className="demo-notice" role="alert">{error.status === 404 || error.status === 403 ? "No se encontró la cita." : error.message}</p>;

  const { cita, orden } = datos;
  const completed = cita.estado === "COMPLETADA";

  async function cancelar(evento) {
    evento.preventDefault();
    setErrorCancelar("");
    try {
      await api(`/api/recepcion/citas/${cita.idCita}/cancelar`, { method: "PATCH", body: { motivo: motivo.trim() } });
      setCancelando(false);
      setMotivo("");
      recargar();
    } catch (e) {
      setErrorCancelar(textoError(e));
    }
  }

  return (
    <div className="interface-page">
      <PageHeader title="Detalle de cita" description={`Folio ${folio("CIT", cita.idCita)}`} action={<StatusBadge status={cita.estado} />} />
      <div className="detail-layout">
        <Panel title={cita.nombreServicio} className="appointment-detail-panel">
          <p className="detail-lead"><CalendarDays size={17} /> {new Date(cita.fechaHoraInicio).toLocaleDateString("es-MX", { dateStyle: "long" })} · <Clock3 size={16} /> {horaCorta(cita.fechaHoraInicio)} – {horaCorta(cita.fechaHoraFin)}</p>
          <dl className="detail-grid">
            <div><dt>Mascota</dt><dd>{cita.nombreMascota}</dd></div>
            <div><dt>Servicio</dt><dd>{cita.nombreServicio} · {cita.duracionMinutos} min</dd></div>
            <div><dt>Veterinario</dt><dd><Stethoscope size={14} /> {cita.nombreVeterinario}</dd></div>
            <div><dt>Consultorio</dt><dd><MapPin size={14} /> {cita.nombreConsultorio ?? "Por asignar en recepción"}</dd></div>
            <div><dt>Costo estimado</dt><dd>{moneda(cita.costoEstimado)} MXN</dd></div>
            <div><dt>Notas</dt><dd>{cita.notas ?? "Sin notas registradas"}</dd></div>
            {cita.estado === "CANCELADA" && <div><dt>Motivo de cancelación</dt><dd>{cita.motivoCancelacion ?? "—"}</dd></div>}
          </dl>
          <div className="appointment-timeline"><strong>Seguimiento</strong><div><span className="timeline-dot" /><span>Solicitud creada · {fechaHora(cita.createdAt)}</span><span className="timeline-line" /><span className="timeline-dot timeline-current" /><span>{cita.estado.replaceAll("_", " ")}</span></div></div>
        </Panel>
        <div className="detail-aside">
          <Panel title="Documentos de la cita">
            {completed ? (
              <div className="document-actions">
                <Link to={`/cliente/mascotas/${cita.idMascota}/recetas`}><FileText size={17} /><span><strong>Receta médica</strong><small>Ver indicaciones</small></span><span>→</span></Link>
                {orden && (
                  <Link to={`/cliente/pagos/${orden.idOrden}`}><ReceiptText size={17} />
                    <span>
                      <strong>{orden.estado === "PAGADA" ? "Recibo de pago" : "Orden pendiente"}</strong>
                      <small>{orden.estado === "PAGADA" ? "Ver recibo" : "Pagar ahora o en recepción"}</small>
                    </span><span>→</span>
                  </Link>
                )}
              </div>
            ) : <p className="muted-copy">La receta y el recibo estarán disponibles al completar la consulta.</p>}
          </Panel>
          <Panel title="Acciones">
            {cita.estado === "PENDIENTE" ? (
              cancelando ? (
                <form onSubmit={cancelar}>
                  <label className="appointment-config-field">
                    <span>Motivo de la cancelación</span>
                    <textarea maxLength={255} onChange={(e) => setMotivo(e.target.value)} required value={motivo} />
                  </label>
                  {errorCancelar && <p className="demo-notice" role="alert">{errorCancelar}</p>}
                  <button className="primary-button full-button" disabled={!motivo.trim()} type="submit">Confirmar cancelación</button>
                  <button className="secondary-button full-button" onClick={() => setCancelando(false)} type="button">Volver</button>
                </form>
              ) : (
                <button className="secondary-button full-button" onClick={() => setCancelando(true)} type="button">Solicitar cancelación</button>
              )
            ) : (
              <Link className="secondary-button full-button" to={`/cliente/mascotas/${cita.idMascota}`}>Abrir expediente</Link>
            )}
            <p className="field-hint">Para cambios urgentes, comunícate directamente con la clínica.</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
