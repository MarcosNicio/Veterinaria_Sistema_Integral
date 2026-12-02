import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { CalendarDays, Clock3, FileText, MapPin, ReceiptText, Stethoscope } from "lucide-react";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { fechaHora, folio, horaCorta, moneda, textoError } from "../../api/format.js";
import { Modal, PageHeader, Panel, StatusBadge } from "../../components/InterfazUI.jsx";
import "./citas.css";

// Página independiente del detalle (ruta /cliente/citas/:id)
export default function DetalleCita() {
  const { id } = useParams();
  return <DetalleCitaContenido id={id} />;
}

// Contenido del detalle de una cita. Se usa como página y dentro de un modal (Mis citas: lista y calendario).
// Cancelar: motivo -> modal de confirmación -> modal de resultado.
export function DetalleCitaContenido({ id, enModal = false, onCerrar, onCambio }) {
  const { datos, cargando, error, recargar } = useApi(async () => {
    const [cita, ordenes] = await Promise.all([api(`/api/recepcion/citas/${id}`), api("/api/caja/mis-ordenes")]);
    return { cita, orden: ordenes.find((o) => o.idCita === Number(id) && o.estado !== "CANCELADA") ?? null };
  }, [id]);
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorCancelar, setErrorCancelar] = useState("");
  const [cancelada, setCancelada] = useState(false);

  if (cargando) return <p className="demo-notice" role="status">Cargando cita…</p>;
  if (error) return <p className="demo-notice" role="alert">{error.status === 404 || error.status === 403 ? "No se encontró la cita." : error.message}</p>;

  const { cita, orden } = datos;
  const completed = cita.estado === "COMPLETADA";

  function pedirConfirmacion(evento) {
    evento.preventDefault();
    setErrorCancelar("");
    setConfirmando(true);
  }

  async function cancelar() {
    setEnviando(true);
    setErrorCancelar("");
    try {
      await api(`/api/recepcion/citas/${cita.idCita}/cancelar`, { method: "PATCH", body: { motivo: motivo.trim() } });
      setConfirmando(false);
      setCancelando(false);
      setCancelada(true);
      onCambio?.();
    } catch (e) {
      setConfirmando(false);
      setErrorCancelar(textoError(e));
    } finally {
      setEnviando(false);
    }
  }

  function terminarCancelacion() {
    setCancelada(false);
    setMotivo("");
    recargar();
    if (enModal) onCerrar?.();
  }

  const detalle = (
    <>
      <p className="detail-lead"><CalendarDays size={16} /> {new Date(cita.fechaHoraInicio).toLocaleDateString("es-MX", { dateStyle: "long" })} · <Clock3 size={16} /> {horaCorta(cita.fechaHoraInicio)} – {horaCorta(cita.fechaHoraFin)}</p>
      <dl className="detail-grid">
        <div><dt>Mascota</dt><dd>{cita.nombreMascota}</dd></div>
        <div><dt>Servicio</dt><dd>{cita.nombreServicio} · {cita.duracionMinutos} min</dd></div>
        <div><dt>Veterinario</dt><dd><Stethoscope size={16} /> {cita.nombreVeterinario}</dd></div>
        <div><dt>Consultorio</dt><dd><MapPin size={16} /> {cita.nombreConsultorio ?? "Por asignar en recepción"}</dd></div>
        <div><dt>Costo estimado</dt><dd>{moneda(cita.costoEstimado)} MXN</dd></div>
        <div><dt>Notas</dt><dd>{cita.notas ?? "Sin notas registradas"}</dd></div>
        {cita.estado === "CANCELADA" && <div><dt>Motivo de cancelación</dt><dd>{cita.motivoCancelacion ?? "—"}</dd></div>}
      </dl>
      <div className="appointment-timeline"><strong>Seguimiento</strong><div><span className="timeline-dot" /><span>Solicitud creada · {fechaHora(cita.createdAt)}</span><span className="timeline-line" /><span className="timeline-dot timeline-current" /><span>{cita.estado.replaceAll("_", " ")}</span></div></div>
    </>
  );

  const documentos = completed ? (
    <div className="document-actions">
      <Link onClick={onCerrar} to={`/cliente/mascotas/${cita.idMascota}/recetas`}><FileText size={16} /><span><strong>Receta médica</strong><small>Ver indicaciones</small></span><span>→</span></Link>
      {orden && (
        <Link onClick={onCerrar} to={`/cliente/pagos/${orden.idOrden}`}><ReceiptText size={16} />
          <span>
            <strong>{orden.estado === "PAGADA" ? "Recibo de pago" : "Orden pendiente"}</strong>
            <small>{orden.estado === "PAGADA" ? "Ver recibo" : "Pagar ahora o en recepción"}</small>
          </span><span>→</span>
        </Link>
      )}
    </div>
  ) : <p className="muted-copy">La receta y el recibo estarán disponibles al completar la consulta.</p>;

  const acciones = (
    <>
      {cita.estado === "PENDIENTE" ? (
        cancelando ? (
          <form onSubmit={pedirConfirmacion}>
            <label className="appointment-config-field">
              <span>Motivo de la cancelación</span>
              <textarea maxLength={255} onChange={(e) => setMotivo(e.target.value)} required value={motivo} />
            </label>
            {errorCancelar && <p className="demo-notice" role="alert">{errorCancelar}</p>}
            <button className="primary-button full-button" disabled={!motivo.trim()} type="submit">Continuar</button>
            <button className="secondary-button full-button" onClick={() => setCancelando(false)} type="button">Volver</button>
          </form>
        ) : (
          <button className="secondary-button full-button" onClick={() => setCancelando(true)} type="button">Cancelar cita</button>
        )
      ) : (
        <Link className="secondary-button full-button" onClick={onCerrar} to={`/cliente/mascotas/${cita.idMascota}`}>Abrir expediente</Link>
      )}
      <p className="field-hint">Para cambios urgentes, comunícate directamente con la clínica.</p>
    </>
  );

  const modalesCancelacion = (
    <>
      {confirmando && (
        <Modal title="Confirmar cancelación" onClose={() => setConfirmando(false)}>
          <p>¿Seguro que quieres cancelar la cita de <strong>{cita.nombreMascota}</strong> del {new Date(cita.fechaHoraInicio).toLocaleDateString("es-MX", { dateStyle: "long" })} a las {horaCorta(cita.fechaHoraInicio)}?</p>
          <p className="muted-copy">Motivo: {motivo.trim()}</p>
          <div className="client-modal-actions">
            <button className="secondary-button" disabled={enviando} onClick={() => setConfirmando(false)} type="button">Volver</button>
            <button className="primary-button" disabled={enviando} onClick={cancelar} type="button">{enviando ? "Cancelando…" : "Sí, cancelar cita"}</button>
          </div>
        </Modal>
      )}
      {cancelada && (
        <Modal title="Cita cancelada" cerrarConFondo={false}>
          <p>La cita se canceló correctamente.</p>
          <div className="client-modal-actions"><button className="primary-button" onClick={terminarCancelacion} type="button">Aceptar</button></div>
        </Modal>
      )}
    </>
  );

  if (enModal) {
    return (
      <div className="appointment-detail-modal">
        <div className="appointment-detail-modal-head"><strong>{cita.nombreServicio}</strong><StatusBadge status={cita.estado} /></div>
        <p className="muted-copy">Folio {folio("CIT", cita.idCita)}</p>
        {detalle}
        <section><h3 className="appointment-detail-modal-title">Documentos de la cita</h3>{documentos}</section>
        <section><h3 className="appointment-detail-modal-title">Acciones</h3>{acciones}</section>
        {modalesCancelacion}
      </div>
    );
  }

  return (
    <div className="interface-page">
      <PageHeader title="Detalle de cita" description={`Folio ${folio("CIT", cita.idCita)}`} action={<StatusBadge status={cita.estado} />} />
      <div className="detail-layout">
        <Panel title={cita.nombreServicio} className="appointment-detail-panel">{detalle}</Panel>
        <div className="detail-aside">
          <Panel title="Documentos de la cita">{documentos}</Panel>
          <Panel title="Acciones">{acciones}</Panel>
        </div>
      </div>
      {modalesCancelacion}
    </div>
  );
}
